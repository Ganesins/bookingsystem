const mongoose = require('mongoose');

const systemLogSchema = new mongoose.Schema({
  action: {
    type: String,
    required: true,
    enum: ['USER_REGISTER', 'USER_LOGIN', 'USER_LOGOUT', 'EVENT_CREATE', 'EVENT_UPDATE', 'BOOKING_CREATE', 'BOOKING_CANCEL', 'ERROR']
  },
  userId: {
    type: String,
    default: null
  },
  details: {
    type: Object,
    default: {}
  },
  ipAddress: String,
  userAgent: String,
  timestamp: {
    type: Date,
    default: Date.now
  }
}, {
  collection: 'system_logs'
});

// Index for querying recent logs
systemLogSchema.index({ timestamp: -1 });
systemLogSchema.index({ action: 1 });

const SystemLog = mongoose.model('SystemLog', systemLogSchema);

module.exports = SystemLog;
