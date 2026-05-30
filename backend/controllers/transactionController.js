const Transaction = require('../models/Transaction');
const Account = require('../models/Account');
const { createNotification } = require('../utils/notification');

// Mock UPI ID validator
const validateUPI = (upiId) => {
  const upiRegex = /^[\w.\-_]{3,}@[a-zA-Z]{3,}$/;
  return upiRegex.test(upiId);
};

// Mock bank names for account numbers
const getBankName = (accountNumber) => {
  const banks = ['SBI', 'HDFC', 'ICICI', 'Axis', 'Kotak', 'PNB', 'BOB'];
  return banks[parseInt(accountNumber?.slice(-1)) % banks.length] || 'SBI';
};

exports.transfer = async (req, res) => {
  try {
    const { toAccountNumber, toUPI, amount, description, method } = req.body;
    const numAmount = parseFloat(amount);
    if (!numAmount || numAmount <= 0) return res.status(400).json({ success: false, message: 'Invalid amount' });

    // UPI validation
    if (method === 'UPI') {
      if (!toUPI || !validateUPI(toUPI)) return res.status(400).json({ success: false, message: 'Invalid UPI ID format. Use format: name@bank' });
    }

    const fromAccount = await Account.findOne({ user: req.user._id });
    if (!fromAccount) return res.status(404).json({ success: false, message: 'Your account not found' });
    if (fromAccount.balance < numAmount) return res.status(400).json({ success: false, message: 'Insufficient balance' });
    if (fromAccount.isFrozen) return res.status(403).json({ success: false, message: 'Account is frozen' });

    let toAccount = null;
    let toUserInfo = null;

    if (method !== 'UPI') {
      toAccount = await Account.findOne({ accountNumber: toAccountNumber });
      if (!toAccount) return res.status(404).json({ success: false, message: 'Destination account not found' });
      if (fromAccount.accountNumber === toAccountNumber) return res.status(400).json({ success: false, message: 'Cannot transfer to same account' });
      toAccount.balance += numAmount;
      await toAccount.save();
      toUserInfo = toAccount.user;
    }

    fromAccount.balance -= numAmount;
    await fromAccount.save();

    const txnData = {
      fromAccount: fromAccount._id,
      fromUser: req.user._id,
      type: 'transfer',
      method: method || 'IMPS',
      amount: numAmount,
      status: 'completed',
      description: description || (method === 'UPI' ? `UPI to ${toUPI}` : `Transfer to ${toAccountNumber}`),
      balanceAfter: { from: fromAccount.balance },
      ip: req.ip,
      completedAt: new Date(),
      metadata: method === 'UPI' ? { upiId: toUPI, bankName: toUPI.split('@')[1] } : { bankName: getBankName(toAccountNumber) }
    };

    if (toAccount) { txnData.toAccount = toAccount._id; txnData.toUser = toUserInfo; txnData.balanceAfter.to = toAccount.balance; }

    const transaction = await Transaction.create(txnData);

    try {
      await createNotification(req, {
        userId: req.user._id, title: 'Transfer Successful', type: 'transaction', priority: 'medium',
        message: `₹${numAmount} transferred via ${method || 'IMPS'}. Balance: ₹${fromAccount.balance}`
      });
    } catch {}

    res.json({
      success: true,
      message: 'Transfer successful',
      transaction,
      receipt: {
        transactionId: transaction.transactionId,
        amount: numAmount,
        method: method || 'IMPS',
        to: method === 'UPI' ? toUPI : toAccountNumber,
        bank: method === 'UPI' ? toUPI.split('@')[1] : getBankName(toAccountNumber),
        timestamp: new Date(),
        status: 'SUCCESS',
        rrn: Math.random().toString().slice(2, 14)
      }
    });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.deposit = async (req, res) => {
  try {
    const { amount, description } = req.body;
    const numAmount = parseFloat(amount);
    if (!numAmount || numAmount <= 0) return res.status(400).json({ success: false, message: 'Invalid amount' });
    const account = await Account.findOne({ user: req.user._id });
    if (!account) return res.status(404).json({ success: false, message: 'Account not found' });
    account.balance += numAmount;
    await account.save();
    const transaction = await Transaction.create({
      toAccount: account._id, toUser: req.user._id,
      type: 'deposit', method: 'online',
      amount: numAmount, status: 'completed',
      description: description || 'Deposit',
      balanceAfter: { to: account.balance },
      ip: req.ip, completedAt: new Date()
    });
    try { await createNotification(req, { userId: req.user._id, title: 'Deposit Successful', type: 'transaction', message: `₹${numAmount} deposited. Balance: ₹${account.balance}` }); } catch {}
    res.json({ success: true, message: 'Deposit successful', transaction, balance: account.balance });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.withdraw = async (req, res) => {
  try {
    const { amount, description } = req.body;
    const numAmount = parseFloat(amount);
    if (!numAmount || numAmount <= 0) return res.status(400).json({ success: false, message: 'Invalid amount' });
    const account = await Account.findOne({ user: req.user._id });
    if (!account) return res.status(404).json({ success: false, message: 'Account not found' });
    if (account.balance < numAmount) return res.status(400).json({ success: false, message: 'Insufficient balance' });
    account.balance -= numAmount;
    await account.save();
    const transaction = await Transaction.create({
      fromAccount: account._id, fromUser: req.user._id,
      type: 'withdrawal', method: 'ATM',
      amount: numAmount, status: 'completed',
      description: description || 'Withdrawal',
      balanceAfter: { from: account.balance },
      ip: req.ip, completedAt: new Date()
    });
    try { await createNotification(req, { userId: req.user._id, title: 'Withdrawal Successful', type: 'transaction', message: `₹${numAmount} withdrawn. Balance: ₹${account.balance}` }); } catch {}
    res.json({ success: true, transaction, balance: account.balance });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.billPayment = async (req, res) => {
  try {
    const { billType, billNumber, amount } = req.body;
    const numAmount = parseFloat(amount);
    if (!numAmount || numAmount <= 0) return res.status(400).json({ success: false, message: 'Invalid amount' });
    const account = await Account.findOne({ user: req.user._id });
    if (!account) return res.status(404).json({ success: false, message: 'Account not found' });
    if (account.balance < numAmount) return res.status(400).json({ success: false, message: 'Insufficient balance' });
    account.balance -= numAmount;
    await account.save();
    const transaction = await Transaction.create({
      fromAccount: account._id, fromUser: req.user._id,
      type: 'bill_payment', amount: numAmount, status: 'completed',
      description: `${billType} - ${billNumber}`,
      category: 'utilities', balanceAfter: { from: account.balance },
      completedAt: new Date()
    });
    try { await createNotification(req, { userId: req.user._id, title: 'Bill Paid', type: 'transaction', message: `₹${numAmount} paid for ${billType}. Balance: ₹${account.balance}` }); } catch {}
    res.json({ success: true, message: 'Bill paid successfully', transaction });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.getTransactions = async (req, res) => {
  try {
    const { page = 1, limit = 20, type, startDate, endDate, category } = req.query;
    const account = await Account.findOne({ user: req.user._id });
    if (!account) return res.status(404).json({ success: false, message: 'Account not found' });
    const query = { $or: [{ fromAccount: account._id }, { toAccount: account._id }] };
    if (type) query.type = type;
    if (category) query.category = category;
    if (startDate || endDate) { query.createdAt = {}; if (startDate) query.createdAt.$gte = new Date(startDate); if (endDate) query.createdAt.$lte = new Date(endDate); }
    const total = await Transaction.countDocuments(query);
    const transactions = await Transaction.find(query)
      .populate('fromUser', 'firstName lastName')
      .populate('toUser', 'firstName lastName')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));
    res.json({ success: true, transactions, total, pages: Math.ceil(total / limit) || 1, page: parseInt(page) });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.getTransaction = async (req, res) => {
  try {
    const transaction = await Transaction.findOne({ transactionId: req.params.id })
      .populate('fromUser', 'firstName lastName email')
      .populate('toUser', 'firstName lastName email');
    if (!transaction) return res.status(404).json({ success: false, message: 'Transaction not found' });
    res.json({ success: true, transaction });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};
