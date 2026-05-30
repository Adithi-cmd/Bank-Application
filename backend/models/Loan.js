const mongoose = require('mongoose');

const loanSchema = new mongoose.Schema({
  loanId:   { type: String, unique: true },
  user:     { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  account:  { type: mongoose.Schema.Types.ObjectId, ref: 'Account', required: true },
  type:     { type: String, enum: ['personal','home','car','education','business'], required: true },
  amount:   { type: Number, required: true },
  approvedAmount: Number,
  interestRate:   { type: Number, required: true },
  tenure:         { type: Number, required: true }, // months
  emi:            Number,
  status: {
    type: String,
    enum: ['pending','under_review','approved','rejected','active','closed','defaulted'],
    default: 'pending'
  },
  purpose:  String,
  disbursedAt: Date,
  dueDate:     Date,
  repayments: [{
    amount: Number, date: Date, status: { type: String, enum: ['paid','due','overdue'] }, transactionId: String
  }],
  totalPaid:      { type: Number, default: 0 },
  remainingAmount: Number,
  collateral:     String,
  documents:      [String],
  adminNote:      String,
  processedBy:    { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  processedAt:    Date,
  creditScore:    Number
}, { timestamps: true });

loanSchema.pre('save', function(next) {
  if (!this.loanId) {
    this.loanId = 'LN' + Date.now();
  }
  if (this.amount && this.interestRate && this.tenure) {
    const r = this.interestRate / 12 / 100;
    const n = this.tenure;
    const p = this.approvedAmount || this.amount;
    this.emi = Math.round(p * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1));
    this.remainingAmount = p - this.totalPaid;
  }
  next();
});

module.exports = mongoose.model('Loan', loanSchema);