-- Feature Flag Management System - Database Init
CREATE DATABASE IF NOT EXISTS featureflags CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE featureflags;

-- Grant permissions
GRANT ALL PRIVILEGES ON featureflags.* TO 'flaguser'@'%';
FLUSH PRIVILEGES;
