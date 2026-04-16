const express = require('express');
const Booking = require('../models/Booking');
const Car = require('../models/Car');
const { protect } = require('../middleware/auth');

const router = express.Router();

// Helper: transform booking to add car_detail field the frontend expects
function transformBooking(b) {
  const obj = b.toJSON ? b.toJSON() : { ...b };
  // The populated 'car' field becomes 'car_detail'
  if (obj.car && typeof obj.car === 'object' && obj.car.make_model) {
    obj.car_detail = obj.car;
    obj.car_details = obj.car; // Alias
    // Calculate num_days
    const s = new Date(obj.start_date);
    const e = new Date(obj.end_date);
    obj.num_days = Math.max(1, Math.ceil((e - s) / (1000 * 60 * 60 * 24)));
    // Can cancel?
    const hoursUntilPickup = (s.getTime() - Date.now()) / (1000 * 60 * 60);
    obj.can_cancel = hoursUntilPickup > 24;
  }
  return obj;
}

// GET /api/bookings/
router.get('/', protect, async (req, res) => {
  let filter = {};
  if (req.user.role !== 'admin') {
    filter.user = req.user._id;
  }
  if (req.query.status) {
    filter.status = req.query.status;
  }
  const bookings = await Booking.find(filter).populate('car').sort({ _id: -1 });
  res.json(bookings.map(transformBooking));
});

// POST /api/bookings/
router.post('/', protect, async (req, res) => {
  try {
    const { car_id, start_date, end_date } = req.body;
    const car = await Car.findById(car_id);
    if (!car) return res.status(404).json({ detail: 'Car not found.' });

    const s = new Date(start_date);
    const e = new Date(end_date);
    const days = Math.ceil((e - s) / (1000 * 60 * 60 * 24));
    if (days <= 0) return res.status(400).json({ detail: 'End date must be after start date.' });
    const total = days * car.price_per_day;

    // Check for overlapping confirmed bookings
    const overlap = await Booking.findOne({
      car: car._id,
      status: 'confirmed',
      start_date: { $lt: e },
      end_date: { $gt: s },
    });
    if (overlap) {
      return res.status(409).json({ detail: 'This car is already booked for the selected dates.' });
    }

    const b = await Booking.create({
      user: req.user._id,
      car: car._id,
      start_date: s,
      end_date: e,
      total_price: total
    });
    
    const populated = await Booking.findById(b._id).populate('car');
    res.status(201).json(transformBooking(populated));
  } catch (err) {
    res.status(400).json({ detail: err.message });
  }
});

// GET /api/bookings/:booking_id/
router.get('/:booking_id/', protect, async (req, res) => {
  const booking = await Booking.findOne({ booking_id: req.params.booking_id }).populate('car');
  if (!booking) return res.status(404).json({ detail: 'Not found.' });
  if (booking.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    return res.status(403).json({ detail: 'Not authorized.' });
  }
  res.json(transformBooking(booking));
});

// POST /api/bookings/:booking_id/cancel/
router.post('/:booking_id/cancel/', protect, async (req, res) => {
  const booking = await Booking.findOne({ booking_id: req.params.booking_id }).populate('car');
  if (!booking) return res.status(404).json({ detail: 'Not found.' });
  
  if (booking.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    return res.status(403).json({ detail: 'Not authorized.' });
  }

  if (booking.status === 'cancelled') {
    return res.status(400).json({ detail: 'Booking is already cancelled.' });
  }
  
  booking.status = 'cancelled';
  await booking.save();
  res.json({ detail: 'Booking cancelled successfully.', refund_amount: booking.total_price, booking: transformBooking(booking) });
});

module.exports = router;
