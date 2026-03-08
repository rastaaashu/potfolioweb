const supabase = require('../config/supabase');

/**
 * Live visitor tracking via Socket.io.
 *
 * Events handled:
 *   visitor:join   – client announces presence (upserts into live_visitors)
 *   visitor:page   – client navigates to a new page
 *   disconnect     – client leaves (row removed, count re-broadcast)
 *
 * Broadcasts:
 *   visitors:count – { count: Number } sent to every connected client
 *
 * @param {import('socket.io').Server} io
 */
module.exports = function visitorSocket(io) {
  /**
   * Broadcast the current live-visitor count to all connected clients.
   */
  async function broadcastCount() {
    try {
      const { count, error } = await supabase
        .from('live_visitors')
        .select('*', { count: 'exact', head: true });

      if (!error) {
        io.emit('visitors:count', { count: count ?? 0 });
      }
    } catch (err) {
      console.error('[visitorSocket] broadcastCount error:', err.message);
    }
  }

  io.on('connection', (socket) => {
    // ----- visitor:join -----
    socket.on('visitor:join', async (payload = {}) => {
      const { sessionId, page = '/', referrer = null, userAgent = null } = payload;

      if (!sessionId) return;

      try {
        await supabase.from('live_visitors').upsert(
          {
            socket_id: socket.id,
            session_id: sessionId,
            current_page: page,
            referrer,
            user_agent: userAgent,
            connected_at: new Date().toISOString(),
          },
          { onConflict: 'socket_id' }
        );

        await broadcastCount();
      } catch (err) {
        console.error('[visitorSocket] visitor:join error:', err.message);
      }
    });

    // ----- visitor:page -----
    socket.on('visitor:page', async (payload = {}) => {
      const { page } = payload;

      if (!page) return;

      try {
        await supabase
          .from('live_visitors')
          .update({ current_page: page })
          .eq('socket_id', socket.id);
      } catch (err) {
        console.error('[visitorSocket] visitor:page error:', err.message);
      }
    });

    // ----- disconnect -----
    socket.on('disconnect', async () => {
      try {
        await supabase
          .from('live_visitors')
          .delete()
          .eq('socket_id', socket.id);

        await broadcastCount();
      } catch (err) {
        console.error('[visitorSocket] disconnect error:', err.message);
      }
    });
  });
};
