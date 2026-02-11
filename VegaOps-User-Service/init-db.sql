-- Create databases for all services
CREATE DATABASE keycloak;
CREATE DATABASE vegaops_users;
CREATE DATABASE vegaops_identity;
CREATE DATABASE vegaops_ticket;
CREATE DATABASE vegaops_audit;
CREATE DATABASE vegaops_asset;
CREATE DATABASE vegaops_bitlocker;

-- Grant permissions
GRANT ALL PRIVILEGES ON DATABASE keycloak TO vegaops;
GRANT ALL PRIVILEGES ON DATABASE vegaops_users TO vegaops;
GRANT ALL PRIVILEGES ON DATABASE vegaops_identity TO vegaops;
GRANT ALL PRIVILEGES ON DATABASE vegaops_ticket TO vegaops;
GRANT ALL PRIVILEGES ON DATABASE vegaops_audit TO vegaops;
GRANT ALL PRIVILEGES ON DATABASE vegaops_asset TO vegaops;
GRANT ALL PRIVILEGES ON DATABASE vegaops_bitlocker TO vegaops;
