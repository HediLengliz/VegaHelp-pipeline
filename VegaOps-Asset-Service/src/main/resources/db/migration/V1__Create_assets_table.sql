-- V1__Create_assets_table.sql
-- IT Asset Inventory Tables

-- Create assets table
CREATE TABLE IF NOT EXISTS assets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    asset_tag VARCHAR(50) UNIQUE NOT NULL,
    hostname VARCHAR(255),
    serial_number VARCHAR(100) UNIQUE NOT NULL,

    -- Classification
    asset_type VARCHAR(30) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'IN_STOCK',
    form_factor VARCHAR(50),
    manufacturer VARCHAR(255),
    model VARCHAR(255),
    model_version VARCHAR(100),

    -- CPU
    cpu_name VARCHAR(255),
    cpu_manufacturer VARCHAR(100),
    cpu_cores INTEGER,
    cpu_threads INTEGER,
    cpu_speed_ghz DOUBLE PRECISION,

    -- Memory
    total_memory_gb BIGINT,
    memory_slots INTEGER,
    memory_type VARCHAR(20),

    -- Storage
    total_storage_gb BIGINT,
    primary_storage_type VARCHAR(20),

    -- GPU
    gpu_name VARCHAR(255),
    gpu_manufacturer VARCHAR(100),
    gpu_memory_gb BIGINT,

    -- Battery
    has_battery BOOLEAN DEFAULT FALSE,
    battery_name VARCHAR(255),
    battery_design_capacity_mwh INTEGER,
    battery_full_charge_capacity_mwh INTEGER,
    battery_health_percentage INTEGER,
    battery_cycle_count INTEGER,
    battery_status VARCHAR(20),

    -- Operating System
    os_name VARCHAR(100),
    os_version VARCHAR(100),
    os_build_number VARCHAR(50),
    os_architecture VARCHAR(20),
    os_install_date TIMESTAMP,
    os_last_boot_time TIMESTAMP,

    -- Network
    ip_address VARCHAR(45),
    mac_address VARCHAR(17),
    subnet_mask VARCHAR(45),
    default_gateway VARCHAR(45),
    domain_name VARCHAR(255),
    is_domain_joined BOOLEAN DEFAULT FALSE,

    -- BitLocker
    bitlocker_status VARCHAR(20),
    bitlocker_protected_volume VARCHAR(10),
    bitlocker_encryption_method VARCHAR(50),
    bitlocker_encryption_percentage INTEGER,

    -- Assignment
    assigned_user_id VARCHAR(100),
    assigned_user_name VARCHAR(255),
    assigned_user_email VARCHAR(255),
    department VARCHAR(100),
    location VARCHAR(100),
    building VARCHAR(100),
    floor VARCHAR(20),
    room VARCHAR(50),

    -- Management
    super_ops_asset_id VARCHAR(100),
    intune_device_id VARCHAR(100),
    azure_ad_device_id VARCHAR(100),
    last_sync_date TIMESTAMP,
    last_seen_date TIMESTAMP,
    last_seen_ip VARCHAR(45),

    -- Purchase Info
    purchase_date TIMESTAMP,
    purchase_price DOUBLE PRECISION,
    purchase_currency VARCHAR(10),
    purchase_vendor VARCHAR(255),
    invoice_number VARCHAR(100),
    po_number VARCHAR(100),
    warranty_end_date TIMESTAMP,
    warranty_type VARCHAR(50),

    -- Custom Fields (JSON)
    custom_fields TEXT,
    notes TEXT,

    -- Audit
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP,
    created_by VARCHAR(100),
    updated_by VARCHAR(100),
    version BIGINT DEFAULT 0
);

-- Create asset_tags table for tag collection
CREATE TABLE IF NOT EXISTS asset_tags (
    asset_id UUID NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
    tag VARCHAR(50) NOT NULL,
    PRIMARY KEY (asset_id, tag)
);

-- Create asset_storage_devices table
CREATE TABLE IF NOT EXISTS asset_storage_devices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    asset_id UUID NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
    device_name VARCHAR(255),
    device_type VARCHAR(20),
    capacity_gb BIGINT,
    serial_number VARCHAR(100),
    health_percentage INTEGER,
    interface_type VARCHAR(100)
);

-- Create asset_history table
CREATE TABLE IF NOT EXISTS asset_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    asset_id UUID NOT NULL,
    asset_tag VARCHAR(50),
    hostname VARCHAR(255),
    action VARCHAR(50) NOT NULL,
    field VARCHAR(100),
    old_value TEXT,
    new_value TEXT,
    description TEXT,
    changes TEXT,
    performed_by_id VARCHAR(100) NOT NULL,
    performed_by_name VARCHAR(255) NOT NULL,
    ip_address VARCHAR(45),
    timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_asset_tag ON assets(asset_tag);
CREATE INDEX IF NOT EXISTS idx_asset_hostname ON assets(hostname);
CREATE INDEX IF NOT EXISTS idx_asset_serial ON assets(serial_number);
CREATE INDEX IF NOT EXISTS idx_asset_type ON assets(asset_type);
CREATE INDEX IF NOT EXISTS idx_asset_status ON assets(status);
CREATE INDEX IF NOT EXISTS idx_asset_assigned_user ON assets(assigned_user_id);
CREATE INDEX IF NOT EXISTS idx_asset_department ON assets(department);
CREATE INDEX IF NOT EXISTS idx_asset_location ON assets(location);

CREATE INDEX IF NOT EXISTS idx_asset_history_asset ON asset_history(asset_id);
CREATE INDEX IF NOT EXISTS idx_asset_history_timestamp ON asset_history(timestamp);
CREATE INDEX IF NOT EXISTS idx_asset_history_action ON asset_history(action);

CREATE INDEX IF NOT EXISTS idx_storage_device_asset ON asset_storage_devices(asset_id);
