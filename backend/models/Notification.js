const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  user:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title:   { type: String, required: true },
  message: { type: String, required: true },
  type: {
    type: String,
    enum: ['transaction','loan','security','account','system','promotion'],
    default: 'system'
  },
  priority: { type: String, enum: ['low','medium','high','critical'], default: 'medium' },
  isRead:   { type: Boolean, default: false },
  data:     { type: mongoose.Schema.Types.Mixed },
  readAt:   Date
}, { timestamps: true });

notificationSchema.index({ user: 1, isRead: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);