<<<<<<< Updated upstream
--create dbs
CREATE DATABASE keycloak;
CREATE DATABASE vegaops_identity;
CREATE DATABASE vegaops_ticket;
CREATE DATABASE vegaops_audit;
CREATE DATABASE vegaops_asset;
--permissions
=======
-- Create databases for all services
CREATE DATABASE keycloak OWNER vegaops;
CREATE DATABASE vegaops_identity OWNER vegaops;
CREATE DATABASE vegaops_ticket OWNER vegaops;
CREATE DATABASE vegaops_audit OWNER vegaops;
CREATE DATABASE vegaops_asset OWNER vegaops;
CREATE DATABASE vegaops_users OWNER vegaops;
CREATE DATABASE vegaops_bitlocker OWNER vegaops;
CREATE DATABASE vegaops_ai OWNER vegaops;
CREATE DATABASE vegaops_notification OWNER vegaops;

-- Grant permissions
>>>>>>> Stashed changes
GRANT ALL PRIVILEGES ON DATABASE keycloak TO vegaops;
GRANT ALL PRIVILEGES ON DATABASE vegaops_identity TO vegaops;
GRANT ALL PRIVILEGES ON DATABASE vegaops_ticket TO vegaops;
GRANT ALL PRIVILEGES ON DATABASE vegaops_audit TO vegaops;
<<<<<<< Updated upstream
GRANT ALL PRIVILEGES ON DATABASE vegaops_asset TO vegaops;
=======
GRANT ALL PRIVILEGES ON DATABASE vegaops_asset TO vegaops;
GRANT ALL PRIVILEGES ON DATABASE vegaops_users TO vegaops;
GRANT ALL PRIVILEGES ON DATABASE vegaops_bitlocker TO vegaops;
GRANT ALL PRIVILEGES ON DATABASE vegaops_ai TO vegaops;
GRANT ALL PRIVILEGES ON DATABASE vegaops_notification TO vegaops;
>>>>>>> Stashed changes
