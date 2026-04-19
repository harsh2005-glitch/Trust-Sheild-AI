require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const connectDB = require('./config/db');
const authRoutes      = require('./routes/authRoutes');
const callRoutes      = require('./routes/callRoutes');
const textRoutes      = require('./routes/textRoutes');
const deepfakeRoutes  = require('./routes/deepfakeRoutes');
const kycRoutes       = require('./routes/kycRoutes');
const payshieldRoutes = require('./routes/payshieldRoutes');
const socialGuardRoutes = require('./routes/socialGuardRoutes');

const socketHandler = require('./socket/socketHandler');

// Connect to MongoDB
connectDB();

const app = express();
const httpServer = http.createServer(app);

// Socket.IO setup with CORS
const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// Attach io instance to app so controllers can access it
app.set('io', io);

// Initialize socket handler
socketHandler(io);

// Middleware
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  })
);
// Middleware — raise limit to 50mb for audio base64 payloads (DeepFake Shield)
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Routes
app.use('/api/auth',        authRoutes);
app.use('/api/calls',      callRoutes);
app.use('/api/text',       textRoutes);
app.use('/api/deepfake',   deepfakeRoutes);
app.use('/api/kyc',        kycRoutes);
app.use('/api/payshield',  payshieldRoutes);
app.use('/api/socialguard', socialGuardRoutes);


// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: `Route ${req.originalUrl} not found` });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('❌ Unhandled error:', err.stack);
  res.status(500).json({ message: 'Internal server error' });
});

const PORT = process.env.PORT || 5000;
httpServer.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📡 Socket.IO ready`);
});
