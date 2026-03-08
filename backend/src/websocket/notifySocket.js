const { createClient } = require('@supabase/supabase-js');

/**
 * Real-time notification channel via Socket.io.
 *
 * Admin sockets authenticate on connection by providing a Supabase access
 * token.  Authenticated sockets join the "admin" room and receive
 * 'notification' events pushed from server-side code.
 *
 * @param {import('socket.io').Server} io
 */
module.exports = function notifySocket(io) {
  const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_ANON_KEY
  );

  // ---- Admin authentication on connection ----
  io.on('connection', async (socket) => {
    const token =
      socket.handshake.auth?.token ||
      socket.handshake.headers?.authorization?.replace('Bearer ', '');

    if (token) {
      try {
        const { data, error } = await supabase.auth.getUser(token);

        if (!error && data.user) {
          socket.join('admin');
          socket.emit('admin:authenticated', { userId: data.user.id });
        }
      } catch (err) {
        console.error('[notifySocket] Admin auth error:', err.message);
      }
    }
  });

  /**
   * Push a notification to all admin sockets.
   *
   * @param {string} type  - Notification type (e.g. "contact", "analytics")
   * @param {object} data  - Arbitrary payload
   */
  function sendNotification(type, data) {
    io.to('admin').emit('notification', { type, data, timestamp: new Date().toISOString() });
  }

  // Expose helper so other modules can import it
  io.sendNotification = sendNotification;

  return { sendNotification };
};
