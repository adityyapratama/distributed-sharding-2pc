const express = require('express');
const mysql = require('mysql2/promise');

const app = express();
app.use(express.json());

// Create connection pools to both Masters
const pool1 = mysql.createPool({
    host: 'master1',
    user: 'root',
    password: 'root',
    database: 'bank',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

const pool2 = mysql.createPool({
    host: 'master2',
    user: 'root',
    password: 'root',
    database: 'bank',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Helper function to get correct pool based on Sharding logic (Parity of Customer ID)
const getPoolByCustomerId = (id) => {
    return id % 2 !== 0 ? pool1 : pool2;
};

const getShardName = (id) => {
    return id % 2 !== 0 ? 'master1 (Odd)' : 'master2 (Even)';
};

app.get('/balance/:id', async (req, res) => {
    const id = parseInt(req.params.id);
    const pool = getPoolByCustomerId(id);
    try {
        const [rows] = await pool.query('SELECT * FROM customers WHERE id = ?', [id]);
        if (rows.length === 0) return res.status(404).json({ error: 'Customer not found' });
        res.json({ shard: getShardName(id), data: rows[0] });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Database error' });
    }
});

app.post('/transfer', async (req, res) => {
    const { from_id, to_id, amount } = req.body;

    if (!from_id || !to_id || !amount || amount <= 0) {
        return res.status(400).json({ error: 'Invalid parameters' });
    }

    const poolFrom = getPoolByCustomerId(from_id);
    const poolTo = getPoolByCustomerId(to_id);

    // If both IDs are in the same shard, we can just use a standard local transaction
    if (poolFrom === poolTo) {
        const conn = await poolFrom.getConnection();
        try {
            await conn.beginTransaction();
            
            // Check balance
            const [rows] = await conn.query('SELECT balance FROM customers WHERE id = ? FOR UPDATE', [from_id]);
            if (rows.length === 0) throw new Error('Sender not found');
            if (rows[0].balance < amount) throw new Error('Insufficient balance');

            // Debit
            await conn.query('UPDATE customers SET balance = balance - ? WHERE id = ?', [amount, from_id]);
            // Credit
            await conn.query('UPDATE customers SET balance = balance + ? WHERE id = ?', [amount, to_id]);

            await conn.commit();
            res.json({ message: 'Local transfer successful' });
        } catch (error) {
            await conn.rollback();
            res.status(500).json({ error: error.message });
        } finally {
            conn.release();
        }
        return;
    }

    // --- TWO-PHASE COMMIT (Cross-Shard Transfer) ---
    const connFrom = await poolFrom.getConnection();
    const connTo = await poolTo.getConnection();
    const xid = `tx_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

    try {
        // --- PHASE 1: PREPARE ---
        await connFrom.query(`XA START '${xid}'`);
        await connTo.query(`XA START '${xid}'`);

        // 1. Debit from Sender
        const [rowsFrom] = await connFrom.query('SELECT balance FROM customers WHERE id = ? FOR UPDATE', [from_id]);
        if (rowsFrom.length === 0) throw new Error('Sender not found');
        if (rowsFrom[0].balance < amount) throw new Error('Insufficient balance');
        await connFrom.query('UPDATE customers SET balance = balance - ? WHERE id = ?', [amount, from_id]);

        // 2. Credit to Receiver
        const [rowsTo] = await connTo.query('SELECT balance FROM customers WHERE id = ? FOR UPDATE', [to_id]);
        if (rowsTo.length === 0) throw new Error('Receiver not found');
        await connTo.query('UPDATE customers SET balance = balance + ? WHERE id = ?', [amount, to_id]);

        await connFrom.query(`XA END '${xid}'`);
        await connTo.query(`XA END '${xid}'`);

        await connFrom.query(`XA PREPARE '${xid}'`);
        await connTo.query(`XA PREPARE '${xid}'`);

        // --- PHASE 2: COMMIT ---
        await connFrom.query(`XA COMMIT '${xid}'`);
        await connTo.query(`XA COMMIT '${xid}'`);

        res.json({ message: 'Cross-shard transfer successful using 2PC' });
    } catch (error) {
        console.error('Transaction Failed, Rolling back...', error.message);
        
        // --- ROLLBACK ---
        // End statements if they haven't been ended yet
        try { await connFrom.query(`XA END '${xid}'`); } catch (e) {}
        try { await connTo.query(`XA END '${xid}'`); } catch (e) {}
        
        try { await connFrom.query(`XA ROLLBACK '${xid}'`); } catch (e) {}
        try { await connTo.query(`XA ROLLBACK '${xid}'`); } catch (e) {}

        res.status(500).json({ error: 'Transfer failed, transaction rolled back. Reason: ' + error.message });
    } finally {
        connFrom.release();
        connTo.release();
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Web Server running on port ${PORT}`);
});
