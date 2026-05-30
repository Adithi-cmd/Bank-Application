const Account = require('../models/Account');
const Transaction = require('../models/Transaction');
const { createNotification } = require('../utils/notification');

exports.getAccount = async (req, res) => {
  try {
    const account = await Account.findOne({ user: req.user._id }).populate('user', 'firstName lastName email phone');
    if (!account) return res.status(404).json({ success: false, message: 'Account not found' });
    res.json({ success: true, account });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getBalance = async (req, res) => {
  try {
    const account = await Account.findOne({ user: req.user._id }).select('balance accountNumber accountType');
    res.json({ success: true, balance: account.balance, accountNumber: account.accountNumber, accountType: account.accountType });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getStatement = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const account = await Account.findOne({ user: req.user._id });
    const query = {
      $or: [{ fromAccount: account._id }, { toAccount: account._id }],
      status: 'completed'
    };
    if (startDate) query.createdAt = { $gte: new Date(startDate) };
    if (endDate) query.createdAt = { ...query.createdAt, $lte: new Date(endDate) };

    const transactions = await Transaction.find(query).sort({ createdAt: -1 });
    res.json({ success: true, account, transactions, generatedAt: new Date() });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.blockCard = async (req, res) => {
  try {
    const account = await Account.findOne({ user: req.user._id });
    account.card.isBlocked = true;
    await account.save();
    await createNotification(req, {
      userId: req.user._id, title: 'Card Blocked', type: 'account', priority: 'high',
      message: 'Your debit card has been blocked. Contact support to unblock.'
    });
    res.json({ success: true, message: 'Card blocked successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.unblockCard = async (req, res) => {
  try {
    const account = await Account.findOne({ user: req.user._id });
    account.card.isBlocked = false;
    await account.save();
    res.json({ success: true, message: 'Card unblocked successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateSpendingLimit = async (req, res) => {
  try {
    const { daily, monthly } = req.body;
    const account = await Account.findOne({ user: req.user._id });
    if (daily) account.spendingLimit.daily = daily;
    if (monthly) account.spendingLimit.monthly = monthly;
    await account.save();
    res.json({ success: true, message: 'Spending limit updated', spendingLimit: account.spendingLimit });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateAutoSave = async (req, res) => {
  try {
    const { enabled, amount, frequency } = req.body;
    const account = await Account.findOne({ user: req.user._id });
    account.autoSave = { ...account.autoSave, enabled, amount, frequency };
    await account.save();
    res.json({ success: true, message: 'Auto-save settings updated' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.addNominee = async (req, res) => {
  try {
    const { name, relation, percentage } = req.body;
    const account = await Account.findOne({ user: req.user._id });
    account.nominees.push({ name, relation, percentage });
    await account.save();
    res.json({ success: true, message: 'Nominee added', nominees: account.nominees });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};