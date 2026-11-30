import { normalizeChatKey } from './config.js';

export { normalizeChatKey };

export function buildMessageLink({ chatKey, username, messageId }) {
  if (username) {
    return `https://t.me/${username}/${messageId}`;
  }

  const key = normalizeChatKey(chatKey);
  if (key && /^\d+$/.test(key)) {
    return `https://t.me/c/${key}/${messageId}`;
  }

  return null;
}
