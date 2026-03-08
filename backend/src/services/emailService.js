/**
 * Email service via Resend API for RastamanOS Express backend.
 */

const { Resend } = require('resend');
const config = require('../config/env');

const resend = new Resend(config.RESEND_API_KEY);

const FROM_EMAIL = config.FROM_EMAIL || 'noreply@rastamanos.dev';
const ADMIN_EMAIL = config.ADMIN_EMAIL;

/**
 * Send notification to admin about a new contact form submission.
 * @param {{ name: string, email: string, subject?: string, message: string }} submission
 */
const sendContactNotification = async (submission) => {
  const { name, email, subject, message } = submission;

  const { data, error } = await resend.emails.send({
    from: FROM_EMAIL,
    to: ADMIN_EMAIL,
    subject: `New Contact: ${subject || 'No subject'}`,
    html: `
      <h2>New Contact Form Submission</h2>
      <p><strong>Name:</strong> ${name}</p>
      <p><strong>Email:</strong> ${email}</p>
      ${subject ? `<p><strong>Subject:</strong> ${subject}</p>` : ''}
      <p><strong>Message:</strong></p>
      <p>${message.replace(/\n/g, '<br>')}</p>
      <hr>
      <p style="color: #666; font-size: 12px;">Sent from RastamanOS Portfolio</p>
    `,
  });

  if (error) throw error;
  return data;
};

/**
 * Send an optional welcome/acknowledgement email to the person who submitted the form.
 * @param {string} email - Recipient email
 */
const sendWelcomeEmail = async (email) => {
  const { data, error } = await resend.emails.send({
    from: FROM_EMAIL,
    to: email,
    subject: 'Thanks for reaching out!',
    html: `
      <h2>Thanks for your message!</h2>
      <p>I've received your submission and will get back to you as soon as possible.</p>
      <p>In the meantime, feel free to check out my latest projects on the site.</p>
      <br>
      <p>Best,<br>RastamanOS</p>
    `,
  });

  if (error) throw error;
  return data;
};

module.exports = {
  sendContactNotification,
  sendWelcomeEmail,
};
