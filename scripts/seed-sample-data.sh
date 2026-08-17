#!/bin/bash

# Event & Ticket System - Sample Data Setup Script
# This script populates sample data for testing

set -e

echo "📊 Generating Sample Data..."
echo "=============================="

# Wait for server to be ready
echo "Waiting for API to be ready..."
sleep 2

BASE_URL="http://localhost:5000/api"

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Function to make requests
make_request() {
    local method=$1
    local endpoint=$2
    local data=$3
    local token=$4
    
    if [ -z "$token" ]; then
        curl -s -X $method "$BASE_URL$endpoint" \
            -H "Content-Type: application/json" \
            -d "$data"
    else
        curl -s -X $method "$BASE_URL$endpoint" \
            -H "Content-Type: application/json" \
            -H "Authorization: Bearer $token" \
            -d "$data"
    fi
}

# 1. Create admin user
echo -n "Creating admin user... "
ADMIN_RESPONSE=$(make_request POST "/auth/register" '{
  "name": "Admin User",
  "email": "admin@example.com",
  "password": "AdminPass123"
}')
ADMIN_ID=$(echo $ADMIN_RESPONSE | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo -e "${GREEN}✓${NC}"

# 2. Login admin
echo -n "Logging in admin... "
ADMIN_LOGIN=$(make_request POST "/auth/login" '{
  "email": "admin@example.com",
  "password": "AdminPass123"
}')
ADMIN_TOKEN=$(echo $ADMIN_LOGIN | grep -o '"token":"[^"]*"' | cut -d'"' -f4)
echo -e "${GREEN}✓${NC}"

# 3. Create regular user
echo -n "Creating regular user... "
USER_RESPONSE=$(make_request POST "/auth/register" '{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "UserPass123"
}')
USER_ID=$(echo $USER_RESPONSE | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
echo -e "${GREEN}✓${NC}"

# 4. Login user
echo -n "Logging in user... "
USER_LOGIN=$(make_request POST "/auth/login" '{
  "email": "john@example.com",
  "password": "UserPass123"
}')
USER_TOKEN=$(echo $USER_LOGIN | grep -o '"token":"[^"]*"' | cut -d'"' -f4)
echo -e "${GREEN}✓${NC}"

# 5. Create events (as admin)
echo ""
echo "Creating events..."

create_event() {
    local title=$1
    local description=$2
    local date=$3
    local location=$4
    local tickets=$5
    
    EVENT_RESPONSE=$(make_request POST "/events" "{
      \"title\": \"$title\",
      \"description\": \"$description\",
      \"date\": \"$date\",
      \"location\": \"$location\",
      \"totalTickets\": $tickets,
      \"metadata\": {
        \"tags\": [\"conference\", \"networking\"],
        \"guestSpeakers\": []
      }
    }" "$ADMIN_TOKEN")
    
    EVENT_ID=$(echo $EVENT_RESPONSE | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
    echo -e "${GREEN}✓${NC} Created: $title (ID: $EVENT_ID)"
    echo $EVENT_ID
}

EVENT1=$(create_event \
  "Tech Conference 2024" \
  "A comprehensive conference covering latest technologies and industry trends for professionals and enthusiasts" \
  "2024-12-15T09:00:00Z" \
  "Convention Center, New York" \
  100)

EVENT2=$(create_event \
  "Web Development Bootcamp" \
  "Intensive training program covering modern web development technologies and best practices" \
  "2024-11-20T10:00:00Z" \
  "Tech Hub, San Francisco" \
  50)

EVENT3=$(create_event \
  "AI & Machine Learning Summit" \
  "Explore the latest advances in artificial intelligence and machine learning with industry experts" \
  "2024-10-10T13:00:00Z" \
  "Science Museum, Boston" \
  75)

# 6. Book tickets
echo ""
echo "Booking tickets..."

make_request POST "/bookings" "{
  \"eventId\": \"$EVENT1\",
  \"quantity\": 2
}" "$USER_TOKEN" > /dev/null
echo -e "${GREEN}✓${NC} User booked 2 tickets for Tech Conference"

make_request POST "/bookings" "{
  \"eventId\": \"$EVENT2\",
  \"quantity\": 1
}" "$USER_TOKEN" > /dev/null
echo -e "${GREEN}✓${NC} User booked 1 ticket for Web Development Bootcamp"

make_request POST "/bookings" "{
  \"eventId\": \"$EVENT3\",
  \"quantity\": 3
}" "$USER_TOKEN" > /dev/null
echo -e "${GREEN}✓${NC} User booked 3 tickets for AI Summit"

echo ""
echo "✅ Sample data created successfully!"
echo ""
echo "Test Data Summary:"
echo "==================="
echo "Admin User:"
echo "  Email: admin@example.com"
echo "  Password: AdminPass123"
echo ""
echo "Regular User:"
echo "  Email: john@example.com"
echo "  Password: UserPass123"
echo ""
echo "Sample Events Created:"
echo "  1. Tech Conference 2024"
echo "  2. Web Development Bootcamp"
echo "  3. AI & Machine Learning Summit"
echo ""
echo "Use Postman Collection to test the API!"
