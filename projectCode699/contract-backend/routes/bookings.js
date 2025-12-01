const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const Booking = require('../models/Booking');
const Contractor = require('../models/Contractor');
const Message = require('../models/Message');

// Helper to extract user id
const getUserId = (req) => req.user?._id || req.user?.id;

// POST /api/bookings - Create a new booking (client -> contractor)
router.post('/', authenticateToken, async (req, res) => {
  try {
    const {
      contractorId,
      serviceDetails,
      scheduledDate,
      scheduledTime,
      estimatedDuration,
      clientAddress,
      notes,
      totalAmount
    } = req.body;

    if (!contractorId || !serviceDetails?.category || !serviceDetails?.price || !scheduledDate || !scheduledTime || !totalAmount) {
      return res.status(400).json({ message: 'Missing required booking details' });
    }

    const contractor = await Contractor.findById(contractorId);
    if (!contractor) {
      return res.status(404).json({ message: 'Contractor not found' });
    }

    const booking = new Booking({
      clientId: getUserId(req),
      contractorId: contractor._id,
      serviceDetails: {
        category: serviceDetails.category,
        description: serviceDetails.description || '',
        price: Number(serviceDetails.price),
        priceType: serviceDetails.priceType || 'fixed'
      },
      scheduledDate,
      scheduledTime,
      estimatedDuration,
      clientAddress,
      notes,
      totalAmount: Number(totalAmount),
      status: 'pending',
      paymentStatus: 'pending'
    });

    await booking.save();

    const populatedBooking = await Booking.findById(booking._id)
      .populate('clientId', 'name email phone address')
      .populate('contractorId', 'businessName services rating');

    res.status(201).json({
      message: 'Booking created successfully',
      booking: populatedBooking
    });
  } catch (error) {
    console.error('Booking creation error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/bookings/client - Get bookings for logged-in client
router.get('/client', authenticateToken, async (req, res) => {
  try {
    const bookings = await Booking.find({ clientId: getUserId(req) })
      .populate('contractorId', 'businessName services rating phone')
      .sort({ createdAt: -1 });

    res.json(bookings);
  } catch (error) {
    console.error('Client bookings fetch error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// PUT /api/bookings/:id/status - Update booking status (contractor)
router.put('/:id/status', authenticateToken, async (req, res) => {
  try {
    const { status } = req.body;
    const bookingId = req.params.id;

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    const contractor = await Contractor.findOne({ userId: getUserId(req) });
    if (!contractor || booking.contractorId.toString() !== contractor._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to update this booking' });
    }

    booking.status = status;
    booking.updatedAt = new Date();
    await booking.save();

    res.json({ message: 'Booking status updated successfully', booking });
  } catch (error) {
    console.error('Booking status update error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// PUT /api/bookings/:id/payment-status - Update payment status (contractor)
router.put('/:id/payment-status', authenticateToken, async (req, res) => {
  try {
    const { paymentStatus } = req.body;
    const bookingId = req.params.id;

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    const contractor = await Contractor.findOne({ userId: getUserId(req) });
    if (!contractor || booking.contractorId.toString() !== contractor._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to update this booking' });
    }

    booking.paymentStatus = paymentStatus;
    booking.updatedAt = new Date();
    await booking.save();

    res.json({ message: 'Payment status updated successfully', booking });
  } catch (error) {
    console.error('Payment status update error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// DELETE /api/bookings/:id - Cancel booking (client)
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    if (booking.clientId.toString() !== getUserId(req).toString()) {
      return res.status(403).json({ message: 'Not authorized to cancel this booking' });
    }

    booking.status = 'cancelled';
    booking.updatedAt = new Date();
    await booking.save();

    res.json({ message: 'Booking cancelled successfully', booking });
  } catch (error) {
    console.error('Booking cancellation error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/bookings/:id - Get booking details
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('clientId', 'name email phone address')
      .populate('contractorId', 'businessName services rating phone');

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    const contractor = await Contractor.findOne({ userId: getUserId(req) });
    const isContractor = contractor && booking.contractorId?._id?.toString() === contractor._id.toString();
    const isClient = booking.clientId?._id?.toString() === getUserId(req).toString();

    if (!isContractor && !isClient) {
      return res.status(403).json({ message: 'Not authorized to view this booking' });
    }

    res.json(booking);
  } catch (error) {
    console.error('Booking fetch error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/bookings/:bookingId/message - Send message related to booking
router.post('/:bookingId/message', authenticateToken, async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { message } = req.body;
    const clientId = getUserId(req);

    const booking = await Booking.findOne({
      _id: bookingId,
      clientId
    });

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    const newMessage = new Message({
      bookingId,
      sender: clientId,
      text: message,
      sentAt: new Date()
    });

    await newMessage.save();

    res.status(201).json({ message: 'Message sent successfully' });
  } catch (error) {
    console.error('Error sending message:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/bookings/:bookingId/call - Log call attempt
router.post('/:bookingId/call', authenticateToken, async (req, res) => {
  try {
    const { bookingId } = req.params;
    const clientId = getUserId(req);

    const booking = await Booking.findOne({
      _id: bookingId,
      clientId
    }).populate('contractorId', 'phone');

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    await Booking.findByIdAndUpdate(bookingId, {
      $push: {
        callLog: {
          timestamp: new Date(),
          initiator: 'client'
        }
      }
    });

    res.json({
      message: 'Call logged successfully',
      contractorPhone: booking.contractorId?.phone
    });
  } catch (error) {
    console.error('Error logging call:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
