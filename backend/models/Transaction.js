// ============================================================
// FILE: backend/models/Transaction.js
// MongoDB schema for UPI transactions
// ============================================================

const mongoose = require('mongoose');

const TransactionSchema = new mongoose.Schema({
  txnId: {
    type: String,
    required: true,
    unique: true,
    default: () => 'TXN' + Date.now() + Math.floor(Math.random() * 1000)
  },

  // ── UPI-Specific Fields ──────────────────────────────────
  upiId: {
    type: String,        // e.g. "9876543210@paytm"
    required: true
  },
  receiverUpiId: {
    type: String,        // e.g. "merchant@gpay"
    required: true
  },
  platform: {
    type: String,
    enum: ['GPay', 'PhonePe', 'Paytm', 'BHIM', 'AmazonPay', 'Other'],
    default: 'GPay'
  },

  // ── Transaction Details ──────────────────────────────────
  amountINR: {
    type: Number,        // Amount in Indian Rupees
    required: true
  },
  merchantCategory: {
    type: String,
    enum: ['retail', 'crypto', 'gambling', 'travel', 'electronics',
           'food', 'giftcards', 'wallet_transfer', 'utility', 'other'],
    default: 'retail'
  },
  merchantName: {
    type: String,
    default: 'Unknown'
  },
  state: {
    type: String,        // Indian state e.g. "Maharashtra", "Delhi"
    default: 'Unknown'
  },

  // ── Device & Network ────────────────────────────────────
  deviceType: {
    type: String,
    enum: ['android', 'ios', 'web', 'unknown'],
    default: 'android'
  },
  ipAddress: {
    type: String,
    default: '0.0.0.0'
  },
  ipMatchesRegistered: {
    type: Boolean,
    default: true
  },
  deviceChanged: {
    type: Boolean,
    default: false
  },

  // ── Time ────────────────────────────────────────────────
  transactionHour: {
    type: Number,        // 0–23
    default: () => new Date().getHours()
  },
  createdAt: {
    type: Date,
    default: Date.now
  },

  // ── ML Scoring Results ───────────────────────────────────
  riskScore: {
    type: Number,        // 0–100
    default: 0
  },
  riskFactors: {
    type: [String],      // e.g. ["Large amount", "Odd hour", "New device"]
    default: []
  },
  isolationScore: {
    type: Number,        // Raw isolation forest anomaly score
    default: 0
  },

  // ── Decision ────────────────────────────────────────────
  status: {
    type: String,
    enum: ['SAFE', 'REVIEW', 'FRAUD'],
    default: 'SAFE'
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  reviewNote: {
    type: String,
    default: ''
  },
  resolvedAt: {
    type: Date,
    default: null
  }
});

// Index for fast queries
TransactionSchema.index({ createdAt: -1 });
TransactionSchema.index({ status: 1 });
TransactionSchema.index({ upiId: 1 });

module.exports = mongoose.model('Transaction', TransactionSchema);