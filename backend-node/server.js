require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const { MongoMemoryServer } = require('mongodb-memory-server');
const RedisMock = require('ioredis-mock'); // Using mock for zero-install
const authRoutes = require('./routes/auth');
const carRoutes = require('./routes/cars');
const bookingRoutes = require('./routes/bookings');
const paymentRoutes = require('./routes/payments');
const aiRoutes = require('./routes/ai');

const app = express();
app.use(express.json());
app.use(cors({ origin: '*' }));

// Expose public media directory
app.use('/media', express.static('media'));

// Global Redis instance
const redisClient = new RedisMock();
global.redisClient = redisClient;

// Bootstrapping the database and server
async function startServer() {
  try {
    let mongoUri = process.env.MONGODB_URI;
    
    // 1. Database Connection
    if (mongoUri) {
      console.log('Connecting to Cloud MongoDB Atlas...');
    } else {
      console.log('No MONGODB_URI found. Spinning up Memory MongoDB Server (Local Mode)...');
      const mongoServer = await MongoMemoryServer.create();
      mongoUri = mongoServer.getUri();
    }

    // 2. Connect Mongoose
    await mongoose.connect(mongoUri, { dbName: 'swiftrentals' });
    console.log('✅ Connected to MongoDB');

    // 3. Register Routes
    app.use('/api/auth', authRoutes);
    app.use('/api/cars', carRoutes);
    app.use('/api/bookings', bookingRoutes);
    app.use('/api/payments', paymentRoutes);
    app.use('/api/ai', aiRoutes);

    // Default Error Handler
    app.use((err, req, res, next) => {
      console.error(err);
      res.status(500).json({ detail: 'An internal server error occurred.' });
    });

    // 4. Start listening on Port 8000
    const PORT = process.env.PORT || 8000;
    app.listen(PORT, () => {
      console.log(`🚀 Node.js Backend with MongoDB & Redis Running on port ${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

startServer();
