// ============================================================
// FILE: backend/models/Flag.js
// MongoDB schema for fraud alerts/flags
// ============================================================

const mongoose = require('mongoose');

const FlagSchema = new mongoose.Schema({
  transactionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Transaction',
    required: true
  },
  txnId: {
    type: String,
    required: true
  },
  flaggedBy: {
    type: String,
    enum: ['system', 'analyst'],
    default: 'system'
  },
  reason: {
    type: String,
    required: true
  },
  severity: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium'
  },
  resolved: {
    type: Boolean,
    default: false
  },
  resolvedAt: {
    type: Date,
    default: null
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Flag', FlagSchema);