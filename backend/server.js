// ============================================================
// FILE: backend/server.js
// FraudShield — UPI Real-Time Fraud Detection System
// Main Express Server
// ============================================================
console.log("🔥 SERVER FILE EXECUTING...");
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const http = require('http');
const { Server } = require('socket.io');

dotenv.config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: 'http://localhost:3000', methods: ['GET', 'POST'] }
});

// ── Middleware ──────────────────────────────────────────────
app.use(cors({ origin: 'http://localhost:3000' }));
app.use(express.json());

// ── Routes ──────────────────────────────────────────────────
const authRoutes         = require('./routes/auth');
const transactionRoutes  = require('./routes/transactions');
const statsRoutes        = require('./routes/stats');
const analyzeRoutes      = require('./routes/analyze');

app.use('/api/auth',         authRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/stats',        statsRoutes);
app.use('/api/analyze',      analyzeRoutes);

// ── Health Check ────────────────────────────────────────────
app.get('/', (req, res) => {
  res.json({ status: 'FraudShield API running', version: '1.0.0' });
});

// ── MongoDB Connection ───────────────────────────────────────
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('✅ MongoDB connected'))
  .catch(err => console.error('❌ MongoDB error:', err));

// ── WebSocket — Live Transaction Feed ────────────────────────
// Emit new transactions to all connected clients in real time
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  socket.on('disconnect', () => console.log('Client disconnected:', socket.id));
});

// Export io so routes can emit events
app.set('io', io);

// ── Start Server ─────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`🚀 FraudShield server running on port ${PORT}`);
});