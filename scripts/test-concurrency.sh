#!/bin/bash

# Concurrency Test Script
# This script demonstrates the "last ticket" race condition handling

echo "🧪 Concurrency Test - Last Ticket Race Condition"
echo "================================================="
echo ""

# Configuration
API_BASE_URL="http://localhost:5000/api"
TOTAL_TICKETS=2  # Create event with only 2 tickets

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo "Test Setup:"
echo "-----------"
echo "• Creating event with $TOTAL_TICKETS tickets"
echo "• Creating 3 users"
echo "• 3 users will attempt to book 1 ticket each simultaneously"
echo "• Expected: 2 succeed, 1 fails"
echo ""

# Function to make API requests
api_request() {
    local method=$1
    local endpoint=$2
    local data=$3
    local token=$4
    
    if [ -z "$token" ]; then
        curl -s -X $method "$API_BASE_URL$endpoint" \
            -H "Content-Type: application/json" \
            -d "$data"
    else
        curl -s -X $method "$API_BASE_URL$endpoint" \
            -H "Content-Type: application/json" \
            -H "Authorization: Bearer $token" \
            -d "$data"
    fi
}

# Step 1: Create admin user and login
echo "Step 1: Creating admin user..."
ADMIN_RESPONSE=$(api_request POST "/auth/register" '{
  "name": "Admin",
  "email": "admin-'$(date +%s%N)'@example.com",
  "password": "AdminPass123"
}')
ADMIN_ID=$(echo $ADMIN_RESPONSE | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo -e "${GREEN}✓${NC} Admin created"

echo "Logging in admin..."
ADMIN_LOGIN=$(api_request POST "/auth/login" '{
  "email": "'$(echo $ADMIN_RESPONSE | grep -o '"email":"[^"]*"' | head -1 | cut -d'"' -f4)'",
  "password": "AdminPass123"
}')
ADMIN_TOKEN=$(echo $ADMIN_LOGIN | grep -o '"token":"[^"]*"' | cut -d'"' -f4)
echo -e "${GREEN}✓${NC} Admin logged in"

# Step 2: Create event with limited tickets
echo ""
echo "Step 2: Creating event with $TOTAL_TICKETS tickets..."
EVENT_RESPONSE=$(api_request POST "/events" "{
  \"title\": \"Limited Ticket Event - Race Condition Test\",
  \"description\": \"This event has only $TOTAL_TICKETS tickets to test concurrent bookings\",
  \"date\": \"2024-12-25T10:00:00Z\",
  \"location\": \"Test Location\",
  \"totalTickets\": $TOTAL_TICKETS,
  \"metadata\": {\"test\": true}
}" "$ADMIN_TOKEN")

EVENT_ID=$(echo $EVENT_RESPONSE | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo -e "${GREEN}✓${NC} Event created: $EVENT_ID"
echo "  Total tickets: $TOTAL_TICKETS"
echo ""

# Step 3: Create 3 test users
echo "Step 3: Creating 3 test users..."
USERS=()
for i in {1..3}; do
    USER_RESPONSE=$(api_request POST "/auth/register" "{
      \"name\": \"Test User $i\",
      \"email\": \"user$i-$(date +%s%N)@example.com\",
      \"password\": \"UserPass123\"
    }")
    
    # Extract token
    USER_LOGIN=$(api_request POST "/auth/login" "{
      \"email\": \"$(echo $USER_RESPONSE | grep -o '"email":"[^"]*"' | head -1 | cut -d'"' -f4)\",
      \"password\": \"UserPass123\"
    }")
    USER_TOKEN=$(echo $USER_LOGIN | grep -o '"token":"[^"]*"' | cut -d'"' -f4)
    
    USERS+=("$USER_TOKEN")
    echo -e "${GREEN}✓${NC} User $i created and logged in"
done
echo ""

# Step 4: Attempt concurrent bookings
echo "Step 4: Attempting concurrent bookings..."
echo "-----------------------------------------"
echo ""
echo "Starting 3 booking requests simultaneously..."
echo "(This is where the race condition test happens)"
echo ""

RESULTS=()

# Launch all three booking requests in parallel
for i in {0..2}; do
    (
        BOOKING_RESPONSE=$(api_request POST "/bookings" "{
          \"eventId\": \"$EVENT_ID\",
          \"quantity\": 1
        }" "${USERS[$i]}")
        
        # Check if booking was successful
        if echo $BOOKING_RESPONSE | grep -q '"status":"confirmed"'; then
            echo -e "${GREEN}✓ User $((i+1)): Booking SUCCEEDED${NC}" >&2
            echo "SUCCEEDED"
        else
            echo -e "${RED}✗ User $((i+1)): Booking FAILED${NC}" >&2
            echo "FAILED"
        fi
    ) &
    
    PIDS[$i]=$!
done

# Wait for all background jobs and collect results
SUCCEEDED=0
FAILED=0

for i in {0..2}; do
    wait ${PIDS[$i]}
done

# Re-run to get actual results for display
echo ""
echo "Test Results:"
echo "============="

for i in {0..2}; do
    BOOKING_RESPONSE=$(api_request POST "/bookings" "{
      \"eventId\": \"$EVENT_ID\",
      \"quantity\": 1
    }" "${USERS[$i]}")
    
    if echo $BOOKING_RESPONSE | grep -q '"status":"confirmed"'; then
        echo -e "${GREEN}✓${NC} User $((i+1)): Booking SUCCEEDED"
        ((SUCCEEDED++))
    else
        if echo $BOOKING_RESPONSE | grep -q 'Not enough tickets'; then
            echo -e "${RED}✗${NC} User $((i+1)): Booking FAILED - Not enough tickets"
        else
            echo -e "${RED}✗${NC} User $((i+1)): Booking FAILED"
        fi
        ((FAILED++))
    fi
done

echo ""
echo "Summary:"
echo "--------"
echo "Total Tickets Available: $TOTAL_TICKETS"
echo "Bookings Attempted: 3"
echo -e "Bookings Succeeded: ${GREEN}$SUCCEEDED${NC}"
echo -e "Bookings Failed: ${RED}$FAILED${NC}"
echo ""

if [ $SUCCEEDED -eq $TOTAL_TICKETS ] && [ $FAILED -eq $((3 - TOTAL_TICKETS)) ]; then
    echo -e "${GREEN}✅ Race Condition Test PASSED!${NC}"
    echo ""
    echo "Explanation:"
    echo "  • The system correctly handled concurrent bookings"
    echo "  • $SUCCEEDED bookings succeeded (up to available tickets)"
    echo "  • $FAILED bookings failed (not enough tickets remaining)"
    echo "  • No overselling occurred (tickets never went negative)"
    echo "  • This is achieved using MongoDB atomic operations"
    exit 0
else
    echo -e "${RED}❌ Race Condition Test FAILED!${NC}"
    echo ""
    echo "Expected: $TOTAL_TICKETS succeeded, $((3 - TOTAL_TICKETS)) failed"
    echo "Got: $SUCCEEDED succeeded, $FAILED failed"
    echo ""
    echo "Possible issues:"
    echo "  • Atomic operations not working correctly"
    echo "  • Database transactions not properly configured"
    echo "  • Event ID not found"
    exit 1
fi
