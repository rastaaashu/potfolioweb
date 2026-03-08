const { Server } = require('socket.io');
const visitorSocket = require('./visitorSocket');
const notifySocket = require('./notifySocket');

/**
 * Initialise Socket.io on the given HTTP server.
 *
 * @param {import('http').Server} httpServer
 * @param {object} env - Parsed environment variables
 * @returns {import('socket.io').Server} io
 */
function initSocket(httpServer, env) {
  const io = new Server(httpServer, {
    cors: {
      origin: env.FRONTEND_URL || 'http://localhost:5173',
      credentials: true,
    },
    pingInterval: 25000,
    pingTimeout: 20000,
  });

  // Attach namespace handlers
  visitorSocket(io);
  notifySocket(io);

  console.log('[Socket.io] WebSocket server initialised');

  return io;
}

module.exports = { initSocket };
