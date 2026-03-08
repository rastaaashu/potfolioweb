const supabaseService = require('../services/supabaseService');
const emailService = require('../services/emailService');
const telegramService = require('../services/telegramService');
const { success, error } = require('../utils/response');

/**
 * POST /api/contact
 * Handle contact form submission: save to DB, send email, notify via Telegram.
 */
async function submit(req, res) {
  try {
    const { name, email: senderEmail, subject, message } = req.body;

    // Save contact submission to database
    const { data, error: dbError } = await supabaseService
      .from('contacts')
      .insert({ name, email: senderEmail, subject, message })
      .select()
      .single();

    if (dbError) {
      return error(res, 'Failed to save contact submission', 'DB_ERROR', 500);
    }

    // Send email notification (non-blocking)
    emailService.sendContactNotification({ name, email: senderEmail, subject, message }).catch((err) => {
      console.error('Email notification failed:', err.message);
    });

    // Send Telegram notification (non-blocking)
    telegramService.sendContactNotification({ name, email: senderEmail, subject, message }).catch((err) => {
      console.error('Telegram notification failed:', err.message);
    });

    return success(res, data, { message: 'Message sent successfully' }, 201);
  } catch (err) {
    return error(res, 'Failed to process contact submission', 'CONTACT_SUBMIT_ERROR', 500);
  }
}

module.exports = { submit };
