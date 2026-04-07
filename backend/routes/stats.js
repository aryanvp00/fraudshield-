// ============================================================
// FILE: backend/routes/stats.js
// Route: GET /api/stats — dashboard summary numbers
// ============================================================

const express     = require('express');
const router      = express.Router();
const Transaction = require('../models/Transaction');
const Flag        = require('../models/Flag');
const authGuard   = require('../middleware/authGuard');

router.get('/', authGuard, async (req, res) => {
  try {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const [total, fraudCount, reviewCount, safeCount, flags] = await Promise.all([
      Transaction.countDocuments({ createdAt: { $gte: startOfDay } }),
      Transaction.countDocuments({ status: 'FRAUD',  createdAt: { $gte: startOfDay } }),
      Transaction.countDocuments({ status: 'REVIEW', createdAt: { $gte: startOfDay } }),
      Transaction.countDocuments({ status: 'SAFE',   createdAt: { $gte: startOfDay } }),
      Flag.countDocuments({ resolved: false })
    ]);

    const detectionRate = total > 0
      ? (((total - fraudCount) / total) * 100).toFixed(1)
      : '0.0';

    // Average risk score today
    const avgRiskResult = await Transaction.aggregate([
      { $match: { createdAt: { $gte: startOfDay } } },
      { $group: { _id: null, avgRisk: { $avg: '$riskScore' } } }
    ]);
    const avgRisk = avgRiskResult[0]?.avgRisk?.toFixed(1) || '0.0';

    res.json({
      success: true,
      data: {
        totalToday:     total,
        fraudCount,
        reviewCount,
        safeCount,
        detectionRate:  parseFloat(detectionRate),
        avgRiskScore:   parseFloat(avgRisk),
        unresolvedFlags: flags
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;