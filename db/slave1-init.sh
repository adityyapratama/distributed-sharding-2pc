#!/bin/bash
# Wait for master to be ready
echo "Waiting for master1 to be ready..."
sleep 20

mysql -u root -proot -e "
CHANGE MASTER TO 
MASTER_HOST='master1', 
MASTER_USER='repl', 
MASTER_PASSWORD='replpass', 
MASTER_AUTO_POSITION=1;
START SLAVE;
"
