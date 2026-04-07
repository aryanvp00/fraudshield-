// ============================================================
// FILE: backend/routes/transactions.js
// Routes for UPI transaction CRUD + real-time emit
// ============================================================

const express     = require('express');
const router      = express.Router();
const Transaction = require('../models/Transaction');
const Flag        = require('../models/Flag');
const authGuard   = require('../../../authGuard');
const { scoreTransaction } = require('../ml/isolationEngine');

// ── GET all transactions (paginated) ────────────────────────
router.get('/', authGuard, async (req, res) => {
  try {
    const page   = parseInt(req.query.page) || 1;
    const limit  = parseInt(req.query.limit) || 20;
    const status = req.query.status;  // optional filter

    const filter = status ? { status } : {};

    const total = await Transaction.countDocuments(filter);
    const txns  = await Transaction.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.json({ success: true, data: txns, total, page, pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── POST new transaction (log + auto-score) ──────────────────
router.post('/', authGuard, async (req, res) => {
  try {
    const txnData = req.body;

    // Auto-score using Isolation Forest engine
    const { riskScore, verdict, riskFactors, isolationScore } = scoreTransaction(txnData);

    const txn = new Transaction({
      ...txnData,
      riskScore,
      riskFactors,
      isolationScore,
      status: verdict
    });

    await txn.save();

    // If fraud, create a flag alert
    if (verdict === 'FRAUD') {
      await Flag.create({
        transactionId: txn._id,
        txnId: txn.txnId,
        reason: riskFactors[0] || 'High anomaly score',
        severity: riskScore >= 90 ? 'critical' : 'high',
        flaggedBy: 'system'
      });
    }

    // Emit to all connected dashboard clients via WebSocket
    const io = req.app.get('io');
    if (io) io.emit('new_transaction', txn);

    res.status(201).json({ success: true, data: txn });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── PATCH update transaction status (analyst decision) ───────
router.patch('/:id', authGuard, async (req, res) => {
  try {
    const { status, reviewNote } = req.body;

    const txn = await Transaction.findByIdAndUpdate(
      req.params.id,
      {
        status,
        reviewNote: reviewNote || '',
        reviewedBy: req.user.id,
        resolvedAt: new Date()
      },
      { new: true }
    );

    if (!txn) return res.status(404).json({ success: false, message: 'Transaction not found' });

    res.json({ success: true, data: txn });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ── GET single transaction ───────────────────────────────────
router.get('/:id', authGuard, async (req, res) => {
  try {
    const txn = await Transaction.findById(req.params.id);
    if (!txn) return res.status(404).json({ success: false, message: 'Not found' });
    res.json({ success: true, data: txn });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;