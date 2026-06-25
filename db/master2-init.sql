CREATE USER 'repl'@'%' IDENTIFIED WITH mysql_native_password BY 'replpass';
GRANT REPLICATION SLAVE ON *.* TO 'repl'@'%';
FLUSH PRIVILEGES;

CREATE TABLE customers (
    id INT PRIMARY KEY,
    name VARCHAR(100),
    balance DECIMAL(15, 2)
);

-- Insert Even IDs
INSERT INTO customers (id, name, balance) VALUES 
(2, 'Bob', 1200.00),
(4, 'Diana', 1800.00),
(6, 'Frank', 2500.00);
