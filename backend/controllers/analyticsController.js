const Transaction = require('../models/Transaction');
const Account = require('../models/Account');
const Loan = require('../models/Loan');

exports.getSpendingAnalysis = async (req, res) => {
  try {
    const account = await Account.findOne({ user: req.user._id });
    const { months = 6 } = req.query;
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - months);

    const categoryBreakdown = await Transaction.aggregate([
      {
        $match: {
          fromAccount: account._id,
          type: { $in: ['transfer', 'bill_payment', 'withdrawal'] },
          status: 'completed',
          createdAt: { $gte: startDate }
        }
      },
      { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $sort: { total: -1 } }
    ]);

    const monthlySpending = await Transaction.aggregate([
      {
        $match: {
          fromAccount: account._id,
          status: 'completed',
          createdAt: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
          totalSpent: { $sum: '$amount' },
          transactions: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    const monthlyIncome = await Transaction.aggregate([
      {
        $match: {
          toAccount: account._id,
          status: 'completed',
          createdAt: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
          totalReceived: { $sum: '$amount' }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    const totalSpent = categoryBreakdown.reduce((a, c) => a + c.total, 0);
    const avgMonthly = totalSpent / months;

    const insights = [];
    if (categoryBreakdown[0]) {
      insights.push(`Your top spending category is ${categoryBreakdown[0]._id} (₹${categoryBreakdown[0].total.toFixed(0)})`);
    }
    if (avgMonthly > account.balance * 0.5) {
      insights.push('Your monthly spending exceeds 50% of current balance. Consider saving more.');
    }

    res.json({
      success: true,
      categoryBreakdown,
      monthlySpending,
      monthlyIncome,
      totalSpent,
      avgMonthly,
      insights
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getDashboardStats = async (req, res) => {
  try {
    const account = await Account.findOne({ user: req.user._id });
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const [monthlySpent, monthlyReceived, recentTxns, activeLoans] = await Promise.all([
      Transaction.aggregate([
        { $match: { fromAccount: account._id, status: 'completed', createdAt: { $gte: monthStart } } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]),
      Transaction.aggregate([
        { $match: { toAccount: account._id, status: 'completed', createdAt: { $gte: monthStart } } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]),
      Transaction.find({
        $or: [{ fromAccount: account._id }, { toAccount: account._id }],
        status: 'completed'
      }).sort({ createdAt: -1 }).limit(5),
      Loan.find({ user: req.user._id, status: 'active' }).select('loanId type emi remainingAmount')
    ]);

    res.json({
      success: true,
      balance: account.balance,
      monthlySpent: monthlySpent[0]?.total || 0,
      monthlyReceived: monthlyReceived[0]?.total || 0,
      recentTransactions: recentTxns,
      activeLoans,
      cardStatus: account.card.isBlocked ? 'blocked' : 'active'
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Admin analytics
exports.getAdminStats = async (req, res) => {
  try {
    const User = require('../models/User');
    const [totalUsers, totalAccounts, totalLoans, txnVolume, flaggedTxns] = await Promise.all([
      User.countDocuments({ role: 'customer' }),
      Account.countDocuments(),
      Loan.countDocuments({ status: 'active' }),
      Transaction.aggregate([
        { $match: { status: 'completed' } },
        { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }
      ]),
      Transaction.countDocuments({ isFlagged: true })
    ]);

    const pendingLoans = await Loan.find({ status: 'pending' })
      .populate('user', 'firstName lastName email')
      .sort({ createdAt: -1 }).limit(10);

    res.json({
      success: true,
      stats: {
        totalUsers, totalAccounts, totalLoans, flaggedTxns,
        totalVolume: txnVolume[0]?.total || 0,
        totalTransactions: txnVolume[0]?.count || 0
      },
      pendingLoans
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};