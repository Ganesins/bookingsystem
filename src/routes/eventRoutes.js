const express = require('express');
const router = express.Router();
const eventController = require('../controllers/eventController');
const { verifyToken, verifyAdmin } = require('../middleware/authMiddleware');
const { validateCreateEvent, validateListEvents } = require('../middleware/validationMiddleware');

// Public routes
router.get('/', validateListEvents, eventController.listEvents);
router.get('/:eventId', eventController.getEventById);

// Protected routes (Admin only)
router.post('/', verifyToken, verifyAdmin, validateCreateEvent, eventController.createEvent);
router.put('/:eventId', verifyToken, verifyAdmin, validateCreateEvent, eventController.updateEvent);
router.delete('/:eventId', verifyToken, verifyAdmin, eventController.deleteEvent);

module.exports = router;
