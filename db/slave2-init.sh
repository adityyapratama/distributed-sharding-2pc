#!/bin/bash
# Wait for master to be ready
echo "Waiting for master2 to be ready..."
sleep 20

mysql -u root -proot -e "
CHANGE MASTER TO 
MASTER_HOST='master2', 
MASTER_USER='repl', 
MASTER_PASSWORD='replpass', 
MASTER_AUTO_POSITION=1;
START SLAVE;
"
