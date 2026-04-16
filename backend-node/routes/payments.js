const express = require('express');
const { protect } = require('../middleware/auth');
const Payment = require('../models/Payment');
const Booking = require('../models/Booking');
const router = express.Router();

// POST /api/payments/process/
router.post('/process/', protect, async (req, res) => {
  try {
    const { booking_id, card_number, expiry, cvv, card_holder } = req.body;
    // Find the booking by its booking_id string
    const booking = await Booking.findOne({ booking_id });
    if (!booking) return res.status(404).json({ detail: 'Booking not found.' });

    // Simulate payment processing
    const payment = await Payment.create({
      user: req.user._id,
      booking: booking._id,
      amount: booking.total_price,
      payment_method: 'credit_card',
      transaction_id: 'txn_' + Date.now(),
      status: 'completed',
      payment_date: new Date()
    });

    // Mark booking as confirmed
    booking.status = 'confirmed';
    await booking.save();

    res.json({
      detail: 'Payment processed successfully.',
      payment: payment.toJSON(),
      booking_id: booking.booking_id
    });
  } catch (err) {
    res.status(400).json({ detail: err.message });
  }
});

// GET /api/payments/status/:bookingId/
router.get('/status/:bookingId/', protect, async (req, res) => {
  try {
    const booking = await Booking.findOne({ booking_id: req.params.bookingId });
    if (!booking) return res.status(404).json({ detail: 'Booking not found.' });
    const payment = await Payment.findOne({ booking: booking._id }).sort({ _id: -1 });
    if (!payment) return res.status(404).json({ detail: 'Payment not found.' });
    res.json(payment);
  } catch (err) {
    res.status(400).json({ detail: err.message });
  }
});

module.exports = router;
