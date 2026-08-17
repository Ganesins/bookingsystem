# Event & Ticket System API

A RESTful API for managing events and ticket bookings with high flexibility for event details and high integrity for transactional data. Built with Node.js, Express, MySQL, and MongoDB.

## Table of Contents

1. [Project Overview](#project-overview)
2. [Architecture](#architecture)
3. [Technical Stack](#technical-stack)
4. [Setup & Installation](#setup--installation)
5. [Configuration](#configuration)
6. [API Endpoints](#api-endpoints)
7. [Security Features](#security-features)
8. [Database Schema](#database-schema)
9. [Design Decisions](#design-decisions)
10. [Concurrency Handling](#concurrency-handling)
11. [Error Handling](#error-handling)

---

## Project Overview

This Event & Ticket System API demonstrates a production-ready backend solution that:

- **Handles High-Flexibility Data**: Event details with flexible metadata stored in MongoDB
- **Manages High-Integrity Transactions**: Ticket bookings with ACID compliance using MySQL
- **Implements Robust Security**: CORS, rate limiting, input validation, JWT authentication
- **Manages Concurrency**: Atomic operations for the "last ticket" race condition problem

### Key Features

✅ User registration and JWT-based authentication  
✅ Admin-only event creation and management  
✅ Event listing with pagination  
✅ Secure ticket booking with concurrency handling  
✅ User booking history with event details  
✅ Comprehensive error handling and logging  
✅ Rate limiting and security headers  
✅ Input validation and sanitization  

---

## Architecture

### Database Strategy

```
┌─────────────────────────────────────────┐
│      Event & Ticket System API          │
│         (Node.js + Express)             │
└────────────────┬────────────────────────┘
                 │
        ┌────────┴────────┐
        │                 │
   ┌────▼─────┐      ┌───▼──────┐
   │  MySQL   │      │ MongoDB  │
   │          │      │          │
   │ - Users  │      │- Events  │
   │ - Booking│      │- Logs    │
   └──────────┘      └──────────┘
```

### Technology Separation

| Data Type | Database | Reason |
|-----------|----------|--------|
| Users, Bookings | MySQL | ACID compliance, referential integrity, relational data |
| Events, Logs | MongoDB | Flexible schemas, nested metadata, document-based storage |

---

## Technical Stack

- **Runtime**: Node.js 16+
- **Framework**: Express.js 4.18+
- **MySQL ORM**: Sequelize 6.35+
- **MongoDB ODM**: Mongoose 8.0+
- **Authentication**: JWT (JSON Web Tokens)
- **Password Hashing**: bcryptjs
- **Validation**: express-validator
- **Security**: Helmet, CORS, express-rate-limit
- **Environment**: dotenv

---

## Setup & Installation

### Prerequisites

- Node.js 16 or higher
- MySQL Server 5.7 or higher
- MongoDB Server 4.4 or higher
- npm or yarn package manager

### Installation Steps

1. **Clone the repository** (or extract the project files)

```bash
cd event-ticket-system
```

2. **Install dependencies**

```bash
npm install
```

3. **Set up environment variables**

```bash
# Copy the example environment file
cp .env.example .env

# Edit .env with your database credentials
nano .env
```

4. **Configure MySQL**

```bash
# Create the database
mysql -u root -p -e "CREATE DATABASE event_ticket_system;"

# Run the setup script
mysql -u root -p event_ticket_system < database/mysql_setup.sql
```

5. **Start the server**

```bash
# Development mode (with auto-reload)
npm run dev

# Production mode
npm start
```

The API will be running at `http://localhost:5000`

---

## Configuration

### Environment Variables (.env)

```env
# MySQL Configuration
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=your_password
MYSQL_DATABASE=event_ticket_system

# MongoDB Configuration
MONGODB_URI=mongodb://localhost:27017/event_ticket_system

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
JWT_EXPIRE=7d

# Server Configuration
PORT=5000
NODE_ENV=development

# CORS Configuration
CORS_ORIGIN=http://localhost:3000

# Admin Configuration
ADMIN_EMAIL=admin@example.com
```

---

## API Endpoints

### Authentication Endpoints

#### Register User
```http
POST /api/auth/register
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "SecurePass123"
}
```

**Response (201):**
```json
{
  "message": "User registered successfully",
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "user"
  }
}
```

#### Login User
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "SecurePass123"
}
```

**Response (200):**
```json
{
  "message": "Login successful",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "user"
  }
}
```

#### Get Current User
```http
GET /api/auth/me
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "user"
  }
}
```

---

### Event Endpoints

#### Create Event (Admin Only)
```http
POST /api/events
Authorization: Bearer <admin_token>
Content-Type: application/json

{
  "title": "Tech Conference 2024",
  "description": "A comprehensive conference covering latest technologies and industry trends",
  "date": "2024-12-15T09:00:00Z",
  "location": "Convention Center, City",
  "totalTickets": 500,
  "metadata": {
    "guestSpeakers": ["John Smith", "Jane Doe"],
    "tags": ["technology", "networking"],
    "seatingChartUrl": "https://example.com/seating"
  }
}
```

**Response (201):**
```json
{
  "message": "Event created successfully",
  "event": {
    "id": "65a1b2c3d4e5f6g7h8i9j0k1",
    "title": "Tech Conference 2024",
    "description": "A comprehensive conference...",
    "date": "2024-12-15T09:00:00Z",
    "location": "Convention Center, City",
    "totalTickets": 500,
    "availableTickets": 500,
    "metadata": {...},
    "createdAt": "2024-01-15T10:30:00Z"
  }
}
```

#### List All Events
```http
GET /api/events?page=1&limit=10
```

**Response (200):**
```json
{
  "message": "Events retrieved successfully",
  "data": [
    {
      "id": "65a1b2c3d4e5f6g7h8i9j0k1",
      "title": "Tech Conference 2024",
      "description": "...",
      "date": "2024-12-15T09:00:00Z",
      "location": "Convention Center, City",
      "totalTickets": 500,
      "availableTickets": 450,
      "metadata": {...},
      "createdAt": "2024-01-15T10:30:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 50,
    "totalPages": 5
  }
}
```

#### Get Event by ID
```http
GET /api/events/65a1b2c3d4e5f6g7h8i9j0k1
```

**Response (200):**
```json
{
  "event": {
    "id": "65a1b2c3d4e5f6g7h8i9j0k1",
    "title": "Tech Conference 2024",
    ...
  }
}
```

#### Update Event (Admin Only)
```http
PUT /api/events/65a1b2c3d4e5f6g7h8i9j0k1
Authorization: Bearer <admin_token>
Content-Type: application/json

{
  "title": "Tech Conference 2024 - Updated",
  "totalTickets": 600
}
```

#### Delete Event (Admin Only)
```http
DELETE /api/events/65a1b2c3d4e5f6g7h8i9j0k1
Authorization: Bearer <admin_token>
```

---

### Booking Endpoints

#### Book Ticket
```http
POST /api/bookings
Authorization: Bearer <user_token>
Content-Type: application/json

{
  "eventId": "65a1b2c3d4e5f6g7h8i9j0k1",
  "quantity": 2
}
```

**Response (201):**
```json
{
  "message": "Ticket booked successfully",
  "booking": {
    "id": "660e8400-e29b-41d4-a716-446655440001",
    "eventId": "65a1b2c3d4e5f6g7h8i9j0k1",
    "userId": "550e8400-e29b-41d4-a716-446655440000",
    "quantity": 2,
    "status": "confirmed",
    "totalPrice": 0,
    "bookingDate": "2024-01-15T11:00:00Z"
  }
}
```

#### Get My Bookings
```http
GET /api/bookings
Authorization: Bearer <user_token>
```

**Response (200):**
```json
{
  "message": "Bookings retrieved successfully",
  "bookings": [
    {
      "id": "660e8400-e29b-41d4-a716-446655440001",
      "eventId": "65a1b2c3d4e5f6g7h8i9j0k1",
      "quantity": 2,
      "status": "confirmed",
      "totalPrice": 0,
      "bookingDate": "2024-01-15T11:00:00Z",
      "event": {
        "title": "Tech Conference 2024",
        "date": "2024-12-15T09:00:00Z",
        "location": "Convention Center, City"
      }
    }
  ]
}
```

#### Get Booking Details
```http
GET /api/bookings/660e8400-e29b-41d4-a716-446655440001
Authorization: Bearer <user_token>
```

#### Cancel Booking
```http
DELETE /api/bookings/660e8400-e29b-41d4-a716-446655440001
Authorization: Bearer <user_token>
```

**Response (200):**
```json
{
  "message": "Booking cancelled successfully",
  "booking": {
    "id": "660e8400-e29b-41d4-a716-446655440001",
    "status": "cancelled"
  }
}
```

---

## Security Features

### 1. Input Integrity
- **Validation Middleware**: All incoming requests are validated using `express-validator`
- **Sanitization**: Input data is sanitized and trimmed
- **Type Checking**: Strict type validation for all fields
- **Example**: Email format validation, password strength requirements

### 2. Header Protection
- **Helmet.js**: Automatically sets security headers
  - `X-Frame-Options`: Prevents clickjacking
  - `X-Content-Type-Options`: Prevents MIME type sniffing
  - `Content-Security-Policy`: Prevents XSS attacks
  - `Strict-Transport-Security`: Enforces HTTPS

### 3. Access Control (CORS)
- **Configured Origins**: Only specified origins can access the API
- **Credential Support**: Properly handles cross-origin credentials
- **Method Restrictions**: Only allows specified HTTP methods

```javascript
cors({
  origin: process.env.CORS_ORIGIN,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH']
})
```

### 4. Data Exposure Prevention
- **Password Protection**: Passwords are never included in API responses
- **Hash Verification**: Uses bcryptjs for secure password hashing (10 salt rounds)
- **Token Expiration**: JWT tokens have expiration time
- **Selective Attributes**: Database queries exclude sensitive fields

```javascript
// Example: Never expose passwords
User.findByPk(userId, { attributes: { exclude: ['password'] } })
```

### 5. Traffic Control (Rate Limiting)
- **Global Rate Limiter**: 100 requests per 15 minutes per IP
- **Protection Against**:
  - Brute force attacks
  - Denial-of-Service (DoS) attempts
  - API abuse

```javascript
rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: 'Too many requests, please try again later'
})
```

---

## Database Schema

### MySQL Tables

#### users table
```sql
CREATE TABLE users (
  id CHAR(36) PRIMARY KEY,           -- UUID
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,    -- Hashed
  role ENUM('user', 'admin'),
  createdAt TIMESTAMP,
  updatedAt TIMESTAMP
);
```

#### bookings table
```sql
CREATE TABLE bookings (
  id CHAR(36) PRIMARY KEY,           -- UUID
  userId CHAR(36) NOT NULL,          -- FK to users
  eventId VARCHAR(255) NOT NULL,     -- MongoDB ObjectId
  quantity INT NOT NULL,
  totalPrice DECIMAL(10, 2),
  status ENUM('pending', 'confirmed', 'cancelled'),
  bookingDate TIMESTAMP,
  createdAt TIMESTAMP,
  updatedAt TIMESTAMP,
  FOREIGN KEY (userId) REFERENCES users(id)
);
```

### MongoDB Collections

#### events collection
```javascript
{
  _id: ObjectId,
  title: String,
  description: String,
  date: Date,
  location: String,
  totalTickets: Number,
  availableTickets: Number,
  metadata: Object,           // Flexible
  createdBy: String,          // Admin ID
  createdAt: Date,
  updatedAt: Date
}
```

#### system_logs collection
```javascript
{
  _id: ObjectId,
  action: String,
  userId: String,
  details: Object,
  ipAddress: String,
  userAgent: String,
  timestamp: Date
}
```

---

## Design Decisions

### 1. **Dual-Database Architecture**

**Decision**: Use MySQL for transactional data (users, bookings) and MongoDB for flexible data (events, logs).

**Rationale**:
- MySQL provides ACID compliance and referential integrity for critical booking transactions
- MongoDB allows flexible event schemas with nested metadata (guest speakers, tags, seating charts)
- Separation of concerns: Each database handles what it does best
- Scalability: Can scale databases independently based on load

### 2. **Concurrency Handling with MongoDB Transactions**

**Decision**: Use MongoDB sessions and atomic operations to handle the "last ticket" race condition.

**Rationale**:
- MongoDB transactions ensure that ticket decrement and booking creation are atomic
- `findByIdAndUpdate` with `$inc` operator is atomic at the document level
- Prevents overselling when multiple users book simultaneously
- The session-based transaction approach ensures consistency

### 3. **JWT for Stateless Authentication**

**Decision**: Use JWT tokens instead of session-based authentication.

**Rationale**:
- Stateless: No need to store sessions on the server
- Scalable: Works well with load balancers and microservices
- Mobile-friendly: Easy for mobile app clients
- Standard: Industry-standard for API authentication

### 4. **Role-Based Access Control (RBAC)**

**Decision**: Implement simple admin/user roles for authorization.

**Rationale**:
- Flexible: Can be extended with more granular permissions
- Simple: Straightforward implementation for current requirements
- Secure: Prevents non-admin users from modifying events

### 5. **Centralized Error Handling**

**Decision**: Implement global error handling middleware.

**Rationale**:
- Consistent: All errors formatted consistently
- Secure: Sensitive error details hidden in production
- Maintainable: Single point for error handling logic
- Debugging: Development errors include full stack traces

---

## Concurrency Handling

### The Race Condition Problem

When multiple users try to book the last ticket simultaneously:

```
User A checks: availableTickets = 1 ✓
User B checks: availableTickets = 1 ✓
User A books:  availableTickets = 0
User B books:  availableTickets = -1 ✗ OVERSOLD!
```

### Solution: Atomic Updates with MongoDB

```javascript
// CORRECT: Atomic operation
const event = await Event.findByIdAndUpdate(
  eventId,
  { $inc: { availableTickets: -quantity } },  // Atomic increment
  { new: true, session }
);

// Check if update was successful
if (event.availableTickets < 0) {
  // Rollback transaction
  await session.abortTransaction();
  return res.status(400).json({ message: 'Not enough tickets' });
}
```

**How it works**:
1. MongoDB's `$inc` operator atomically increments/decrements a field
2. The operation is either fully applied or not applied (no partial updates)
3. MongoDB Sessions ensure transaction consistency
4. If available tickets go negative, transaction is rolled back

---

## Error Handling

### Global Error Handler Middleware

All errors are caught and formatted consistently:

```json
{
  "error": "ValidationError",
  "message": "Input validation failed",
  "details": [
    {
      "field": "email",
      "message": "Valid email is required"
    }
  ],
  "statusCode": 400
}
```

### Common Status Codes

- **200**: Success
- **201**: Resource created
- **400**: Bad request (validation errors)
- **401**: Unauthorized (auth errors)
- **403**: Forbidden (insufficient permissions)
- **404**: Not found
- **500**: Internal server error

### Error Types Handled

- Validation errors
- JWT errors (invalid, expired tokens)
- Database errors (Sequelize, Mongoose)
- General application errors
- Graceful 404 handling

---

## Performance Considerations

### Database Indexes

**MySQL Indexes**:
- `users.email`: Fast email lookups during login
- `bookings.userId`: Fast user booking retrieval
- `bookings.eventId`: Fast event booking queries
- `bookings.status`: Fast status-based queries

**MongoDB Indexes**:
- `events.createdAt`: Fast pagination/sorting
- `system_logs.timestamp`: Fast log retrieval
- `system_logs.action`: Fast action-based queries

### Connection Pooling

- **MySQL**: Pool of 5 connections, idle timeout 10 seconds
- **MongoDB**: Connection pool managed by Mongoose

### Rate Limiting

- 100 requests per 15 minutes per IP address
- Protects against abuse and DoS attacks

---

## Testing

### Example: Testing Concurrency

```bash
# Test simultaneous bookings for last ticket
# Run these commands in parallel:

curl -X POST http://localhost:5000/api/bookings \
  -H "Authorization: Bearer token1" \
  -H "Content-Type: application/json" \
  -d '{"eventId":"abc123","quantity":1}'

curl -X POST http://localhost:5000/api/bookings \
  -H "Authorization: Bearer token2" \
  -H "Content-Type: application/json" \
  -d '{"eventId":"abc123","quantity":1}'

# Only one should succeed; the other should get "Not enough tickets"
```

---

## Deployment

### Environment Setup for Production

```env
NODE_ENV=production
MYSQL_HOST=your-mysql-host.com
MYSQL_PASSWORD=strong_password_here
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/db_name
JWT_SECRET=very_long_random_secret_key_change_this
CORS_ORIGIN=https://yourdomain.com
```

### Security Checklist

- [ ] Change JWT_SECRET to a strong random value
- [ ] Use strong MySQL passwords
- [ ] Enable MongoDB authentication
- [ ] Set CORS_ORIGIN to your frontend domain
- [ ] Use HTTPS in production
- [ ] Set NODE_ENV=production
- [ ] Enable database backups
- [ ] Monitor error logs
- [ ] Implement request logging
- [ ] Use environment variables for secrets

---

## Support & Troubleshooting

### Common Issues

1. **MySQL Connection Error**
   - Verify MySQL is running: `mysql -u root -p`
   - Check credentials in .env file
   - Ensure database exists: `CREATE DATABASE event_ticket_system;`

2. **MongoDB Connection Error**
   - Verify MongoDB is running: `mongo`
   - Check MongoDB URI format
   - Ensure MongoDB is accessible at specified host

3. **JWT Token Errors**
   - Tokens may expire; user needs to re-login
   - Check JWT_SECRET matches between encoding and decoding

4. **Rate Limiting**
   - If getting 429 errors, wait 15 minutes or use different IP
   - Adjust `max` value in express-rate-limit config if needed

---

## License

MIT License - See LICENSE file for details

---

## Author

Built by Qikberry Team  
Fast. Simple. Trustworthy.

---

**Last Updated**: January 15, 2024  
**API Version**: 1.0.0
#   b o o k i n g s y s t e m  
 