# AD User Creation Flow - Complete Implementation

## Overview
When a new user registers on the VegaOps web platform, the system automatically creates a corresponding Active Directory (AD) user on your Windows Server 2022 domain controller via SuperOps PowerShell script execution.

## Architecture & Flow

```
User Registration Request (Frontend)
           ↓
AuthController.registerNewUser()
           ↓
AuthService.register()
           ↓
┌─────────────────────────────────────────────────┐
│ 1. Validate & Check Duplicates                  │
│ 2. Create User in Keycloak (SSO)                │
│ 3. Save User to Local Database                  │
└─────────────────────────────────────────────────┘
           ↓
┌─────────────────────────────────────────────────┐
│ 4. Trigger AD User Creation                     │
│    IdentityServiceClient.createAdUser()          │
│         ↓                                        │
│    POST /identity/ad-users/create                │
│         ↓                                        │
│    AdUserCreationService.createAdUser()          │
│         ↓                                        │
│    SuperOpsClient.createAdUser()                 │
│         ↓                                        │
│    SuperOps API: Execute PowerShell Script       │
│         ↓                                        │
│    Script runs on Domain Controller              │
│         ↓                                        │
│    AD User Created (vegaops.local)               │
│         ↓                                        │
│    Returns objectGuid                            │
└─────────────────────────────────────────────────┘
           ↓
┌─────────────────────────────────────────────────┐
│ 5. Link AD Account to Web User                  │
│    - Set adObjectGuid                            │
│    - Set adUsername                              │
│    - Set adLinked = true                         │
│    - Save to database                            │
└─────────────────────────────────────────────────┘
           ↓
┌─────────────────────────────────────────────────┐
│ 6. Fallback: Auto-Link Existing AD User         │
│    (if creation failed but AD user exists)       │
│    AdLinkingService.autoLinkByEmail()            │
└─────────────────────────────────────────────────┘
           ↓
┌─────────────────────────────────────────────────┐
│ 7. Auto-Login & Return JWT Tokens               │
└─────────────────────────────────────────────────┘
```

## Implementation Details

### 1. User Service (VegaOps-User-Service)

#### AuthService.register() - Lines 42-115
```java
@Transactional
public AuthResponse register(RegisterRequest request) {
    // 1. Validate username & email uniqueness
    // 2. Create user in Keycloak
    // 3. Save user to local database
    
    // 4. Create AD user via SuperOps script
    try {
        AdUserCreationResponse adResponse = identityServiceClient.createAdUser(
            user.getUsername(),
            user.getEmail(),
            user.getFirstName() + " " + user.getLastName()
        );
        
        if (adResponse.isSuccess()) {
            // Link the newly created AD user
            user.setAdObjectGuid(adResponse.getObjectGuid());
            user.setAdUsername(adResponse.getAdUsername());
            user.setAdLinked(true);
            user.setAdLinkedAt(LocalDateTime.now());
        }
    } catch (Exception e) {
        // Continue registration despite AD creation failure
    }
    
    // 5. Fallback: Auto-link if AD user already exists
    if (!user.getAdLinked()) {
        adLinkingService.autoLinkByEmail(user);
    }
    
    // 6. Auto-login and return JWT
}
```

#### AdLinkingService.autoLinkByEmail() - Lines 90-161
```java
@Transactional
public void autoLinkByEmail(User user) {
    // Try to find existing AD user by email or username
    Optional<AdUserInfo> adInfo = identityServiceClient.getAdUserStatus(user.getEmail());
    
    if (adInfo.isPresent()) {
        // Link to existing AD user
        user.setAdObjectGuid(adInfo.getObjectGuid());
        // ... set other AD fields
    } else {
        // No existing AD user found - trigger creation again
        AdUserCreationResponse creationResponse = identityServiceClient.createAdUser(
            user.getUsername(),
            user.getEmail(),
            displayName
        );
        
        if (creationResponse.isSuccess()) {
            // Fetch new AD info and link
            Optional<AdUserInfo> newAdInfo = identityServiceClient.getAdUserStatus(user.getUsername());
            // Link to newly created AD user
        }
    }
}
```

#### IdentityServiceClient - Lines 1-157
```java
@Component
public class IdentityServiceClient {
    public AdUserCreationResponse createAdUser(String username, String email, String displayName) {
        // POST to Identity Service: /identity/ad-users/create
        // Returns AdUserCreationResponse with success, objectGuid, errorMessage
    }
    
    @Data @Builder
    public static class AdUserCreationResponse {
        private boolean success;
        private String objectGuid;
        private String adUsername;
        private String errorMessage;
        private String scriptOutput;
    }
}
```

### 2. Identity Service (VegaOps-Identity-Service)

#### IdentityController - Line 160
```java
@PostMapping("/ad-users/create")
public ResponseEntity<AdUserCreationResponse> createAdUserAutomated(
        @RequestBody AdUserCreateRequest request) {
    return ResponseEntity.ok(adUserCreationService.createAdUser(request));
}
```

#### AdUserCreationService - Lines 1-107
```java
@Service
public class AdUserCreationService {
    public AdUserCreationResponse createAdUser(AdUserCreateRequest request) {
        // 1. Execute SuperOps script
        ScriptExecutionResponse scriptResponse = superOpsClient.createAdUser(
            request.getUsername(),
            request.getEmail(),
            request.getDisplayName()
        );
        
        // 2. Check if successful
        boolean success = superOpsClient.isSuccessResponse(scriptResponse);
        
        // 3. Parse objectGuid from output
        String objectGuid = parseObjectGuidFromOutput(scriptResponse.getOutput());
        
        // 4. Return response
        return AdUserCreationResponse.builder()
            .success(success)
            .adUsername(request.getUsername())
            .objectGuid(objectGuid)
            .scriptOutput(scriptResponse.getOutput())
            .build();
    }
}
```

#### SuperOpsClient.createAdUser() - Lines 250-283
```java
public ScriptExecutionResponse createAdUser(String username, String email, String displayName) {
    // 1. Build script parameters
    List<Map<String, String>> parameters = new ArrayList<>();
    parameters.add(Map.of("name", "NewUsername", "value", username));
    parameters.add(Map.of("name", "Email", "value", email));
    parameters.add(Map.of("name", "DisplayName", "value", displayName));
    
    // 2. Execute script on domain controller
    ScriptExecutionResponse response = executeScript(
        createUserAdScriptId,       // "2151314743307689984"
        domainControllerAssetId,    // "6046864717111779328"
        parameters,
        username
    );
    
    // 3. Return response
    return response;
}
```

### 3. SuperOps Configuration

#### application.yml (Identity Service)
```yaml
integration:
  superops:
    enabled: true
    api-url: https://api.superops.ai/msp
    api-key: ${SUPEROPS_API_KEY}
    subdomain: vegaops
    dc-asset-id: "6046864717111779328"
    scripts:
      create-user-ad: "2151314743307689984"
```

## PowerShell Script (Running on Windows Server 2022 DC)

The SuperOps script with ID `2151314743307689984` runs on your domain controller and:

1. Creates a new AD user with provided username, email, and display name
2. Sets default password: `VegaOps@2026!`
3. Requires user to change password at next logon
4. Returns the AD objectGuid for linking

**Expected Script Variables:**
- `NewUsername` - The AD username (e.g., "jdoe")
- `Email` - User's email (e.g., "jdoe@vegaops.local")
- `DisplayName` - Full name (e.g., "John Doe")

**Expected Output:**
```
--- VegaOps AD Sync Debug ---
Creating new user...
Success: User created in AD.
ObjectGuid: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
```

## Error Handling (Option B - Registration Succeeds)

The implementation follows **Option B** from the plan:

✅ **If AD creation fails:**
- User registration **still succeeds**
- User can login to VegaOps
- AD creation is logged as failed
- Admin can manually retry AD creation later
- User marked as `adLinked = false`

✅ **If AD creation succeeds:**
- User registered in VegaOps
- User created in Keycloak
- User created in Active Directory
- AD account linked via `objectGuid`
- User marked as `adLinked = true`

## Testing the Flow

### 1. Register a New User

```bash
curl -X POST http://localhost:8080/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "testuser@vegaops.local",
    "firstName": "Test",
    "lastName": "User",
    "password": "Test@123",
    "phoneNumber": "+1234567890"
  }'
```

### 2. Expected Behavior

**In VegaOps Database:**
```sql
SELECT username, email, ad_username, ad_object_guid, ad_linked 
FROM users 
WHERE username = 'testuser';
```

**Expected Result:**
```
username   | email                  | ad_username | ad_object_guid                        | ad_linked
-----------|------------------------|-------------|---------------------------------------|----------
testuser   | testuser@vegaops.local | testuser    | xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx | true
```

**In Active Directory:**
- Open "Active Directory Users and Computers" on Windows Server 2022
- Navigate to your domain (vegaops.local)
- Look for user "testuser"
- Verify user properties match

### 3. Check Logs

**User Service Logs:**
```
Registering new user: testuser
User registered successfully: testuser with ID: ...
Triggering AD user creation for: testuser
AD user created and linked: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
```

**Identity Service Logs:**
```
Automated AD user creation request: testuser
Creating AD user via SuperOps: username=testuser, email=testuser@vegaops.local
AD user created successfully: testuser
Extracted objectGuid from output: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
```

## Verification Checklist

- [✅] User Service has `IdentityServiceClient` with `createAdUser()` method
- [✅] `AuthService.register()` calls `identityServiceClient.createAdUser()`
- [✅] Identity Service has `AdUserCreationService` implemented
- [✅] Identity Service endpoint `/identity/ad-users/create` exists
- [✅] `SuperOpsClient.createAdUser()` method exists
- [✅] SuperOps script ID configured: `2151314743307689984`
- [✅] Domain Controller asset ID configured: `6046864717111779328`
- [✅] Error handling follows Option B (registration succeeds despite failures)
- [✅] Fallback auto-linking implemented in `AdLinkingService`
- [✅] objectGuid parsing from script output

## Environment Variables Required

### docker-compose.yml or Kubernetes ConfigMap

```yaml
# Identity Service
SUPEROPS_ENABLED: "true"
SUPEROPS_API_KEY: "your-api-key-here"
SUPEROPS_SUBDOMAIN: "vegaops"
SUPEROPS_DC_ASSET_ID: "6046864717111779328"
SUPEROPS_CREATE_USER_SCRIPT_ID: "2151314743307689984"
```

## API Endpoints

### User Service
- `POST /auth/register` - Register new user (triggers AD creation)

### Identity Service
- `POST /identity/ad-users/create` - Create AD user via SuperOps script
- `GET /identity/users/{identifier}/status/live` - Check if AD user exists

## Database Schema

### users table (User Service)
```sql
ad_username VARCHAR(255),
ad_object_guid VARCHAR(50),
ad_display_name VARCHAR(255),
ad_department VARCHAR(255),
ad_job_title VARCHAR(255),
ad_linked BOOLEAN DEFAULT FALSE,
ad_linked_at TIMESTAMP
```

## Success Criteria

When a user registers:
1. ✅ User account created in VegaOps database
2. ✅ User account created in Keycloak (SSO)
3. ✅ SuperOps script triggered on DC
4. ✅ AD user created on Windows Server 2022
5. ✅ objectGuid extracted and stored
6. ✅ User marked as `ad_linked = true`
7. ✅ User auto-logged in with JWT tokens
8. ✅ If any step fails, registration still succeeds

## Troubleshooting

### AD User Not Created
- Check SuperOps API key is valid
- Verify script ID: `2151314743307689984`
- Verify DC asset ID: `6046864717111779328`
- Check Identity Service logs for errors
- Verify Windows Server 2022 DC is online
- Check SuperOps dashboard for script execution history

### User Not Linked (ad_linked = false)
- Check if SuperOps script returned objectGuid
- Verify script output parsing in `AdUserCreationService`
- Check Identity Service logs
- Manually link user: `POST /users/{userId}/ad/link`

### Registration Fails Completely
- This should NOT happen (Option B)
- Check if Keycloak is running
- Check if User Service database is accessible
- Verify unique username/email constraints

## Next Steps

The implementation is **complete and ready to use**. To test:

1. Start all services (User Service, Identity Service, Keycloak, PostgreSQL)
2. Ensure SuperOps configuration is correct
3. Register a new user via API or frontend
4. Check logs for AD creation success
5. Verify user in Active Directory Users and Computers
6. Verify `ad_linked = true` in database

## Documentation Links

- Identity Service API: http://localhost:8081/swagger-ui.html
- User Service API: http://localhost:8085/swagger-ui.html
- SuperOps Script Dashboard: https://vegaops.superops.ai
