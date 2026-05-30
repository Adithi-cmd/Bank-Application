const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  firstName: { type: String, required: true, trim: true },
  lastName:  { type: String, required: true, trim: true },
  email:     { type: String, required: true, unique: true, lowercase: true },
  phone:     { type: String, required: true, unique: true },
  password:  { type: String, required: true, minlength: 8 },
  role:      { type: String, enum: ['customer', 'admin'], default: 'customer' },
  isVerified:  { type: Boolean, default: false },
  isActive:    { type: Boolean, default: true },
  isFrozen:    { type: Boolean, default: false },
  avatar:      { type: String, default: '' },
  address: {
    street: String, city: String, state: String, pincode: String, country: { type: String, default: 'India' }
  },
  kyc: {
    aadhar: String, pan: String, status: { type: String, enum: ['pending','verified','rejected'], default: 'pending' }
  },
  twoFactor: {
    enabled: { type: Boolean, default: false },
    secret:  String
  },
  otp: { code: String, expiry: Date, attempts: { type: Number, default: 0 } },
  preferences: {
    language:      { type: String, default: 'en' },
    theme:         { type: String, default: 'dark' },
    notifications: { email: { type: Boolean, default: true }, sms: { type: Boolean, default: true } }
  },
  loginAttempts:  { type: Number, default: 0 },
  lockUntil:      Date,
  lastLogin:      Date,
  refreshToken:   String
}, { timestamps: true });

userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = async function(candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.methods.isLocked = function() {
  return this.lockUntil && this.lockUntil > Date.now();
};

userSchema.virtual('fullName').get(function() {
  return `${this.firstName} ${this.lastName}`;
});

userSchema.set('toJSON', {
  virtuals: true,
  transform: (doc, ret) => { delete ret.password; delete ret.refreshToken; delete ret.otp; return ret; }
});

module.exports = mongoose.model('User', userSchema);