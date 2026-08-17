


# Quick Start Guide - Event & Ticket System API

Get the Event & Ticket System API running in 5 minutes!

## Prerequisites

- Node.js 16+ ([Download](https://nodejs.org/))
- MySQL 5.7+ ([Download](https://www.mysql.com/downloads/))
- MongoDB 4.4+ ([Download](https://www.mongodb.com/try/download/community))
- Postman (Optional, for API testing) ([Download](https://www.postman.com/downloads/))

## Step 1: Install Dependencies (2 min)

```bash
# Navigate to project directory
cd event-ticket-system

# Install npm packages
npm install
```

## Step 2: Configure Databases (1 min)

### MySQL Setup

```bash
# Create the database
mysql -u root -p -e "CREATE DATABASE event_ticket_system;"

# Run the setup script to create tables
mysql -u root -p event_ticket_system < database/mysql_setup.sql
```

### MongoDB Setup

Ensure MongoDB is running:

```bash
# Linux/Mac
brew services start mongodb-community

# Windows - MongoDB should run as service automatically
# Or start manually: mongod
```

## Step 3: Configure Environment Variables (1 min)

```bash
# Copy example environment file
cp .env.example .env

# Edit .env with your database credentials
# Minimum changes needed:
# - MYSQL_PASSWORD (your MySQL root password)
# - MONGODB_URI (if MongoDB is not on localhost:27017)
```

Example `.env` for local development:

```env
MYSQL_HOST=localhost
MYSQL_USER=root
MYSQL_PASSWORD=your_mysql_password_here
MYSQL_DATABASE=event_ticket_system

MONGODB_URI=mongodb://localhost:27017/event_ticket_system

JWT_SECRET=dev-secret-key-change-in-production
PORT=5000
NODE_ENV=development
CORS_ORIGIN=http://localhost:3000
```

## Step 4: Start the Server (1 min)

### Development Mode (with auto-reload)

```bash
npm run dev
```

### Production Mode

```bash
npm start
```

You should see:

```
✓ MySQL connection established
✓ MongoDB connection established
✓ Server running on port 5000
✓ Environment: development
```

## Step 5: Test the API (Optional, 2 min)

### Health Check

```bash
curl http://localhost:5000/api/health
```

Expected response:

```json
{
  "status": "OK",
  "message": "Event & Ticket System API is running",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

### Register a User

```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "password": "SecurePass123"
  }'
```

### Using Postman Collection

1. Open Postman
2. Click "Import" → Select `postman-collection.json`
3. Set environment variables:
   - `baseUrl` = `http://localhost:5000`
4. Start testing with pre-built requests!

---

## Common Tasks

### Seed Sample Data

```bash
# Make sure server is running (npm run dev) in another terminal
bash scripts/seed-sample-data.sh
```

This creates:
- Admin user (admin@example.com / AdminPass123)
- Regular user (john@example.com / UserPass123)
- 3 sample events
- Sample bookings

### View Server Logs

```bash
# Server logs appear in the same terminal where you ran `npm run dev`
# Look for:
# [timestamp] GET /api/events - 200 - Xms
```

### Reset Database

```bash
# Drop and recreate MySQL database
mysql -u root -p -e "DROP DATABASE event_ticket_system; CREATE DATABASE event_ticket_system;"
mysql -u root -p event_ticket_system < database/mysql_setup.sql

# Clear MongoDB (optional)
# Connect to MongoDB: mongo
# Run: db.dropDatabase()
```

---

## Project Structure

```
event-ticket-system/
├── src/
│   ├── index.js                 # Main app entry point
│   ├── config/                  # Database configurations
│   ├── middleware/              # Auth, validation, error handling
│   ├── models/                  # Sequelize & Mongoose models
│   ├── controllers/             # Business logic
│   └── routes/                  # API endpoints
├── database/
│   └── mysql_setup.sql          # MySQL table creation
├── scripts/
│   └── seed-sample-data.sh      # Sample data generator
├── postman-collection.json      # API testing collection
├── README.md                    # Full documentation
├── DESIGN_DECISIONS.md          # Architecture explanation
├── package.json                 # Dependencies
├── .env.example                 # Environment template
└── .env                         # Your configuration (git-ignored)
```

---

## API Quick Reference

### Authentication
- `POST /api/auth/register` - Create new user
- `POST /api/auth/login` - Get JWT token
- `GET /api/auth/me` - Get current user (requires token)

### Events
- `GET /api/events` - List all events (with pagination)
- `GET /api/events/:eventId` - Get event details
- `POST /api/events` - Create event (admin only)
- `PUT /api/events/:eventId` - Update event (admin only)
- `DELETE /api/events/:eventId` - Delete event (admin only)

### Bookings
- `POST /api/bookings` - Book tickets
- `GET /api/bookings` - Get my bookings
- `GET /api/bookings/:bookingId` - Get booking details
- `DELETE /api/bookings/:bookingId` - Cancel booking

---

## Testing Workflow

### 1. Register & Login

```bash
# Register
TOKEN=$(curl -s -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test","email":"test@example.com","password":"TestPass123"}' \
  | grep -o '"token":"[^"]*"' | cut -d'"' -f4)

# Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"TestPass123"}'
```

### 2. Create Event (as admin)

First, you need to create an admin user in MySQL:

```sql
-- In MySQL
INSERT INTO users (id, name, email, password, role) VALUES 
('admin-uuid', 'Admin', 'admin@example.com', '$2a$10$...hashed...', 'admin');
```

Then login and create event:

```bash
curl -X POST http://localhost:5000/api/events \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title":"My Event",
    "description":"Event description here",
    "date":"2024-12-15T09:00:00Z",
    "location":"Venue",
    "totalTickets":50
  }'
```

### 3. Book Ticket

```bash
curl -X POST http://localhost:5000/api/bookings \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"eventId":"ObjectId-from-step-2","quantity":2}'
```

### 4. View My Bookings

```bash
curl http://localhost:5000/api/bookings \
  -H "Authorization: Bearer $TOKEN"
```

---

## Troubleshooting

### Issue: "ECONNREFUSED" on MySQL connection

**Problem**: MySQL server is not running

**Solution**:
```bash
# Mac
brew services start mysql@5.7

# Windows
net start MySQL80

# Linux
sudo systemctl start mysql
```

### Issue: "connect ECONNREFUSED 127.0.0.1:27017" on MongoDB

**Problem**: MongoDB server is not running

**Solution**:
```bash
# Mac
brew services start mongodb-community

# Windows (start service manually or use)
mongod

# Linux
sudo systemctl start mongod
```

### Issue: "ER_ACCESS_DENIED_FOR_USER" error

**Problem**: MySQL password incorrect

**Solution**:
- Update `MYSQL_PASSWORD` in `.env` file
- Restart server with `npm run dev`

### Issue: Empty JWT_SECRET error

**Problem**: JWT_SECRET not set in `.env`

**Solution**:
- Edit `.env` file and add: `JWT_SECRET=your-secret-key`
- Restart server

---

## Next Steps

1. ✅ Read [README.md](./README.md) for complete API documentation
2. ✅ Read [DESIGN_DECISIONS.md](./DESIGN_DECISIONS.md) to understand architecture
3. ✅ Explore endpoints using Postman Collection
4. ✅ Review security features in README.md
5. ✅ Deploy to production (see deployment section in README)

---

## Getting Help

- **Full API Documentation**: See [README.md](./README.md)
- **Architecture Details**: See [DESIGN_DECISIONS.md](./DESIGN_DECISIONS.md)
- **Error Codes**: See README.md → Error Handling section
- **Performance Tips**: See README.md → Performance Considerations section

---

**Happy coding! 🎉**

Questions? Check the FAQ section in README.md or review error logs with `NODE_ENV=development npm run dev`
