const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

const accountSchema = new mongoose.Schema({
  accountNumber: { type: String, unique: true },
  user:          { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  accountType:   { type: String, enum: ['savings', 'current', 'salary', 'fd'], default: 'savings' },
  balance:       { type: Number, default: 0, min: 0 },
  currency:      { type: String, default: 'INR' },
  isActive:      { type: Boolean, default: true },
  isFrozen:      { type: Boolean, default: false },
  ifscCode:      { type: String, default: 'BANK0001234' },
  branchName:    { type: String, default: 'Main Branch' },
  minimumBalance:{ type: Number, default: 1000 },
  interestRate:  { type: Number, default: 3.5 },
  card: {
    number:  String,
    expiry:  String,
    cvv:     String,
    type:    { type: String, enum: ['debit', 'credit', 'none'], default: 'debit' },
    isBlocked: { type: Boolean, default: false },
    limit:   { type: Number, default: 50000 },
    pin:     String
  },
  upiId:        String,
  nominees: [{
    name: String, relation: String, percentage: Number
  }],
  autoSave: {
    enabled:   { type: Boolean, default: false },
    amount:    { type: Number, default: 0 },
    frequency: { type: String, enum: ['daily','weekly','monthly'], default: 'monthly' },
    targetAccount: String
  },
  spendingLimit: { daily: { type: Number, default: 100000 }, monthly: { type: Number, default: 500000 } }
}, { timestamps: true });

accountSchema.pre('save', function(next) {
  if (!this.accountNumber) {
    this.accountNumber = Date.now().toString().slice(-10);
  }
  if (!this.upiId) {
    this.upiId = `${this.accountNumber}@bankapp`;
  }
  if (!this.card.number) {
    this.card.number = Array.from({ length: 4 }, () =>
      Math.floor(1000 + Math.random() * 9000)
    ).join(' ');
    this.card.expiry = `${String(new Date().getMonth() + 1).padStart(2,'0')}/${new Date().getFullYear() + 4}`;
    this.card.cvv = String(Math.floor(100 + Math.random() * 900));
  }
  next();
});

module.exports = mongoose.model('Account', accountSchema);