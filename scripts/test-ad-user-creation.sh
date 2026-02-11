#!/bin/bash

# VegaOps AD User Creation - Test Script
# This script tests the complete registration flow with AD user creation

echo "========================================"
echo "VegaOps AD User Creation - Test Script"
echo "========================================"
echo ""

# Configuration
API_URL="http://localhost:8080"
IDENTITY_URL="http://localhost:8081"

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Test user data
USERNAME="testuser$(date +%s)"
EMAIL="${USERNAME}@vegaops.local"
FIRSTNAME="Test"
LASTNAME="User"
PASSWORD="Test@123"
PHONE="+1234567890"

echo "Test User Details:"
echo "  Username: $USERNAME"
echo "  Email: $EMAIL"
echo "  Name: $FIRSTNAME $LASTNAME"
echo ""

# Function to print colored output
print_success() {
    echo -e "${GREEN}✓ $1${NC}"
}

print_error() {
    echo -e "${RED}✗ $1${NC}"
}

print_info() {
    echo -e "${YELLOW}ℹ $1${NC}"
}

# Step 1: Check if services are running
echo "Step 1: Checking if services are running..."
echo "-------------------------------------------"

# Check User Service
if curl -s -f "$API_URL/actuator/health" > /dev/null 2>&1; then
    print_success "User Service is running"
else
    print_error "User Service is not accessible at $API_URL"
    echo "Please start the User Service first"
    exit 1
fi

# Check Identity Service
if curl -s -f "$IDENTITY_URL/identity/health" > /dev/null 2>&1; then
    print_success "Identity Service is running"
else
    print_error "Identity Service is not accessible at $IDENTITY_URL"
    echo "Please start the Identity Service first"
    exit 1
fi

echo ""

# Step 2: Register new user
echo "Step 2: Registering new user..."
echo "-------------------------------------------"

REGISTER_REQUEST=$(cat <<EOF
{
  "username": "$USERNAME",
  "email": "$EMAIL",
  "firstName": "$FIRSTNAME",
  "lastName": "$LASTNAME",
  "password": "$PASSWORD",
  "phoneNumber": "$PHONE"
}
EOF
)

print_info "Sending registration request..."
REGISTER_RESPONSE=$(curl -s -X POST "$API_URL/auth/register" \
  -H "Content-Type: application/json" \
  -d "$REGISTER_REQUEST")

# Check if registration was successful
if echo "$REGISTER_RESPONSE" | grep -q '"success":true'; then
    print_success "User registered successfully"

    # Extract access token
    ACCESS_TOKEN=$(echo "$REGISTER_RESPONSE" | grep -o '"accessToken":"[^"]*"' | cut -d'"' -f4)

    if [ -n "$ACCESS_TOKEN" ]; then
        print_success "Access token received"
        echo "  Token: ${ACCESS_TOKEN:0:50}..."
    fi
else
    print_error "Registration failed"
    echo "Response: $REGISTER_RESPONSE"
    exit 1
fi

echo ""

# Step 3: Wait for AD creation
echo "Step 3: Waiting for AD user creation..."
echo "-------------------------------------------"
print_info "Waiting 5 seconds for SuperOps script to complete..."
sleep 5

# Step 4: Check user details
echo ""
echo "Step 4: Verifying user details..."
echo "-------------------------------------------"

USER_DETAILS=$(curl -s -X GET "$API_URL/users/me" \
  -H "Authorization: Bearer $ACCESS_TOKEN")

# Check if user has AD linking
AD_LINKED=$(echo "$USER_DETAILS" | grep -o '"adLinked":[^,]*' | cut -d':' -f2)
AD_USERNAME=$(echo "$USER_DETAILS" | grep -o '"adUsername":"[^"]*"' | cut -d'"' -f4)
AD_OBJECT_GUID=$(echo "$USER_DETAILS" | grep -o '"adObjectGuid":"[^"]*"' | cut -d'"' -f4)

echo "User Details:"
echo "$USER_DETAILS" | jq '.' 2>/dev/null || echo "$USER_DETAILS"
echo ""

if [ "$AD_LINKED" == "true" ]; then
    print_success "AD account is linked"
    print_success "AD Username: $AD_USERNAME"
    print_success "AD ObjectGuid: $AD_OBJECT_GUID"
    echo ""
    print_success "✓✓✓ AD USER CREATION SUCCESSFUL ✓✓✓"
    echo ""
    echo "Verification Steps:"
    echo "1. Open Active Directory Users and Computers on Windows Server 2022"
    echo "2. Look for user: $AD_USERNAME"
    echo "3. Verify ObjectGuid matches: $AD_OBJECT_GUID"
    echo "4. Default password: VegaOps@2026!"
    echo "5. User must change password at next logon"
else
    print_error "AD account is NOT linked"
    print_info "This could mean:"
    print_info "  - SuperOps script failed to execute"
    print_info "  - Domain Controller is offline"
    print_info "  - SuperOps API key is invalid"
    print_info "  - Script ID or Asset ID is incorrect"
    echo ""
    echo "Check the logs for more details:"
    echo "  User Service: docker logs vegaops-user-service"
    echo "  Identity Service: docker logs vegaops-identity-service"
fi

echo ""

# Step 5: Check Identity Service directly
echo "Step 5: Testing Identity Service directly..."
echo "-------------------------------------------"

print_info "Checking AD user status via Identity Service..."
AD_STATUS=$(curl -s -X GET "$IDENTITY_URL/identity/users/$USERNAME/status/live")

echo "AD Status Response:"
echo "$AD_STATUS" | jq '.' 2>/dev/null || echo "$AD_STATUS"
echo ""

if echo "$AD_STATUS" | grep -q '"found":true'; then
    print_success "AD user found in Active Directory"

    AD_DISPLAY_NAME=$(echo "$AD_STATUS" | grep -o '"displayName":"[^"]*"' | cut -d'"' -f4)
    AD_EMAIL=$(echo "$AD_STATUS" | grep -o '"email":"[^"]*"' | cut -d'"' -f4)
    AD_ENABLED=$(echo "$AD_STATUS" | grep -o '"enabled":[^,]*' | cut -d':' -f2)
    AD_LOCKED=$(echo "$AD_STATUS" | grep -o '"locked":[^,]*' | cut -d':' -f2)

    echo "  Display Name: $AD_DISPLAY_NAME"
    echo "  Email: $AD_EMAIL"
    echo "  Enabled: $AD_ENABLED"
    echo "  Locked: $AD_LOCKED"
else
    print_error "AD user not found in Active Directory"
fi

echo ""
echo "========================================"
echo "Test Complete"
echo "========================================"
echo ""
echo "Summary:"
echo "  Username: $USERNAME"
echo "  Email: $EMAIL"
echo "  AD Linked: $AD_LINKED"
echo "  AD ObjectGuid: ${AD_OBJECT_GUID:-'Not Available'}"
echo ""
echo "Next Steps:"
echo "1. If AD linking failed, check logs for errors"
echo "2. Verify SuperOps configuration in Identity Service"
echo "3. Check SuperOps dashboard for script execution history"
echo "4. Manually verify user in Active Directory Users and Computers"
echo ""
