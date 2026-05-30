const User = require('../models/User');
const Account = require('../models/Account');
const Transaction = require('../models/Transaction');
const { createNotification } = require('../utils/notification');

exports.getAllUsers = async (req, res) => {
  try {
    const { page = 1, limit = 20, search, role, isActive } = req.query;
    const query = { role: { $ne: 'admin' } };
    if (search) query.$or = [
      { firstName: new RegExp(search, 'i') },
      { email: new RegExp(search, 'i') },
      { phone: new RegExp(search, 'i') }
    ];
    if (isActive !== undefined) query.isActive = isActive === 'true';

    const total = await User.countDocuments(query);
    const users = await User.find(query).select('-password -refreshToken -otp')
      .sort({ createdAt: -1 }).skip((page - 1) * limit).limit(parseInt(limit));

    res.json({ success: true, users, total, pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getUserDetails = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password -refreshToken');
    const account = await Account.findOne({ user: req.params.id });
    const recentTxns = await Transaction.find({
      $or: [{ fromAccount: account?._id }, { toAccount: account?._id }]
    }).sort({ createdAt: -1 }).limit(10);
    res.json({ success: true, user, account, recentTransactions: recentTxns });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.toggleFreezeAccount = async (req, res) => {
  try {
    const { userId, reason } = req.body;
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    user.isFrozen = !user.isFrozen;
    await user.save();

    const account = await Account.findOne({ user: userId });
    if (account) { account.isFrozen = user.isFrozen; await account.save(); }

    await createNotification(req, {
      userId, title: user.isFrozen ? 'Account Frozen' : 'Account Unfrozen', type: 'account', priority: 'critical',
      message: user.isFrozen
        ? `Your account has been frozen. Reason: ${reason || 'Admin action'}`
        : 'Your account has been unfrozen. You can now transact normally.'
    });

    res.json({ success: true, message: `Account ${user.isFrozen ? 'frozen' : 'unfrozen'}` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getAllTransactions = async (req, res) => {
  try {
    const { page = 1, limit = 20, flagged, type } = req.query;
    const query = {};
    if (flagged === 'true') query.isFlagged = true;
    if (type) query.type = type;

    const total = await Transaction.countDocuments(query);
    const transactions = await Transaction.find(query)
      .populate('fromUser', 'firstName lastName')
      .populate('toUser', 'firstName lastName')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit).limit(parseInt(limit));

    res.json({ success: true, transactions, total, pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.manualCredit = async (req, res) => {
  try {
    const { userId, amount, description } = req.body;
    const account = await Account.findOne({ user: userId });
    if (!account) return res.status(404).json({ success: false, message: 'Account not found' });

    account.balance += parseFloat(amount);
    await account.save();

    await Transaction.create({
      toAccount: account._id, toUser: userId,
      type: 'deposit', method: 'internal',
      amount: parseFloat(amount), status: 'completed',
      description: description || 'Admin credit', completedAt: new Date()
    });

    await createNotification(req, {
      userId, title: 'Account Credited', type: 'transaction',
      message: `₹${amount} has been credited to your account by admin.`
    });

    res.json({ success: true, message: 'Credit successful', balance: account.balance });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};