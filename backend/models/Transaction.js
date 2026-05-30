const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  transactionId:  { type: String, unique: true },
  fromAccount:    { type: mongoose.Schema.Types.ObjectId, ref: 'Account' },
  toAccount:      { type: mongoose.Schema.Types.ObjectId, ref: 'Account' },
  fromUser:       { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  toUser:         { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  type: {
    type: String,
    enum: ['transfer','deposit','withdrawal','bill_payment','loan_disbursement','loan_repayment','interest','charge','refund','upi'],
    required: true
  },
  method:  { type: String, enum: ['NEFT','IMPS','UPI','RTGS','internal','ATM','online'], default: 'internal' },
  amount:  { type: Number, required: true, min: 1 },
  currency:{ type: String, default: 'INR' },
  status:  { type: String, enum: ['pending','processing','completed','failed','reversed'], default: 'pending' },
  description: String,
  remarks:     String,
  category: {
    type: String,
    enum: ['food','shopping','transport','utilities','entertainment','health','education','salary','investment','other'],
    default: 'other'
  },
  balanceAfter: { from: Number, to: Number },
  charges:      { type: Number, default: 0 },
  gst:          { type: Number, default: 0 },
  referenceNumber: String,
  isFlagged:    { type: Boolean, default: false },
  flagReason:   String,
  location:     String,
  device:       String,
  ip:           String,
  completedAt:  Date
}, { timestamps: true });

transactionSchema.pre('save', function(next) {
  if (!this.transactionId) {
    this.transactionId = 'TXN' + Date.now() + Math.floor(Math.random() * 1000);
  }
  next();
});

transactionSchema.index({ fromAccount: 1, createdAt: -1 });
transactionSchema.index({ toAccount: 1, createdAt: -1 });
transactionSchema.index({ transactionId: 1 });
transactionSchema.index({ status: 1 });

module.exports = mongoose.model('Transaction', transactionSchema);