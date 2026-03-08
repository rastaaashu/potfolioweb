/**
 * Telegram Bot API integration for RastamanOS Express backend.
 */

const config = require('../config/env');

const BOT_TOKEN = config.TELEGRAM_BOT_TOKEN;
const CHANNEL_ID = config.TELEGRAM_CHANNEL_ID;
const ADMIN_CHAT_ID = config.TELEGRAM_ADMIN_CHAT_ID;

const BASE_URL = `https://api.telegram.org/bot${BOT_TOKEN}`;

/**
 * Make a request to the Telegram Bot API.
 * @param {string} method - API method name
 * @param {object} params - Request body parameters
 */
const callApi = async (method, params = {}) => {
  const res = await fetch(`${BASE_URL}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const data = await res.json();

  if (!data.ok) {
    throw new Error(`Telegram API error: ${data.description || 'Unknown error'}`);
  }

  return data.result;
};

/**
 * Fetch recent posts from the configured Telegram channel.
 * Uses getUpdates with the channel, then falls back to channel history if available.
 */
const getChannelPosts = async () => {
  // getChat gives channel info; we use getHistory-style approach via getUpdates
  // For public channels, we can forward or use getChatHistory (not in Bot API).
  // Best approach: use getUpdates or store posts via webhook.
  // Here we fetch the latest messages the bot can see in the channel.
  const messages = await callApi('getUpdates', {
    allowed_updates: ['channel_post'],
    limit: 20,
  });

  // Filter for our channel only
  const channelPosts = messages
    .filter((update) => update.channel_post && String(update.channel_post.chat.id) === String(CHANNEL_ID))
    .map((update) => update.channel_post);

  return channelPosts;
};

/**
 * Send a notification message to the admin's personal chat.
 * @param {string} message - Text message to send (supports Markdown)
 */
const sendNotification = async (message) => {
  return callApi('sendMessage', {
    chat_id: ADMIN_CHAT_ID,
    text: message,
    parse_mode: 'Markdown',
  });
};

module.exports = {
  getChannelPosts,
  sendNotification,
};
