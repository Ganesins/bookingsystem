// Global error handling middleware
const errorHandler = (err, req, res, next) => {
  console.error('Error:', err);

  // Default error response
  let status = err.status || err.statusCode || 500;
  let message = err.message || 'Internal Server Error';

  // Validation errors
  if (err.name === 'ValidationError') {
    status = 400;
    const messages = Object.values(err.errors).map(e => e.message);
    message = messages.join(', ');
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    status = 401;
    message = 'Invalid or expired token';
  }

  if (err.name === 'TokenExpiredError') {
    status = 401;
    message = 'Token has expired';
  }

  // Sequelize errors
  if (err.name === 'SequelizeValidationError' || err.name === 'SequelizeUniqueConstraintError') {
    status = 400;
    message = err.errors.map(e => e.message).join(', ');
  }

  // Mongoose errors
  if (err.name === 'MongooseError' || err.name === 'MongoError') {
    status = 500;
    message = 'Database error occurred';
  }

  // Don't expose sensitive error details in production
  if (process.env.NODE_ENV === 'production') {
    message = status === 500 ? 'Internal Server Error' : message;
  }

  res.status(status).json({
    error: err.name || 'Error',
    message,
    statusCode: status,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};

module.exports = errorHandler;
