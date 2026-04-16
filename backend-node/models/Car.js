const mongoose = require('mongoose');

const imageSchema = new mongoose.Schema({
  image_url: { type: String, required: true },
  caption: { type: String, default: '' },
  order: { type: Number, default: 0 }
});

const carSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  make_model: { type: String, required: true },
  car_type: { type: String, default: 'Sedan' },
  location: { type: String, required: true },
  price_per_day: { type: Number, required: true },
  description: { type: String, default: '' },
  rating: { type: Number, default: 0.0 },
  is_active: { type: Boolean, default: true },
  condition: { type: String, enum: ['Excellent', 'Good', 'Fair'], default: 'Good' },
  approval_status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  specs: {
    seats: { type: Number, default: 5 },
    transmission: { type: String, default: 'Automatic' },
    fuel: { type: String, default: 'Petrol' },
    mileage: { type: String, default: '' },
    year: { type: Number, default: 2024 }
  },
  coordinates: {
    lat: { type: Number, default: null },
    lng: { type: Number, default: null }
  },
  images: [imageSchema]
}, { timestamps: true });

// Attach virtual owner_name and image_url property to match Django API
carSchema.virtual('owner_name').get(function() {
  return this.owner && this.owner.full_name ? this.owner.full_name : null;
});
carSchema.virtual('image_url').get(function() {
  if (this.images && this.images.length > 0) {
    const url = this.images[0].image_url;
    // If already a full URL, return as-is; otherwise prepend backend base
    if (url && url.startsWith('http')) return url;
    return url ? `http://localhost:8000${url}` : null;
  }
  return null;
});

carSchema.set('toJSON', {
  virtuals: true,
  transform: (doc, ret) => {
    ret.id = ret._id;
    if (ret.images) {
      ret.images = ret.images.map(img => { img.id = img._id; delete img._id; return img; });
    }
    delete ret._id;
    delete ret.__v;
    return ret;
  }
});

module.exports = mongoose.model('Car', carSchema);
