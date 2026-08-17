const Booking = require('../models/Booking');
const Event = require('../models/Event');
const User = require('../models/User');
const SystemLog = require('../models/SystemLog');
const mongoose = require('mongoose');

// Book a ticket - Handle concurrency challenge
exports.bookTicket = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { eventId, quantity } = req.body;
    const userId = req.user.id;

    // Validate quantity
    if (quantity < 1) {
      await session.abortTransaction();
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Quantity must be at least 1',
        statusCode: 400
      });
    }

    // Check event exists in MongoDB with session
    let event = await Event.findById(eventId).session(session);
    if (!event) {
      await session.abortTransaction();
      return res.status(404).json({
        error: 'Not Found',
        message: 'Event not found',
        statusCode: 404
      });
    }

    // Check availability
    if (event.availableTickets < quantity) {
      await session.abortTransaction();
      return res.status(400).json({
        error: 'Bad Request',
        message: `Only ${event.availableTickets} tickets available`,
        statusCode: 400
      });
    }

    // CONCURRENCY HANDLING: Atomic update to prevent race condition
    // Use MongoDB's findByIdAndUpdate with session to ensure atomicity
    event = await Event.findByIdAndUpdate(
      eventId,
      { $inc: { availableTickets: -quantity } },
      { new: true, session }
    );

    // Verify the update was successful (availableTickets should still be >= 0)
    if (event.availableTickets < 0) {
      await session.abortTransaction();
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Not enough tickets available. Someone booked before you.',
        statusCode: 400
      });
    }

    // Create booking record in MySQL
    const booking = await Booking.create({
      userId,
      eventId: eventId.toString(),
      quantity,
      totalPrice: 0, // Can be calculated based on event pricing if needed
      status: 'confirmed'
    });

    // Log the action
    await SystemLog.create({
      action: 'BOOKING_CREATE',
      userId: userId,
      details: {
        bookingId: booking.id,
        eventId: eventId,
        quantity: quantity
      },
      ipAddress: req.ip,
      userAgent: req.get('user-agent')
    }, { session });

    // Commit transaction
    await session.commitTransaction();

    res.status(201).json({
      message: 'Ticket booked successfully',
      booking: {
        id: booking.id,
        eventId: booking.eventId,
        userId: booking.userId,
        quantity: booking.quantity,
        status: booking.status,
        totalPrice: booking.totalPrice,
        bookingDate: booking.bookingDate
      }
    });
  } catch (error) {
    await session.abortTransaction();
    next(error);
  } finally {
    await session.endSession();
  }
};

// Get user's bookings with event details
exports.getMyBookings = async (req, res, next) => {
  try {
    const userId = req.user.id;

    // Get bookings from MySQL
    const bookings = await Booking.findAll({
      where: { userId },
      attributes: { exclude: ['createdAt', 'updatedAt'] }
    });

    // Enrich with event details from MongoDB
    const enrichedBookings = await Promise.all(
      bookings.map(async (booking) => {
        const event = await Event.findById(booking.eventId);
        return {
          id: booking.id,
          eventId: booking.eventId,
          quantity: booking.quantity,
          status: booking.status,
          totalPrice: booking.totalPrice,
          bookingDate: booking.bookingDate,
          event: event ? {
            title: event.title,
            date: event.date,
            location: event.location
          } : null
        };
      })
    );

    res.status(200).json({
      message: 'Bookings retrieved successfully',
      bookings: enrichedBookings
    });
  } catch (error) {
    next(error);
  }
};

// Cancel booking
exports.cancelBooking = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { bookingId } = req.params;
    const userId = req.user.id;

    // Find booking
    const booking = await Booking.findOne({
      where: { id: bookingId, userId }
    });

    if (!booking) {
      await session.abortTransaction();
      return res.status(404).json({
        error: 'Not Found',
        message: 'Booking not found',
        statusCode: 404
      });
    }

    if (booking.status === 'cancelled') {
      await session.abortTransaction();
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Booking already cancelled',
        statusCode: 400
      });
    }

    // Update booking status
    booking.status = 'cancelled';
    await booking.save();

    // Restore tickets in MongoDB
    await Event.findByIdAndUpdate(
      booking.eventId,
      { $inc: { availableTickets: booking.quantity } },
      { session }
    );

    // Log the action
    await SystemLog.create({
      action: 'BOOKING_CANCEL',
      userId: userId,
      details: {
        bookingId: booking.id,
        eventId: booking.eventId,
        quantity: booking.quantity
      },
      ipAddress: req.ip,
      userAgent: req.get('user-agent')
    }, { session });

    await session.commitTransaction();

    res.status(200).json({
      message: 'Booking cancelled successfully',
      booking: {
        id: booking.id,
        status: booking.status
      }
    });
  } catch (error) {
    await session.abortTransaction();
    next(error);
  } finally {
    await session.endSession();
  }
};

// Get booking by ID
exports.getBookingById = async (req, res, next) => {
  try {
    const { bookingId } = req.params;
    const userId = req.user.id;

    const booking = await Booking.findOne({
      where: { id: bookingId, userId }
    });

    if (!booking) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Booking not found',
        statusCode: 404
      });
    }

    // Get event details
    const event = await Event.findById(booking.eventId);

    res.status(200).json({
      booking: {
        id: booking.id,
        eventId: booking.eventId,
        quantity: booking.quantity,
        status: booking.status,
        totalPrice: booking.totalPrice,
        bookingDate: booking.bookingDate,
        event: event ? {
          title: event.title,
          date: event.date,
          location: event.location
        } : null
      }
    });
  } catch (error) {
    next(error);
  }
};
