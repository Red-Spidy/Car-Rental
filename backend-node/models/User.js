const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  full_name: { type: String, required: true },
  phone: { type: String, default: '' },
  role: { type: String, enum: ['renter', 'owner', 'admin'], default: 'renter' },
  is_active: { type: Boolean, default: true },
  profile_picture_url: { type: String, default: null },
  address: { type: String, default: '' },
  id_proof: { type: String, default: '' }
}, { timestamps: true });

// Normalize the output object to match expected API shape
userSchema.set('toJSON', {
  transform: (doc, ret) => {
    ret.id = ret._id;
    ret.created_at = ret.createdAt; // alias for frontend
    delete ret._id;
    delete ret.__v;
    delete ret.password; // Never send password in response
    return ret;
  }
});

module.exports = mongoose.model('User', userSchema);
