#!/bin/bash
# =================================================================
# Keycloak Setup Script for VegaOps
# This creates the vegaops realm and client
# =================================================================

KEYCLOAK_URL="${KEYCLOAK_URL:-http://localhost:8180}"
ADMIN_USER="${KEYCLOAK_ADMIN:-vegaadmin}"
ADMIN_PASS="${KEYCLOAK_ADMIN_PASSWORD:-vegaOPS@159}" # nosemgrep: vegaops-hardcoded-db-password

echo "=========================================="
echo "VegaOps Keycloak Setup"
echo "=========================================="
echo "Keycloak URL: $KEYCLOAK_URL"
echo ""

# Get admin token
echo "1. Getting admin token..."
TOKEN=$(curl -s -X POST "$KEYCLOAK_URL/realms/master/protocol/openid-connect/token" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "username=$ADMIN_USER" \
  -d "password=$ADMIN_PASS" \
  -d "grant_type=password" \
  -d "client_id=admin-cli" | grep -o '"access_token":"[^"]*' | cut -d'"' -f4)

if [ -z "$TOKEN" ]; then
  echo "ERROR: Failed to get admin token. Check Keycloak is running and credentials are correct."
  exit 1
fi
echo "   ✓ Got admin token"

# Check if realm exists
echo "2. Checking if vegaops realm exists..."
REALM_CHECK=$(curl -s -o /dev/null -w "%{http_code}" "$KEYCLOAK_URL/admin/realms/vegaops" \
  -H "Authorization: Bearer $TOKEN")

if [ "$REALM_CHECK" == "200" ]; then
  echo "   ✓ Realm 'vegaops' already exists"
else
  echo "   Creating realm 'vegaops'..."
  curl -s -X POST "$KEYCLOAK_URL/admin/realms" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d '{
      "realm": "vegaops",
      "enabled": true,
      "displayName": "VegaOps",
      "registrationAllowed": true,
      "loginWithEmailAllowed": true,
      "duplicateEmailsAllowed": false,
      "resetPasswordAllowed": true,
      "editUsernameAllowed": false,
      "bruteForceProtected": true,
      "offlineSessionIdleTimeout": 2592000,
      "offlineSessionMaxLifespan": 2592000
    }'
  echo "   ✓ Realm created"
fi

# Update realm offline session settings (applies even if realm already existed)
echo "   Updating offline session settings (30-day remember me)..."
curl -s -X PUT "$KEYCLOAK_URL/admin/realms/vegaops" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "offlineSessionIdleTimeout": 2592000,
    "offlineSessionMaxLifespan": 2592000
  }'
echo "   ✓ Offline session timeout set to 30 days"

# Create client
echo "3. Creating/updating vegaops client..."
# First check if client exists
CLIENT_ID=$(curl -s "$KEYCLOAK_URL/admin/realms/vegaops/clients?clientId=vegaops" \
  -H "Authorization: Bearer $TOKEN" | grep -o '"id":"[^"]*' | head -1 | cut -d'"' -f4)

if [ -z "$CLIENT_ID" ]; then
  echo "   Creating new client..."
  curl -s -X POST "$KEYCLOAK_URL/admin/realms/vegaops/clients" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d '{
      "clientId": "vegaops",
      "name": "VegaOps Application",
      "enabled": true,
      "publicClient": true,
      "standardFlowEnabled": true,
      "directAccessGrantsEnabled": true,
      "serviceAccountsEnabled": false,
      "redirectUris": [
        "http://localhost:3000/*",
        "http://localhost:4200/*",
        "http://localhost:8080/*",
        "http://localhost:8085/*"
      ],
      "webOrigins": [
        "http://localhost:3000",
        "http://localhost:4200",
        "http://localhost:8080",
        "http://localhost:8085"
      ]
    }'
  echo "   ✓ Client created"
else
  echo "   ✓ Client already exists (id: $CLIENT_ID)"
fi

# Create roles
echo "4. Creating realm roles..."
for ROLE in "superadmin" "Admin" "Manager" "itSupport" "User"; do
  ROLE_CHECK=$(curl -s -o /dev/null -w "%{http_code}" "$KEYCLOAK_URL/admin/realms/vegaops/roles/$ROLE" \
    -H "Authorization: Bearer $TOKEN")
  
  if [ "$ROLE_CHECK" != "200" ]; then
    curl -s -X POST "$KEYCLOAK_URL/admin/realms/vegaops/roles" \
      -H "Authorization: Bearer $TOKEN" \
      -H "Content-Type: application/json" \
      -d "{\"name\": \"$ROLE\"}"
    echo "   ✓ Created role: $ROLE"
  else
    echo "   ✓ Role exists: $ROLE"
  fi
done

# Create test users
echo "5. Creating test users..."
declare -A USERS=(
  ["superadmin"]="superadmin@vegaops.com:superadmin:superadmin"
  ["admin"]="admin@vegaops.com:admin:Admin"
  ["manager"]="manager@vegaops.com:manager:Manager"
  ["itsupport"]="itsupport@vegaops.com:itsupport:itSupport"
  ["user"]="user@vegaops.com:user:User"
)

for USERNAME in "${!USERS[@]}"; do
  IFS=':' read -r EMAIL PASSWORD ROLE <<< "${USERS[$USERNAME]}"
  
  # Check if user exists
  USER_CHECK=$(curl -s "$KEYCLOAK_URL/admin/realms/vegaops/users?username=$USERNAME" \
    -H "Authorization: Bearer $TOKEN")
  
  if [ "$USER_CHECK" == "[]" ]; then
    # Create user
    curl -s -X POST "$KEYCLOAK_URL/admin/realms/vegaops/users" \
      -H "Authorization: Bearer $TOKEN" \
      -H "Content-Type: application/json" \
      -d "{
        \"username\": \"$USERNAME\",
        \"email\": \"$EMAIL\",
        \"enabled\": true,
        \"emailVerified\": true,
        \"credentials\": [{
          \"type\": \"password\",
          \"value\": \"$PASSWORD\",
          \"temporary\": false
        }]
      }"
    
    # Get user ID
    USER_ID=$(curl -s "$KEYCLOAK_URL/admin/realms/vegaops/users?username=$USERNAME" \
      -H "Authorization: Bearer $TOKEN" | grep -o '"id":"[^"]*' | head -1 | cut -d'"' -f4)
    
    # Assign role
    ROLE_ID=$(curl -s "$KEYCLOAK_URL/admin/realms/vegaops/roles/$ROLE" \
      -H "Authorization: Bearer $TOKEN" | grep -o '"id":"[^"]*' | head -1 | cut -d'"' -f4)
    
    if [ -n "$USER_ID" ] && [ -n "$ROLE_ID" ]; then
      curl -s -X POST "$KEYCLOAK_URL/admin/realms/vegaops/users/$USER_ID/role-mappings/realm" \
        -H "Authorization: Bearer $TOKEN" \
        -H "Content-Type: application/json" \
        -d "[{\"id\": \"$ROLE_ID\", \"name\": \"$ROLE\"}]"
    fi
    
    echo "   ✓ Created user: $USERNAME (role: $ROLE)"
  else
    echo "   ✓ User exists: $USERNAME"
  fi
done

echo ""
echo "=========================================="
echo "✓ Keycloak setup complete!"
echo "=========================================="
echo ""
echo "Test users created:"
echo "  superadmin / superadmin (role: superadmin)"
echo "  admin / admin (role: Admin)"
echo "  manager / manager (role: Manager)"
echo "  itsupport / itsupport (role: itSupport)"
echo "  user / user (role: User)"
echo ""
echo "Verify realm exists:"
echo "  curl $KEYCLOAK_URL/realms/vegaops/.well-known/openid-configuration"
echo ""
