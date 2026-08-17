const Event = require('../models/Event');
const SystemLog = require('../models/SystemLog');

// Create a new event (Admin only)
exports.createEvent = async (req, res, next) => {
  try {
    const { title, description, date, location, totalTickets, metadata } = req.body;

    // Create event in MongoDB
    const event = await Event.create({
      title,
      description,
      date: new Date(date),
      location,
      totalTickets,
      availableTickets: totalTickets,
      metadata: metadata || {},
      createdBy: req.user.id
    });

    // Log the action
    await SystemLog.create({
      action: 'EVENT_CREATE',
      userId: req.user.id,
      details: {
        eventId: event._id,
        title: event.title,
        totalTickets: event.totalTickets
      },
      ipAddress: req.ip,
      userAgent: req.get('user-agent')
    });

    res.status(201).json({
      message: 'Event created successfully',
      event: {
        id: event._id,
        title: event.title,
        description: event.description,
        date: event.date,
        location: event.location,
        totalTickets: event.totalTickets,
        availableTickets: event.availableTickets,
        metadata: event.metadata,
        createdAt: event.createdAt
      }
    });
  } catch (error) {
    next(error);
  }
};

// Get all events with pagination
exports.listEvents = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Validate pagination
    if (page < 1 || limit < 1 || limit > 100) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Invalid pagination parameters',
        statusCode: 400
      });
    }

    const events = await Event.find()
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Event.countDocuments();
    const totalPages = Math.ceil(total / limit);

    res.status(200).json({
      message: 'Events retrieved successfully',
      data: events.map(event => ({
        id: event._id,
        title: event.title,
        description: event.description,
        date: event.date,
        location: event.location,
        totalTickets: event.totalTickets,
        availableTickets: event.availableTickets,
        metadata: event.metadata,
        createdAt: event.createdAt
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages
      }
    });
  } catch (error) {
    next(error);
  }
};

// Get event by ID
exports.getEventById = async (req, res, next) => {
  try {
    const { eventId } = req.params;

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Event not found',
        statusCode: 404
      });
    }

    res.status(200).json({
      event: {
        id: event._id,
        title: event.title,
        description: event.description,
        date: event.date,
        location: event.location,
        totalTickets: event.totalTickets,
        availableTickets: event.availableTickets,
        metadata: event.metadata,
        createdAt: event.createdAt
      }
    });
  } catch (error) {
    next(error);
  }
};

// Update event (Admin only)
exports.updateEvent = async (req, res, next) => {
  try {
    const { eventId } = req.params;
    const { title, description, date, location, totalTickets, metadata } = req.body;

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Event not found',
        statusCode: 404
      });
    }

    // Update fields
    if (title) event.title = title;
    if (description) event.description = description;
    if (date) event.date = new Date(date);
    if (location) event.location = location;
    if (totalTickets) {
      const ticketDifference = totalTickets - event.totalTickets;
      event.totalTickets = totalTickets;
      event.availableTickets += ticketDifference;
    }
    if (metadata) event.metadata = metadata;

    await event.save();

    // Log the action
    await SystemLog.create({
      action: 'EVENT_UPDATE',
      userId: req.user.id,
      details: { eventId: event._id, title: event.title },
      ipAddress: req.ip,
      userAgent: req.get('user-agent')
    });

    res.status(200).json({
      message: 'Event updated successfully',
      event: {
        id: event._id,
        title: event.title,
        description: event.description,
        date: event.date,
        location: event.location,
        totalTickets: event.totalTickets,
        availableTickets: event.availableTickets,
        metadata: event.metadata,
        updatedAt: event.updatedAt
      }
    });
  } catch (error) {
    next(error);
  }
};

// Delete event (Admin only)
exports.deleteEvent = async (req, res, next) => {
  try {
    const { eventId } = req.params;

    const event = await Event.findByIdAndDelete(eventId);
    if (!event) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Event not found',
        statusCode: 404
      });
    }

    // Log the action
    await SystemLog.create({
      action: 'EVENT_UPDATE',
      userId: req.user.id,
      details: { eventId: event._id, action: 'deleted' },
      ipAddress: req.ip,
      userAgent: req.get('user-agent')
    });

    res.status(200).json({
      message: 'Event deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};
