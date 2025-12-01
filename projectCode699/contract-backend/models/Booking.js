const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  clientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  contractorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Contractor',
    required: true
  },
  serviceDetails: {
    category: {
      type: String,
      required: true
    },
    description: String,
    price: {
      type: Number,
      required: true
    },
    priceType: {
      type: String,
      enum: ['hourly', 'fixed', 'daily'],
      required: true
    }
  },
  scheduledDate: {
    type: Date,
    required: true
  },
  scheduledTime: {
    type: String,
    required: true
  },
  estimatedDuration: {
    type: Number,
    default: 0
  },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'in-progress', 'in_progress', 'scheduled', 'completed', 'cancelled'],
    default: 'pending'
  },
  clientAddress: {
    street: String,
    city: String,
    state: String,
    zipCode: String
  },
  notes: String,
  totalAmount: {
    type: Number,
    required: true
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'failed', 'refunded'],
    default: 'pending'
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Booking', bookingSchema);
