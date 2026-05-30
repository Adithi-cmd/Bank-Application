const Loan = require('../models/Loan');
const Account = require('../models/Account');
const Transaction = require('../models/Transaction');
const { createNotification } = require('../utils/notification');
const mongoose = require('mongoose');

const INTEREST_RATES = { personal: 10.5, home: 8.5, car: 9.0, education: 7.5, business: 11.0 };

exports.applyLoan = async (req, res) => {
  try {
    const { type, amount, tenure, purpose, collateral } = req.body;
    const account = await Account.findOne({ user: req.user._id });
    if (!account) return res.status(404).json({ success: false, message: 'Account not found' });

    const interestRate = INTEREST_RATES[type] || 10;
    const loan = await Loan.create({
      user: req.user._id, account: account._id,
      type, amount, tenure, purpose, collateral,
      interestRate, status: 'pending'
    });

    await createNotification(req, {
      userId: req.user._id, title: 'Loan Application Received', type: 'loan',
      message: `Your ${type} loan application for ₹${amount} has been received. We'll update you soon.`
    });

    res.status(201).json({ success: true, message: 'Loan application submitted', loan });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getMyLoans = async (req, res) => {
  try {
    const loans = await Loan.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json({ success: true, loans });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getLoan = async (req, res) => {
  try {
    const loan = await Loan.findOne({ loanId: req.params.id, user: req.user._id });
    if (!loan) return res.status(404).json({ success: false, message: 'Loan not found' });
    res.json({ success: true, loan });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.repayLoan = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const { loanId, amount } = req.body;
    const numAmount = parseFloat(amount);
    const loan = await Loan.findOne({ loanId, user: req.user._id }).session(session);
    const account = await Account.findOne({ user: req.user._id }).session(session);

    if (!loan) return res.status(404).json({ success: false, message: 'Loan not found' });
    if (loan.status !== 'active') return res.status(400).json({ success: false, message: 'Loan is not active' });
    if (account.balance < numAmount) return res.status(400).json({ success: false, message: 'Insufficient balance' });

    account.balance -= numAmount;
    loan.totalPaid += numAmount;
    loan.remainingAmount = Math.max(0, loan.remainingAmount - numAmount);
    if (loan.remainingAmount === 0) loan.status = 'closed';

    loan.repayments.push({ amount: numAmount, date: new Date(), status: 'paid' });
    await account.save({ session });
    await loan.save({ session });

    const transaction = await Transaction.create([{
      fromAccount: account._id, fromUser: req.user._id,
      type: 'loan_repayment', amount: numAmount, status: 'completed',
      description: `Loan repayment - ${loanId}`, completedAt: new Date()
    }], { session });

    await session.commitTransaction();
    await createNotification(req, {
      userId: req.user._id, title: 'Loan Repayment Successful', type: 'loan',
      message: `₹${numAmount} paid towards loan ${loanId}. Remaining: ₹${loan.remainingAmount}`
    });

    res.json({ success: true, message: 'Repayment successful', loan, transaction: transaction[0] });
  } catch (err) {
    await session.abortTransaction();
    res.status(500).json({ success: false, message: err.message });
  } finally {
    session.endSession();
  }
};

// Admin approve/reject loan
exports.processLoan = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const { loanId, action, approvedAmount, adminNote } = req.body;
    const loan = await Loan.findOne({ loanId }).populate('account').session(session);
    if (!loan) return res.status(404).json({ success: false, message: 'Loan not found' });

    if (action === 'approve') {
      const disburse = approvedAmount || loan.amount;
      loan.status = 'active';
      loan.approvedAmount = disburse;
      loan.remainingAmount = disburse;
      loan.disbursedAt = new Date();
      loan.dueDate = new Date(Date.now() + loan.tenure * 30 * 24 * 60 * 60 * 1000);

      const account = await Account.findById(loan.account._id).session(session);
      account.balance += disburse;
      await account.save({ session });

      await Transaction.create([{
        toAccount: loan.account._id, toUser: loan.user,
        type: 'loan_disbursement', amount: disburse, status: 'completed',
        description: `Loan disbursement - ${loanId}`, completedAt: new Date()
      }], { session });
    } else {
      loan.status = 'rejected';
    }

    loan.adminNote = adminNote;
    loan.processedBy = req.user._id;
    loan.processedAt = new Date();
    await loan.save({ session });
    await session.commitTransaction();

    await createNotification(req, {
      userId: loan.user, title: `Loan ${action === 'approve' ? 'Approved' : 'Rejected'}`, type: 'loan',
      priority: 'high',
      message: action === 'approve'
        ? `Your loan of ₹${loan.approvedAmount} has been approved and credited to your account.`
        : `Your loan application has been rejected. Reason: ${adminNote}`
    });

    res.json({ success: true, message: `Loan ${action}d`, loan });
  } catch (err) {
    await session.abortTransaction();
    res.status(500).json({ success: false, message: err.message });
  } finally {
    session.endSession();
  }
};