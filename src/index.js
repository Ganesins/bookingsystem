require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongooseConnection = require('./config/mongooseConnection');
const sequelizeConnection = require('./config/sequelizeConnection');
const errorHandler = require('./middleware/errorHandler');
const requestLogger = require('./middleware/requestLogger');

const authRoutes = require('./routes/authRoutes');
const eventRoutes = require('./routes/eventRoutes');
const bookingRoutes = require('./routes/bookingRoutes');

const app = express();

// ===== SECURITY MIDDLEWARE =====

// Helmet: Set various HTTP headers for security
app.use(helmet());

// CORS: Control which origins can access the API
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Rate limiting: Protect against brute force and DoS attacks
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/', limiter);

// ===== BODY PARSING MIDDLEWARE =====
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// ===== REQUEST LOGGING =====
app.use(requestLogger);

// ===== ROUTES =====
app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/bookings', bookingRoutes);

// ===== HEALTH CHECK =====
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    message: 'Event & Ticket System API is running',
    timestamp: new Date().toISOString()
  });
});

// ===== 404 HANDLER =====
app.use((req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.originalUrl} not found`,
    statusCode: 404
  });
});

// ===== GLOBAL ERROR HANDLER =====
app.use(errorHandler);

// ===== DATABASE CONNECTIONS =====
const initializeApp = async () => {
  try {
    // Connect to MySQL
    await sequelizeConnection.authenticate();
    await sequelizeConnection.sync({ alter: true });
    console.log('✓ MySQL connection established');

    // Connect to MongoDB
    await mongooseConnection.connection.on('connected', () => {
      console.log('✓ MongoDB connection established');
    });
  } catch (error) {
    console.error('✗ Database connection failed:', error);
    process.exit(1);
  }
};

// ===== START SERVER =====
const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, async () => {
  await initializeApp();
  console.log(`\n✓ Server running on port ${PORT}`);
  console.log(`✓ Environment: ${process.env.NODE_ENV}\n`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
    process.exit(0);
  });
});

module.exports = app;
