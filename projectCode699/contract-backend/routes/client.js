// routes/client.js
const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const { authenticateToken: auth } = require('../middleware/auth');

const Client = require('../models/Client');
const Booking = require('../models/Booking');
const Contractor = require('../models/Contractor');
const SavedContractor = require('../models/SavedContractor'); // Optional depending on implementation
const User = require('../models/User');

const ensureClientProfile = async (userId) => {
  let client = await Client.findOne({ userId });
  if (!client) {
    client = new Client({ userId });
    await client.save();
  }
  return client;
};

// GET /api/client/stats
router.get('/stats', auth, async (req, res) => {
  try {
    const userId = req.user._id;
    await ensureClientProfile(userId);

    const bookingStats = await Booking.aggregate([
      { $match: { clientId: new mongoose.Types.ObjectId(userId) } },
      {
        $group: {
          _id: null,
          totalBookings: { $sum: 1 },
          activeBookings: {
            $sum: { $cond: [{ $in: ['$status', ['scheduled', 'in_progress']] }, 1, 0] }
          },
          completedBookings: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
          },
          totalSpent: {
            $sum: {
              $cond: [{ $eq: ['$status', 'completed'] }, '$totalAmount', 0]
            }
          },
          avgRating: { $avg: '$clientRating.rating' }
        }
      }
    ]);

    const savedCount = await SavedContractor.countDocuments({ clientId: userId });

    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const newBookingsThisMonth = await Booking.countDocuments({
      clientId: new mongoose.Types.ObjectId(userId),
      createdAt: { $gte: startOfMonth }
    });

    const stats = {
      totalBookings: bookingStats[0]?.totalBookings || 0,
      activeBookings: bookingStats[0]?.activeBookings || 0,
      completedBookings: bookingStats[0]?.completedBookings || 0,
      savedContractors: savedCount,
      totalSpent: bookingStats[0]?.totalSpent || 0,
      averageRating: bookingStats[0]?.avgRating || 0,
      newBookingsThisMonth
    };

    res.json(stats);
  } catch (err) {
    console.error('Error fetching stats:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/client/bookings
router.get('/bookings', auth, async (req, res) => {
  try {
    const userId = req.user._id;
    await ensureClientProfile(userId);

    const bookings = await Booking.find({ clientId: userId })
      .populate('contractorId', 'businessName services rating userId')
      .sort({ scheduledDate: -1 });

    const formatted = bookings.map(booking => ({
      id: booking._id,
      description: booking.description || booking.serviceDetails?.description || 'Service request',
      status: booking.status,
      scheduledDate: booking.scheduledDate,
      price: booking.totalAmount,
      estimatedDuration: booking.estimatedDuration,
      location: booking.clientAddress?.city || booking.clientAddress?.street || 'Location not specified',
      contractor: {
        name: booking.contractorId?.businessName || 'N/A',
        service: booking.contractorId?.services[0]?.category || 'General',
        rating: booking.contractorId?.rating?.average || 0
      }
    }));

    res.json(formatted);
  } catch (err) {
    console.error('Error fetching bookings:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/client/saved-contractors
router.get('/saved-contractors', auth, async (req, res) => {
  try {
    const userId = req.user._id;
    await ensureClientProfile(userId);

    const savedList = await SavedContractor.find({ clientId: userId })
      .populate('contractorId');

    const contractors = savedList.map(item => {
      const c = item.contractorId;
      return {
        id: c._id,
        name: c.businessName,
        avatar: c.avatar,
        rating: c.rating?.average || 0,
        hourlyRate: c.services?.[0]?.price || 0,
        services: c.services.map(s => s.category),
        location: c.location || 'N/A',
        verified: c.isActive
      };
    });

    res.json(contractors);
  } catch (err) {
    console.error('Error fetching saved contractors:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/client/saved-contractors
router.post('/saved-contractors', auth, async (req, res) => {
  try {
    const userId = req.user._id;
    await ensureClientProfile(userId);
    const { contractorId } = req.body;

    const exists = await SavedContractor.findOne({
      clientId: userId,
      contractorId
    });

    if (exists) {
      return res.status(409).json({ message: 'Already saved' });
    }

    await SavedContractor.create({ clientId: userId, contractorId });
    res.status(201).json({ message: 'Saved successfully' });
  } catch (err) {
    console.error('Error saving contractor:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// DELETE /api/client/saved-contractors/:contractorId
router.delete('/saved-contractors/:contractorId', auth, async (req, res) => {
  try {
    const userId = req.user._id;
    const contractorId = req.params.contractorId;
    await ensureClientProfile(userId);

    await SavedContractor.findOneAndDelete({
      clientId: userId,
      contractorId
    });

    res.json({ message: 'Removed from saved' });
  } catch (err) {
    console.error('Error removing saved contractor:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/client/recommendations
router.get('/recommendations', auth, async (req, res) => {
  try {
    const userId = req.user._id;
    await ensureClientProfile(userId);

    const bookings = await Booking.find({ clientId: userId }).populate('contractorId');
    const preferredServices = bookings.flatMap(b => b.contractorId?.services?.map(s => s.category)).filter(Boolean);

    const savedIds = await SavedContractor.find({ clientId: userId }).distinct('contractorId');

    const contractors = await Contractor.find({
      _id: { $nin: savedIds },
      'services.category': { $in: preferredServices.length > 0 ? preferredServices : ['General'] }
    }).limit(5).sort({ 'rating.average': -1 });

    const formatted = contractors.map(c => ({
      id: c._id,
      name: c.businessName,
      avatar: c.avatar,
      rating: c.rating?.average || 0,
      service: c.services[0]?.category || 'General',
      hourlyRate: c.services[0]?.price || 0,
      availability: 'Available now',
      specialties: c.skills?.slice(0, 2) || []
    }));

    res.json(formatted);
  } catch (err) {
    console.error('Error fetching recommendations:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/client/profile
router.get('/profile', auth, async (req, res) => {
  try {
    const userId = req.user._id;
    const client = await ensureClientProfile(userId);

    res.json({
      propertyType: client.propertyType,
      budget: client.budget,
      notifications: client.notifications
    });
  } catch (err) {
    console.error('Error fetching profile:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// PUT /api/client/profile
router.put('/profile', auth, async (req, res) => {
  try {
    const userId = req.user._id;
    const updates = req.body;

    const client = await Client.findOneAndUpdate({ userId }, updates, { new: true, upsert: true });

    res.json({ message: 'Profile updated', profile: client });
  } catch (err) {
    console.error('Error updating profile:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/client/find-contractors
router.get('/find-contractors', auth, async (req, res) => {
  try {
    const {
      service = 'all',
      search = '',
      minRating = 0,
      minExperience = 0,
      maxRate,
      limit = 20
    } = req.query;

    const query = { isActive: true };

    if (service && service !== 'all') {
      query['services.category'] = service;
    }

    if (minRating) {
      query['rating.average'] = { $gte: Number(minRating) };
    }

    if (minExperience) {
      query.experience = { $gte: Number(minExperience) };
    }

    if (search) {
      query.$or = [
        { businessName: { $regex: search, $options: 'i' } },
        { skills: { $regex: search, $options: 'i' } }
      ];
    }

    if (maxRate) {
      query['services.price'] = { $lte: Number(maxRate) };
    }

    const contractors = await Contractor.find(query)
      .sort({ 'rating.average': -1, completedJobs: -1 })
      .limit(parseInt(limit, 10))
      .lean();

    const formatted = contractors.map(contractor => {
      const prices = contractor.services?.map(service => service.price).filter(Boolean) || [];
      const startingRate = prices.length ? Math.min(...prices) : null;

      return {
        id: contractor._id,
        businessName: contractor.businessName,
        services: contractor.services || [],
        rating: contractor.rating?.average || 0,
        reviewCount: contractor.rating?.count || 0,
        experience: contractor.experience || 0,
        skills: contractor.skills || [],
        completedJobs: contractor.completedJobs || 0,
        totalJobs: contractor.totalJobs || 0,
        startingRate,
        availability: contractor.availability || {},
        isActive: contractor.isActive
      };
    });

    res.json({
      results: formatted.length,
      contractors: formatted
    });
  } catch (err) {
    console.error('Error finding contractors:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
