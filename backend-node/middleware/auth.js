const jwt = require('jsonwebtoken');
const User = require('../models/User');

const JWT_SECRET = process.env.JWT_SECRET || 'secret-jwt-key';

exports.protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.query.token) {
    // For WebSockets primarily
    token = req.query.token;
  }

  if (!token) {
    return res.status(401).json({ detail: 'No auth token found.' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(decoded.user_id).select('-password');
    if (!user) {
      return res.status(401).json({ detail: 'User not found.' });
    }
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ detail: 'Token is invalid or expired.' });
  }
};

exports.adminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({ detail: 'Admin privileges required.' });
  }
};

exports.generateToken = (user_id) => {
  // Simulating Django simplejwt token structure (returning an access token)
  const payload = { user_id };
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '1d' });
};
