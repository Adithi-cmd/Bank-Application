const Notification = require('../models/Notification');

const createNotification = async (req, { userId, title, message, type, priority, data }) => {
  const notification = await Notification.create({ user: userId, title, message, type, priority, data });
  const io = req.app.get('io');
  if (io) {
    io.to(userId.toString()).emit('notification', notification);
  }
  return notification;
};

const fraudDetection = (transaction, account) => {
  const flags = [];
  if (transaction.amount > account.spendingLimit.daily) flags.push('Exceeds daily limit');
  if (transaction.amount > 100000) flags.push('Large transaction');
  if (transaction.location && transaction.location !== 'India') flags.push('International transaction');
  return flags;
};

module.exports = { createNotification, fraudDetection };