const { body, param, query, validationResult } = require('express-validator');

// Middleware to handle validation errors
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: 'Validation Error',
      message: 'Input validation failed',
      details: errors.array().map(err => ({
        field: err.param,
        message: err.msg
      })),
      statusCode: 400
    });
  }
  next();
};

// Auth validation
const validateRegister = [
  body('name')
    .trim()
    .notEmpty().withMessage('Name is required')
    .isLength({ min: 2 }).withMessage('Name must be at least 2 characters'),
  body('email')
    .trim()
    .isEmail().withMessage('Valid email is required')
    .normalizeEmail(),
  body('password')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
    .matches(/[A-Z]/).withMessage('Password must contain at least one uppercase letter')
    .matches(/[0-9]/).withMessage('Password must contain at least one number'),
  handleValidationErrors
];

const validateLogin = [
  body('email')
    .trim()
    .isEmail().withMessage('Valid email is required')
    .normalizeEmail(),
  body('password')
    .notEmpty().withMessage('Password is required'),
  handleValidationErrors
];

// Event validation
const validateCreateEvent = [
  body('title')
    .trim()
    .notEmpty().withMessage('Title is required')
    .isLength({ min: 3 }).withMessage('Title must be at least 3 characters'),
  body('description')
    .trim()
    .notEmpty().withMessage('Description is required')
    .isLength({ min: 10 }).withMessage('Description must be at least 10 characters'),
  body('date')
    .notEmpty().withMessage('Date is required')
    .isISO8601().withMessage('Valid date (ISO 8601) is required'),
  body('location')
    .trim()
    .notEmpty().withMessage('Location is required'),
  body('totalTickets')
    .isInt({ min: 1 }).withMessage('Total tickets must be at least 1'),
  body('metadata')
    .optional()
    .isObject().withMessage('Metadata must be an object'),
  handleValidationErrors
];

const validateListEvents = [
  query('page')
    .optional()
    .isInt({ min: 1 }).withMessage('Page must be at least 1'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  handleValidationErrors
];

// Booking validation
const validateBookTicket = [
  body('eventId')
    .trim()
    .notEmpty().withMessage('Event ID is required'),
  body('quantity')
    .isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
  handleValidationErrors
];

module.exports = {
  validateRegister,
  validateLogin,
  validateCreateEvent,
  validateListEvents,
  validateBookTicket,
  handleValidationErrors
};
