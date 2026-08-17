# Project Structure Overview

## Directory Tree

```
event-ticket-system/
│
├── src/                              # Main application source code
│   ├── index.js                      # Application entry point
│   │
│   ├── config/
│   │   ├── sequelizeConnection.js    # MySQL/Sequelize configuration
│   │   └── mongooseConnection.js     # MongoDB/Mongoose configuration
│   │
│   ├── middleware/
│   │   ├── errorHandler.js           # Global error handling
│   │   ├── requestLogger.js          # Request logging
│   │   ├── authMiddleware.js         # JWT verification, admin check
│   │   └── validationMiddleware.js   # Input validation using express-validator
│   │
│   ├── models/
│   │   ├── User.js                   # Sequelize: User model (MySQL)
│   │   ├── Booking.js                # Sequelize: Booking model (MySQL)
│   │   ├── Event.js                  # Mongoose: Event model (MongoDB)
│   │   └── SystemLog.js              # Mongoose: System log model (MongoDB)
│   │
│   ├── controllers/
│   │   ├── authController.js         # Auth logic (register, login, get user)
│   │   ├── eventController.js        # Event logic (CRUD operations)
│   │   └── bookingController.js      # Booking logic (book, cancel, view)
│   │
│   └── routes/
│       ├── authRoutes.js             # /api/auth endpoints
│       ├── eventRoutes.js            # /api/events endpoints
│       └── bookingRoutes.js          # /api/bookings endpoints
│
├── database/
│   └── mysql_setup.sql               # MySQL table creation script
│
├── scripts/
│   ├── seed-sample-data.sh           # Create sample data for testing
│   └── test-concurrency.sh           # Test race condition handling
│
├── .env.example                      # Environment variables template
├── .gitignore                        # Git ignore rules
├── package.json                      # Dependencies and scripts
│
├── README.md                         # Complete API documentation
├── QUICK_START.md                    # Quick start guide
├── DESIGN_DECISIONS.md               # Architecture and design explanations
├── postman-collection.json           # Postman API testing collection
│
└── setup.sh                          # Automated setup script
```

## File Descriptions

### Core Application

**src/index.js**
- Main Express application entry point
- Sets up middleware (Helmet, CORS, rate limiting)
- Configures database connections
- Registers route handlers
- Implements error handling
- Handles graceful shutdown

### Configuration Files

**src/config/sequelizeConnection.js**
- MySQL database connection pool configuration
- Logging setup for development
- Connection pooling parameters

**src/config/mongooseConnection.js**
- MongoDB connection setup
- Connection event listeners
- Error handling

### Middleware

**src/middleware/errorHandler.js**
- Global error handling for all routes
- Formats error responses consistently
- Environment-specific error details
- Handles Sequelize and Mongoose errors
- JWT errors and validation errors

**src/middleware/requestLogger.js**
- Logs all HTTP requests
- Tracks response times
- Useful for debugging and monitoring

**src/middleware/authMiddleware.js**
- JWT token verification
- User data extraction from token
- Admin role verification
- 401/403 error responses

**src/middleware/validationMiddleware.js**
- Input validation for all endpoints
- Sanitization and normalization
- Type checking and format validation
- Custom error messages for failed validations

### Database Models

**MySQL Models (Sequelize)**

`src/models/User.js`
- UUID primary key
- Email uniqueness constraint
- Password field
- Role enumeration (user, admin)
- Timestamps for audit trail

`src/models/Booking.js`
- UUID primary key
- Foreign key to User
- Event ID reference (MongoDB ObjectId stored as string)
- Quantity validation
- Status tracking
- Automatic timestamps

**MongoDB Models (Mongoose)**

`src/models/Event.js`
- Flexible metadata object
- Ticket availability tracking
- Creation/update timestamps
- Indexes for pagination and sorting

`src/models/SystemLog.js`
- Action enumeration
- User ID tracking
- IP address and user agent logging
- Flexible details object
- Indexes for efficient queries

### Controllers

**src/controllers/authController.js**
- User registration with password hashing
- Login with JWT token generation
- Get current user profile
- System logging for auth events

**src/controllers/eventController.js**
- Create events (admin only)
- List all events with pagination
- Get event details by ID
- Update event information
- Delete events
- System logging for all changes

**src/controllers/bookingController.js**
- Book tickets with concurrency handling
- Get user's booking history with event details
- Get booking details by ID
- Cancel bookings with ticket restoration
- MongoDB sessions for atomic operations

### Routes

**src/routes/authRoutes.js**
- POST /api/auth/register
- POST /api/auth/login
- GET /api/auth/me (protected)

**src/routes/eventRoutes.js**
- GET /api/events (public)
- GET /api/events/:eventId (public)
- POST /api/events (admin only)
- PUT /api/events/:eventId (admin only)
- DELETE /api/events/:eventId (admin only)

**src/routes/bookingRoutes.js**
- POST /api/bookings (protected)
- GET /api/bookings (protected)
- GET /api/bookings/:bookingId (protected)
- DELETE /api/bookings/:bookingId (protected)

### Database Files

**database/mysql_setup.sql**
- `users` table with UUID primary key
- `bookings` table with foreign key relationships
- Indexes for performance optimization
- Constraints for data integrity
- Comments for clarity

### Scripts

**scripts/seed-sample-data.sh**
- Creates test admin user
- Creates test regular user
- Creates 3 sample events
- Makes sample bookings
- Useful for testing and demonstrations

**scripts/test-concurrency.sh**
- Demonstrates race condition handling
- Creates event with limited tickets
- Simulates concurrent booking attempts
- Verifies atomic operations work correctly

### Documentation

**README.md** (Comprehensive - ~500 lines)
- Project overview
- Architecture explanation
- Complete API endpoint documentation
- Security features detail
- Database schema
- Error handling
- Performance considerations
- Deployment guide

**QUICK_START.md** (~300 lines)
- 5-minute setup guide
- Step-by-step instructions
- Common tasks
- Troubleshooting section
- Testing workflow

**DESIGN_DECISIONS.md** (~400 lines)
- Detailed rationale for each major decision
- Trade-offs and alternatives considered
- Security implementation details
- Concurrency handling explanation
- Future improvement suggestions

**postman-collection.json**
- Complete API collection for Postman
- Pre-configured requests
- Environment variables
- Test scripts for token extraction

### Configuration Files

**.env.example**
- Template for environment variables
- Documentation for each variable
- Sensible defaults

**.gitignore**
- Node modules
- Environment files
- Build outputs
- Log files
- IDE configuration

**package.json**
- Project metadata
- Dependencies and versions
- Development dependencies
- Scripts for development and production

**setup.sh**
- Automated environment setup
- Dependency installation
- Database initialization
- User prompts for configuration

## Database Schema

### MySQL Tables

```
users
├── id (UUID, PK)
├── name (VARCHAR)
├── email (VARCHAR, UNIQUE)
├── password (VARCHAR, hashed)
├── role (ENUM: user, admin)
└── timestamps

bookings
├── id (UUID, PK)
├── userId (UUID, FK)
├── eventId (VARCHAR)
├── quantity (INT)
├── totalPrice (DECIMAL)
├── status (ENUM: pending, confirmed, cancelled)
└── timestamps
```

### MongoDB Collections

```
events
├── _id (ObjectId)
├── title (String)
├── description (String)
├── date (Date)
├── location (String)
├── totalTickets (Number)
├── availableTickets (Number)
├── metadata (Object)
├── createdBy (String)
└── timestamps

system_logs
├── _id (ObjectId)
├── action (Enum)
├── userId (String)
├── details (Object)
├── ipAddress (String)
├── userAgent (String)
└── timestamp (Date)
```

## API Endpoints Summary

### Authentication (3 endpoints)
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`

### Events (5 endpoints)
- `GET /api/events`
- `GET /api/events/:eventId`
- `POST /api/events`
- `PUT /api/events/:eventId`
- `DELETE /api/events/:eventId`

### Bookings (4 endpoints)
- `POST /api/bookings`
- `GET /api/bookings`
- `GET /api/bookings/:bookingId`
- `DELETE /api/bookings/:bookingId`

### System (1 endpoint)
- `GET /api/health`

**Total: 13 API endpoints**

## Security Features Implementation

| Feature | File | Implementation |
|---------|------|-----------------|
| Input Validation | validationMiddleware.js | express-validator |
| Header Protection | index.js | helmet.js |
| CORS Control | index.js | cors package |
| Rate Limiting | index.js | express-rate-limit |
| Password Hashing | authController.js | bcryptjs (10 rounds) |
| JWT Authentication | authMiddleware.js | jsonwebtoken |
| Error Handling | errorHandler.js | Global middleware |
| SQL Injection Prevention | sequelizeConnection.js | Parameterized queries |
| NoSQL Injection Prevention | Models | Mongoose validation |
| Data Exposure Prevention | Controllers | Exclude password fields |

## Development Workflow

1. **Development**: `npm run dev` (with nodemon auto-reload)
2. **Debugging**: Server logs in console show all requests
3. **Testing**: Use Postman collection or shell scripts
4. **Sample Data**: Run `scripts/seed-sample-data.sh`
5. **Concurrency Testing**: Run `scripts/test-concurrency.sh`

## Production Checklist

- [ ] Change JWT_SECRET to strong random value
- [ ] Use strong MySQL password
- [ ] Enable MongoDB authentication
- [ ] Set NODE_ENV=production
- [ ] Configure correct CORS_ORIGIN
- [ ] Enable HTTPS
- [ ] Set up database backups
- [ ] Configure monitoring and alerts
- [ ] Review error logs
- [ ] Performance test under load

---

**Total Lines of Code**: ~1500 (without documentation)
**Total Documentation**: ~1500 lines
**API Endpoints**: 13
**Database Tables**: 2 (MySQL)
**Database Collections**: 2 (MongoDB)
**Security Measures**: 8
**Test Scripts**: 2
