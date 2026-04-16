const express = require('express');
const bcrypt = require('bcrypt');
const multer = require('multer');
const User = require('../models/User');
const { protect, generateToken, adminOnly } = require('../middleware/auth');

const router = express.Router();

const storage = multer.diskStorage({
  destination: function(req, file, cb) {
    require('fs').mkdirSync('./media', { recursive: true });
    cb(null, './media/');
  },
  filename: function(req, file, cb) {
    cb(null, Date.now() + '-' + file.originalname);
  }
});
const upload = multer({ storage: storage });

// POST /api/auth/register/
router.post('/register/', async (req, res) => {
  const { email, password, full_name, phone, role } = req.body;
  try {
    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ email: ['User with this email already exists.'] });

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({
      email, password: hashedPassword, full_name, phone, role: role || 'renter'
    });

    const token = generateToken(user._id);
    const u = user.toJSON();
    u.is_staff = user.role === 'admin';

    // Return in the shape the frontend expects: { tokens: { access, refresh }, user }
    return res.status(201).json({
      tokens: { access: token, refresh: token },
      user: u
    });
  } catch (err) {
    return res.status(400).json({ detail: err.message });
  }
});

// POST /api/auth/login/
router.post('/login/', async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ detail: 'No active account found with the given credentials' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ detail: 'No active account found with the given credentials' });

    if (!user.is_active) return res.status(401).json({ detail: 'This account is inactive.' });

    const token = generateToken(user._id);
    const u = user.toJSON();
    u.is_staff = user.role === 'admin';

    return res.json({
      tokens: { access: token, refresh: token },
      user: u
    });
  } catch (err) {
    return res.status(500).json({ detail: err.message });
  }
});

// POST /api/auth/token/refresh/
router.post('/token/refresh/', async (req, res) => {
  // Simple passthrough — our tokens are long-lived JWTs
  const { refresh } = req.body;
  if (!refresh) return res.status(400).json({ detail: 'Refresh token required.' });
  try {
    const jwt = require('jsonwebtoken');
    const JWT_SECRET = process.env.JWT_SECRET || 'secret-jwt-key';
    const decoded = jwt.verify(refresh, JWT_SECRET);
    const newToken = generateToken(decoded.user_id);
    return res.json({ access: newToken });
  } catch {
    return res.status(401).json({ detail: 'Token is invalid or expired.' });
  }
});

// GET & PUT /api/auth/profile/
router.route('/profile/')
  .get(protect, (req, res) => {
    const u = req.user.toJSON();
    u.is_staff = req.user.role === 'admin';
    res.json(u);
  })
  .put(protect, upload.single('profile_picture'), async (req, res) => {
    try {
      const { full_name, phone, address, id_proof } = req.body;
      if (full_name) req.user.full_name = full_name;
      if (phone) req.user.phone = phone;
      if (address) req.user.address = address;
      if (id_proof) req.user.id_proof = id_proof;

      if (req.file) {
        req.user.profile_picture_url = `/media/${req.file.filename}`;
      }

      await req.user.save();
      const u = req.user.toJSON();
      u.is_staff = req.user.role === 'admin';
      return res.json(u);
    } catch (err) {
      return res.status(400).json({ detail: err.message });
    }
  });

// Admin Users Routes — matches frontend: /api/auth/admin/users/
router.get('/admin/users/', protect, adminOnly, async (req, res) => {
  const { role } = req.query;
  const filter = {};
  if (role) filter.role = role;
  
  const users = await User.find(filter);
  const Booking = require('../models/Booking');
  const Car = require('../models/Car');
  
  const enriched = await Promise.all(users.map(async u => {
    const userObj = u.toJSON();
    userObj.is_staff = u.role === 'admin';
    userObj.total_bookings = await Booking.countDocuments({ user: u._id });
    userObj.total_cars = await Car.countDocuments({ owner: u._id });
    return userObj;
  }));

  res.json(enriched);
});

router.put('/admin/users/:id/', protect, adminOnly, async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true });
    if (!user) return res.status(404).json({ detail: 'User not found.' });
    const userObj = user.toJSON();
    userObj.is_staff = user.role === 'admin';
    const Booking = require('../models/Booking');
    const Car = require('../models/Car');
    userObj.total_bookings = await Booking.countDocuments({ user: user._id });
    userObj.total_cars = await Car.countDocuments({ owner: user._id });
    res.json(userObj);
  } catch (err) {
    return res.status(400).json({ detail: err.message });
  }
});

module.exports = router;
