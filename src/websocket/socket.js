let _io = null;

function initializeSocket(server) {
  _io = require('socket.io')(server, {
    cors: { origin: '*' },
  });

  _io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);

    socket.on('join-facility', (facilityId) => {
      socket.join(`facility-${facilityId}`);
    });

    socket.on('leave-facility', (facilityId) => {
      socket.leave(`facility-${facilityId}`);
    });

    socket.on('disconnect', () => {
      console.log('Client disconnected:', socket.id);
    });
  });

  return _io;
}

function emitSpaceUpdate(facilityId, spaceId, status, data = {}) {
  if (_io) {
    _io.to(`facility-${facilityId}`).emit('space-updated', {
      spaceId,
      status,
      timestamp: Date.now(),
      ...data,
    });
  }
}

function emitFacilityUpdate(facilityId, data = {}) {
  if (_io) {
    _io.to(`facility-${facilityId}`).emit('facility-updated', {
      facilityId,
      timestamp: Date.now(),
      ...data,
    });
  }
}

module.exports = {
  initializeSocket,
  emitSpaceUpdate,
  emitFacilityUpdate,
};
