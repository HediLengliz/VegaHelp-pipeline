# VegaOps Comprehensive Implementation Plan

## Status: IN PROGRESS

### Completed Features ✅

#### 1. AD User Creation Integration
- ✅ User Service connects to Identity Service
- ✅ Identity Service executes SuperOps scripts
- ✅ Automatic AD user creation on registration
- ✅ Configuration: `services.identity.url: http://identity:8081`
- ✅ Error handling with fallback (Option B)

#### 2. Role-Based Access Control

##### Ticket Service
- ✅ USER role can only edit their own tickets
- ✅ ADMIN/AGENT can edit any ticket
- ✅ Implementation in `TicketController.updateTicket()`

##### Audit Service  
- ✅ USER role can only view their own audit logs
- ✅ ADMIN/AGENT can view all audit logs
- ✅ Implementation in `AuditController.getAuditsByUser()`

### In Progress / Planned Features 🔄

#### 3. User Dashboard Enhancement

The user dashboard should provide:

##### Asset Service Integration
- **View Assigned Assets**
  - Computers, laptops, mobile devices
  - Hardware details (CPU, RAM, Storage)
  - Software inventory
  - Asset location and status
  
- **Asset Requests**
  - Request new equipment
  - Report hardware issues
  - Track asset lifecycle
  
- **SuperOps Integration**
  - Real-time asset status from SuperOps RMM
  - Remote monitoring data
  - Asset health indicators

##### AI Chatbot Integration
- **IT Support Chat**
  - FAQ answering
  - Ticket creation assistance
  - Troubleshooting guidance
  - Knowledge base search
  
- **WebSocket Connection**
  - Real-time messaging
  - Chat history
  - Typing indicators
  - File attachments

##### BitLocker Management
- **Device Encryption Status**
  - View BitLocker status for assigned devices
  - Recovery key access (with authorization)
  - Encryption compliance reporting
  
- **Self-Service Actions**
  - Request recovery key
  - Check encryption status
  - View encryption policies

##### Active Directory Sync
All features synchronized with AD:
- **User Authentication**
  - AD credentials for login
  - SSO via Keycloak
  
- **Asset Assignment**
  - Assets linked to AD user account
  - Group-based asset policies
  
- **BitLocker Keys**
  - Keys stored in AD
  - Retrieved via SuperOps scripts
  
- **Permissions**
  - AD groups determine access levels
  - Role mapping (USER, AGENT, ADMIN)

## Implementation Steps

### Phase 1: Backend Services ✅

#### User Service
- [x] Configure Identity Service URL
- [x] AD user creation on registration
- [x] Role-based access control

#### Ticket Service
- [x] Role-based ticket editing
- [x] User can only edit own tickets

#### Audit Service
- [x] Role-based audit viewing
- [x] User can only view own audits

### Phase 2: Asset Service Enhancement 🔄

#### API Endpoints Needed
```
GET  /assets/my-assets          - Get user's assigned assets
GET  /assets/{id}                - Get asset details
POST /assets/request             - Request new asset
GET  /assets/{id}/software       - Get installed software
GET  /assets/{id}/health         - Get asset health status
```

#### SuperOps Integration
- Fetch asset data from SuperOps API
- Real-time monitoring data
- Asset assignment sync with AD

### Phase 3: AI Service Enhancement 🔄

#### WebSocket Chat
- [x] ChatWebSocketHandler created
- [x] WebSocket configuration
- [ ] Chat session management
- [ ] Message persistence
- [ ] File upload support

#### AI Features
- [ ] FAQ bot integration
- [ ] Ticket creation from chat
- [ ] Context-aware responses
- [ ] Multi-turn conversations

### Phase 4: BitLocker Service 🔄

#### Features Needed
```
GET  /bitlocker/my-devices       - Get user's encrypted devices
GET  /bitlocker/{deviceId}/status - Check encryption status
POST /bitlocker/{deviceId}/recovery-key - Request recovery key
GET  /bitlocker/compliance       - Get compliance status
```

#### SuperOps Scripts
- Script to check BitLocker status
- Script to retrieve recovery keys
- Script to enforce encryption

### Phase 5: Frontend Dashboard 🔄

#### Components to Create

##### 1. User Dashboard (`/dashboard`)
```jsx
<UserDashboard>
  <DashboardStats />
  <MyAssets />
  <MyTickets />
  <RecentActivity />
  <ChatWidget />
</UserDashboard>
```

##### 2. Assets Page (`/assets`)
```jsx
<AssetsPage>
  <AssetList />
  <AssetDetails />
  <AssetRequest />
  <SoftwareInventory />
</AssetsPage>
```

##### 3. BitLocker Page (`/bitlocker`)
```jsx
<BitLockerPage>
  <EncryptedDevices />
  <RecoveryKeyRequest />
  <ComplianceStatus />
</BitLockerPage>
```

##### 4. AI Chat Widget (Global)
```jsx
<ChatWidget>
  <ChatButton />
  <ChatWindow />
  <ChatMessages />
  <ChatInput />
</ChatWidget>
```

## SuperOps Scripts Required

### 1. Get User Assets (Existing)
```powershell
# Script ID: TBD
# Get all computers assigned to AD user
Get-ADComputer -Filter "ManagedBy -eq '$Username'"
```

### 2. Get BitLocker Status (Existing)
```powershell
# Script ID: TBD
# Check BitLocker status for device
Get-BitLockerVolume | Select-Object MountPoint, VolumeStatus, EncryptionPercentage
```

### 3. Get BitLocker Recovery Key (Existing)
```powershell
# Script ID: TBD
# Retrieve BitLocker recovery key from AD
Get-ADObject -Filter "objectClass -eq 'msFVE-RecoveryInformation'" -SearchBase $ComputerDN
```

### 4. Create AD User (Already Implemented)
```powershell
# Script ID: 2151314743307689984
# Creates new AD user with default password
```

### 5. Get Asset Software Inventory (Needed)
```powershell
# Script ID: TBD
# Get installed software on device
Get-WmiObject -Class Win32_Product | Select-Object Name, Version, Vendor
```

## Database Schema Updates

### Assets Table Enhancement
```sql
ALTER TABLE assets ADD COLUMN IF NOT EXISTS assigned_to_user_id VARCHAR(100);
ALTER TABLE assets ADD COLUMN IF NOT EXISTS assigned_to_username VARCHAR(255);
ALTER TABLE assets ADD COLUMN IF NOT EXISTS ad_computer_name VARCHAR(255);
ALTER TABLE assets ADD COLUMN IF NOT EXISTS superops_asset_id VARCHAR(100);
```

### Chat Sessions Table (New)
```sql
CREATE TABLE chat_sessions (
    id UUID PRIMARY KEY,
    user_id VARCHAR(100) NOT NULL,
    username VARCHAR(255),
    started_at TIMESTAMP NOT NULL,
    ended_at TIMESTAMP,
    status VARCHAR(20) NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE chat_messages (
    id UUID PRIMARY KEY,
    session_id UUID REFERENCES chat_sessions(id),
    sender VARCHAR(20) NOT NULL, -- 'USER' or 'BOT'
    content TEXT NOT NULL,
    timestamp TIMESTAMP NOT NULL,
    message_type VARCHAR(50), -- 'TEXT', 'TICKET_CREATED', 'FAQ'
    metadata JSONB
);
```

### BitLocker Keys Table (New)
```sql
CREATE TABLE bitlocker_devices (
    id UUID PRIMARY KEY,
    device_id VARCHAR(100) NOT NULL,
    device_name VARCHAR(255),
    user_id VARCHAR(100) NOT NULL,
    username VARCHAR(255),
    encryption_status VARCHAR(50),
    encryption_percentage INTEGER,
    recovery_key_id VARCHAR(100),
    last_checked_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
```

## Configuration Updates

### docker-compose.yml
```yaml
# Add environment variables for Asset Service
asset-service:
  environment:
    - SUPEROPS_ENABLED=true
    - SUPEROPS_API_KEY=${SUPEROPS_API_KEY}
    - SUPEROPS_SUBDOMAIN=vegaops

# Add environment variables for BitLocker Service  
bitlocker-service:
  environment:
    - SUPEROPS_ENABLED=true
    - SUPEROPS_API_KEY=${SUPEROPS_API_KEY}
    - SUPEROPS_SUBDOMAIN=vegaops
    - SUPEROPS_DC_ASSET_ID=6046864717111779328
    - BITLOCKER_STATUS_SCRIPT_ID=${BITLOCKER_STATUS_SCRIPT_ID}
    - BITLOCKER_KEY_SCRIPT_ID=${BITLOCKER_KEY_SCRIPT_ID}

# Add environment variables for AI Service
ai-service:
  environment:
    - WEBSOCKET_ENABLED=true
    - OPENAI_API_KEY=${OPENAI_API_KEY}
    - CHAT_HISTORY_LIMIT=50
```

## API Gateway Routes

### gateway.yml
```yaml
routes:
  # Asset Service
  - id: asset-service
    uri: lb://VEGAOPS-ASSET-SERVICE
    predicates:
      - Path=/assets/**
    
  # BitLocker Service  
  - id: bitlocker-service
    uri: lb://VEGAOPS-BITLOCKER-SERVICE
    predicates:
      - Path=/bitlocker/**
      
  # AI Service (HTTP)
  - id: ai-service
    uri: lb://VEGAOPS-AI-SERVICE
    predicates:
      - Path=/ai/**
      
  # AI Service (WebSocket)
  - id: ai-websocket
    uri: lb:ws://VEGAOPS-AI-SERVICE
    predicates:
      - Path=/ws/chat/**
```

## Testing Plan

### 1. AD User Creation
```bash
# Test registration
curl -X POST http://localhost:8080/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "testuser@vegaops.local",
    "firstName": "Test",
    "lastName": "User",
    "password": "Test@123"
  }'

# Verify in AD Users and Computers
# Check user's adObjectGuid in database
```

### 2. Role-Based Access Control
```bash
# Login as USER
# Try to edit another user's ticket (should fail with 403)
# Try to view another user's audit logs (should fail with 403)

# Login as ADMIN
# Edit any ticket (should succeed)
# View any audit logs (should succeed)
```

### 3. Asset Service
```bash
# Get user's assets
curl -X GET http://localhost:8080/assets/my-assets \
  -H "Authorization: Bearer $TOKEN"

# Request new asset
curl -X POST http://localhost:8080/assets/request \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"assetType": "LAPTOP", "reason": "Work from home"}'
```

### 4. BitLocker Service
```bash
# Get encrypted devices
curl -X GET http://localhost:8080/bitlocker/my-devices \
  -H "Authorization: Bearer $TOKEN"

# Request recovery key
curl -X POST http://localhost:8080/bitlocker/{deviceId}/recovery-key \
  -H "Authorization: Bearer $TOKEN"
```

### 5. AI Chat
```bash
# Connect to WebSocket
wscat -c ws://localhost:8080/ws/chat \
  -H "Authorization: Bearer $TOKEN"

# Send message
{"type": "CHAT", "content": "How do I reset my password?"}
```

## Next Steps

1. **Immediate (Building Services)**
   - [x] Build User Service with Identity Service URL fix
   - [x] Build Ticket Service with RBAC
   - [x] Build Audit Service with RBAC
   - [ ] Restart services
   - [ ] Test AD user creation
   - [ ] Test RBAC features

2. **Short Term (Asset & BitLocker)**
   - [ ] Enhance Asset Service with user assignment
   - [ ] Implement BitLocker status checking
   - [ ] Create SuperOps scripts for asset data
   - [ ] Add recovery key retrieval

3. **Medium Term (AI Chat)**
   - [ ] Implement chat session management
   - [ ] Add message persistence
   - [ ] Create FAQ integration
   - [ ] Build ticket creation from chat

4. **Long Term (Frontend)**
   - [ ] Create user dashboard components
   - [ ] Build asset management UI
   - [ ] Implement BitLocker UI
   - [ ] Add chat widget to all pages

## Security Considerations

1. **BitLocker Recovery Keys**
   - Encrypt keys at rest
   - Audit all key access
   - Require MFA for key retrieval
   - Time-limited access tokens

2. **Asset Access**
   - Users can only view their assigned assets
   - Asset reassignment requires ADMIN role
   - Track all asset changes in audit log

3. **AI Chat**
   - Rate limiting on messages
   - Content filtering
   - Session timeout after inactivity
   - Encrypted WebSocket connections

4. **AD Integration**
   - Secure credential storage
   - Encrypted communication with DC
   - Regular credential rotation
   - Audit all AD operations

## Documentation

- [ ] API documentation for new endpoints
- [ ] User guide for dashboard features
- [ ] Admin guide for asset management
- [ ] Troubleshooting guide for common issues
- [ ] SuperOps script documentation

---

**Last Updated:** February 1, 2026  
**Status:** Phase 1 Complete, Phase 2-5 In Progress
