const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookingController');
const { verifyToken } = require('../middleware/authMiddleware');
const { validateBookTicket } = require('../middleware/validationMiddleware');

// Protected routes (Authentication required)
router.post('/', verifyToken, validateBookTicket, bookingController.bookTicket);
router.get('/', verifyToken, bookingController.getMyBookings);
router.get('/:bookingId', verifyToken, bookingController.getBookingById);
router.delete('/:bookingId', verifyToken, bookingController.cancelBooking);

module.exports = router;
