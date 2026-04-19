/**
 * Socket.IO handler for real-time supervisor alerts.
 * 
 * Rooms:
 *   - "supervisors" — all admin users join this room to receive live scam alerts
 *   - agent-{userId} — individual agent socket room
 */

const socketHandler = (io) => {
  io.on('connection', (socket) => {
    console.log(`🔌 Socket connected: ${socket.id}`);

    // Client sends { role: 'admin' | 'agent', userId, name } on connect
    socket.on('join', (data) => {
      const { role, userId, name } = data;

      if (role === 'admin') {
        socket.join('supervisors');
        console.log(`👨‍💼 Admin "${name}" joined supervisors room`);
      } else if (role === 'agent') {
        socket.join(`agent-${userId}`);
        console.log(`🧑 Agent "${name}" joined their room`);
      }
    });

    socket.on('disconnect', () => {
      console.log(`🔌 Socket disconnected: ${socket.id}`);
    });
  });

  // Expose emit helper so controllers can use it
  io.emitScamAlert = (alertData) => {
    io.to('supervisors').emit('scam_alert', alertData);
  };

  io.emitAnalysisResult = (userId, resultData) => {
    io.to(`agent-${userId}`).emit('analysis_result', resultData);
  };
};

module.exports = socketHandler;
