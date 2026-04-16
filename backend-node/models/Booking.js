const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  booking_id: { type: String, unique: true }, // Emulating DRF models returning UUID 
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  car: { type: mongoose.Schema.Types.ObjectId, ref: 'Car', required: true },
  start_date: { type: Date, required: true },
  end_date: { type: Date, required: true },
  total_price: { type: Number, required: true },
  status: { type: String, enum: ['pending', 'confirmed', 'cancelled', 'completed'], default: 'pending' }
}, { timestamps: true });

// Auto-generate booking ID on save if not provided
bookingSchema.pre('save', function() {
  if (!this.booking_id) {
    // Basic UUIDv4 generator logic via random numbers
    this.booking_id = 'b-' + Math.random().toString(36).substr(2, 9) + '-' + Date.now();
  }
});

bookingSchema.set('toJSON', {
  transform: (doc, ret) => {
    ret.id = ret._id;
    // Map objects if populated
    if (ret.car && ret.car._id) {
      ret.car_details = ret.car; // Some endpoints need this
      ret.car_id = ret.car.id;
    } else {
      ret.car_id = ret.car;
    }
    delete ret._id;
    delete ret.__v;
    return ret;
  }
});

module.exports = mongoose.model('Booking', bookingSchema);
