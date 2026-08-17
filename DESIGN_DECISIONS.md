# Design Decisions: Event & Ticket System API

## Executive Summary

This document outlines the architectural and implementation decisions made for the Event & Ticket System API, explaining the "why" behind the technical choices.

---

## 1. Dual-Database Architecture (MySQL + MongoDB)

### Decision
Use **MySQL for transactional data** (users, bookings) and **MongoDB for flexible data** (events, logs).

### Why This Decision?

#### MySQL for Users and Bookings
- **ACID Compliance**: Critical for financial transactions (bookings). MySQL ensures Atomicity, Consistency, Isolation, and Durability.
- **Referential Integrity**: Foreign keys ensure data consistency between users and bookings.
- **Transaction Support**: Multi-statement transactions prevent partial updates.
- **Data Structure**: Fixed schema perfectly fits user accounts and booking records.
- **Reliability**: Proven track record in production systems for critical data.

**Example**:
```sql
BEGIN TRANSACTION;
  INSERT INTO bookings (...) VALUES (...);
  UPDATE events SET availableTickets = availableTickets - 1;
COMMIT;
-- Either both succeed or both fail
```

#### MongoDB for Events and Logs
- **Schema Flexibility**: Events can have variable metadata (speakers, tags, URLs, custom fields) without schema migrations.
- **Document-Based**: Nested structures naturally represent complex event information.
- **Scalability**: MongoDB handles high-volume logging better than relational databases.
- **Development Speed**: No need for database migrations when adding new event metadata fields.
- **Horizontal Scaling**: Built-in sharding capability for future growth.

**Example**:
```javascript
{
  title: "Tech Conference",
  metadata: {
    guestSpeakers: ["John", "Jane"],
    tags: ["tech", "networking"],
    seatingChart: "url",
    customField: "value"  // Can add without changing schema
  }
}
```

### Trade-offs
- **Complexity**: Requires managing two database connections (mitigated by using ORM/ODM)
- **Transactions Across Databases**: Booking creation spans both databases (solved with session management)
- **Operational Overhead**: Two database systems to maintain (justified by benefits)

---

## 2. Concurrency Control - Atomic Operations

### Decision
Use MongoDB **atomic operations** (`findByIdAndUpdate` with `$inc`) to prevent the "last ticket" race condition.

### The Problem (Race Condition)

Without atomic operations:
```
Time 1: User A reads event.availableTickets = 1
Time 2: User B reads event.availableTickets = 1
Time 3: User A creates booking, decrements to 0
Time 4: User B creates booking, decrements to -1  ❌ OVERSOLD!
```

### The Solution (Atomic Update)

```javascript
// Single atomic operation - either fully applied or not applied
const event = await Event.findByIdAndUpdate(
  eventId,
  { $inc: { availableTickets: -quantity } },  // Atomic!
  { new: true, session }
);

// Verify result
if (event.availableTickets < 0) {
  // Rollback - tickets weren't actually decremented
  await session.abortTransaction();
}
```

**How it works**: MongoDB's `$inc` operator applies the increment atomically at the database level. Two concurrent operations will both see the original value, but each increment applies sequentially, resulting in correct final value.

### Why Not Pessimistic Locking?
We didn't use row locks because:
- MongoDB doesn't support pessimistic locking
- Would reduce throughput by forcing sequential booking processing
- Atomic operations sufficient for our use case

### Why Not Optimistic Locking?
We didn't use version numbers because:
- Adds complexity without additional benefit
- Atomic `$inc` already handles our use case
- Fewer database operations = better performance

---

## 3. JWT-Based Stateless Authentication

### Decision
Use **JWT tokens** for authentication instead of session-based authentication.

### Why JWT?

#### Stateless
- No need to store user sessions on the server
- Server doesn't maintain session state in memory/database
- Reduces server memory footprint and database queries

#### Scalable
```
Traditional Sessions:
User → Load Balancer → Server 1 (creates session)
User → Load Balancer → Server 2 (session not found!) ❌

JWT:
User → Load Balancer → Server 1 (validates token)
User → Load Balancer → Server 2 (validates same token) ✓
```

#### Mobile-Friendly
- HTTP headers easy for mobile/desktop clients
- No cookie management complexity
- Works with CORS

#### Standard Industry Practice
- Widely adopted (OAuth 2.0, OpenID Connect)
- Good library support
- Well-understood security considerations

### Security Measures
```javascript
// 1. Token expiration
jwt.sign(payload, secret, { expiresIn: '7d' });

// 2. Secure secret (long random string)
JWT_SECRET=your_very_long_random_secret_key

// 3. Transmission over HTTPS only (in production)

// 4. No sensitive data in payload
// Only: id, email, role (public info)
```

---

## 4. Role-Based Access Control (RBAC)

### Decision
Implement simple **two-tier access control** (user, admin) with role checks.

### Why This Model?

#### Simplicity
```javascript
// Easy to understand and implement
if (req.user.role !== 'admin') {
  return res.status(403).json({ error: 'Forbidden' });
}
```

#### Flexibility
Easy to extend to more roles later:
```javascript
// Future: Add more roles
enum Role = ['user', 'organizer', 'moderator', 'admin']
```

#### Separation of Concerns
- Regular users can only book tickets
- Only admins can create/modify events
- Clear boundaries in code

### Current Roles
| Role | Permissions |
|------|-------------|
| user | Register, login, book tickets, view own bookings |
| admin | All user permissions + create/edit/delete events |

---

## 5. Global Error Handling Middleware

### Decision
Implement a **centralized error handler** instead of handling errors in individual routes.

### Benefits

#### Consistency
All errors return the same format:
```json
{
  "error": "ErrorType",
  "message": "Human-readable message",
  "statusCode": 400,
  "details": []
}
```

#### Security
- Production: Hide stack traces and sensitive details
- Development: Include full error info for debugging

#### Maintainability
```javascript
// Single place to update error handling logic
const errorHandler = (err, req, res, next) => {
  // All error types handled here
};
```

#### Prevents Crashes
```javascript
// Without global handler: unhandled error crashes server
// With handler: error is logged, client gets response
try {
  // ...
} catch (error) {
  next(error);  // Caught by global handler
}
```

---

## 6. Input Validation with express-validator

### Decision
Validate **all input** at middleware level before controller processing.

### Why Middleware Validation?

#### Fail Fast
```javascript
// Invalid input caught immediately
POST /api/events
// Validation middleware rejects before controller runs
```

#### Security
Prevents:
- SQL injection
- NoSQL injection
- XSS attacks through unsanitized input

#### Consistency
```javascript
// Single validation definition for each endpoint
router.post(
  '/',
  validateCreateEvent,  // All validation here
  eventController.createEvent
);
```

#### Separation of Concerns
- Middleware: Validation logic
- Controller: Business logic
- Database: Data persistence

---

## 7. Database Indexing Strategy

### MySQL Indexes
```sql
INDEX idx_email (email);        -- Fast login lookups
INDEX idx_userId (userId);      -- Fast booking retrieval
INDEX idx_eventId (eventId);    -- Fast event-based queries
INDEX idx_status (status);      -- Fast status filtering
```

### MongoDB Indexes
```javascript
eventSchema.index({ createdAt: -1 });   -- Pagination
logSchema.index({ timestamp: -1 });     -- Recent logs
logSchema.index({ action: 1 });         -- Action filtering
```

**Impact**: Reduce query time from O(n) to O(log n), dramatically improving performance.

---

## 8. Rate Limiting Implementation

### Decision
Implement **global rate limiting** at 100 requests per 15 minutes per IP.

### Why Rate Limiting?

#### DoS Protection
Prevents a single client from overwhelming the server with requests.

#### Brute Force Protection
Limits login attempts, protecting against password guessing attacks.

#### API Abuse Prevention
Prevents scraping, excessive testing, or malicious usage.

### Configuration
```javascript
rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 minutes
  max: 100,                   // 100 requests per window
  message: 'Too many requests'
});
```

---

## 9. Security Headers with Helmet.js

### Decision
Use **Helmet.js** to automatically set security HTTP headers.

### Headers Set
| Header | Purpose | Protection |
|--------|---------|-----------|
| X-Frame-Options | Deny framing in iframes | Clickjacking |
| X-Content-Type-Options | nosniff | MIME type sniffing |
| Content-Security-Policy | Restrict script sources | XSS attacks |
| Strict-Transport-Security | Force HTTPS | Man-in-the-middle |

### Why Not Manual Headers?
- Helmet follows best practices
- Single line of code
- Automatically updated with new security standards
- Fewer mistakes

---

## 10. Environment-Based Configuration

### Decision
Use **.env files** with environment-specific configurations.

### Why .env Files?

#### Security
Secrets not in source code:
```
❌ WRONG: password: 'root_password'  // In code!
✓ RIGHT: password: process.env.MYSQL_PASSWORD  // In .env
```

#### Flexibility
Different configs for dev/staging/production:
```
Development:   CORS_ORIGIN=http://localhost:3000
Production:    CORS_ORIGIN=https://yourdomain.com
```

#### CI/CD Integration
Environment variables easily set in deployment pipelines.

---

## 11. MongoDB Sessions for Distributed Transactions

### Decision
Use **MongoDB sessions** to ensure consistency across the dual-database system.

### Why Sessions?

```javascript
// Without session: Race condition possible
const event = await Event.findByIdAndUpdate(...);
const booking = await Booking.create(...);  // What if this fails?

// With session: Atomic operation
const session = await mongoose.startSession();
session.startTransaction();
try {
  const event = await Event.findByIdAndUpdate(..., { session });
  const booking = await Booking.create(..., { session });
  await session.commitTransaction();  // Both succeed or both fail
} catch (error) {
  await session.abortTransaction();  // Rollback everything
}
```

---

## 12. Pagination for Event Listing

### Decision
Implement **offset-based pagination** with page and limit parameters.

### Why Pagination?

#### Performance
```javascript
// Don't fetch all events at once
❌ GET /api/events  // Returns 100,000 events!
✓ GET /api/events?page=1&limit=10  // Returns 10 events
```

#### UX
- Frontend can display page numbers
- Users can navigate between pages
- Natural fit for UI pagination controls

#### Scalability
Database can handle large datasets by retrieving small chunks.

### Offset Calculation
```javascript
const page = 1;
const limit = 10;
const skip = (page - 1) * limit;  // skip = 0
// Returns events 0-9

const page = 2;
const skip = (2 - 1) * 10;  // skip = 10
// Returns events 10-19
```

---

## Trade-offs & Future Improvements

### Current Trade-offs
1. **Dual Database**: Adds operational complexity but provides optimal performance
2. **JWT Expiration**: Requires re-login after 7 days (could add refresh tokens)
3. **Simple RBAC**: May need more granular permissions in future

### Future Improvements
1. **Refresh Tokens**: Allow long-lived sessions with short-lived tokens
2. **Event Pricing**: Add price per ticket and calculate booking totals
3. **Email Notifications**: Send confirmation emails for bookings
4. **Payment Integration**: Stripe/PayPal integration for ticket payments
5. **Analytics**: Track booking trends, popular events
6. **Advanced RBAC**: Fine-grained permission system
7. **Caching**: Redis for frequently accessed events
8. **Queue System**: Bull/RabbitMQ for async tasks

---

## Conclusion

This architecture prioritizes:
1. **Security**: Multiple layers of protection
2. **Performance**: Optimized database access patterns
3. **Scalability**: Distributed, stateless design
4. **Maintainability**: Clear separation of concerns
5. **Flexibility**: Easy to extend and modify

Each decision was made with production readiness and real-world requirements in mind.

---

**Document Version**: 1.0  
**Date**: January 15, 2024  
**Author**: Qikberry Backend Team
