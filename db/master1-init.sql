CREATE USER 'repl'@'%' IDENTIFIED WITH mysql_native_password BY 'replpass';
GRANT REPLICATION SLAVE ON *.* TO 'repl'@'%';
FLUSH PRIVILEGES;

CREATE TABLE customers (
    id INT PRIMARY KEY,
    name VARCHAR(100),
    balance DECIMAL(15, 2)
);

-- Insert Odd IDs
INSERT INTO customers (id, name, balance) VALUES 
(1, 'Alice', 1000.00),
(3, 'Charlie', 1500.00),
(5, 'Eve', 2000.00);
