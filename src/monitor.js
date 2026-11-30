import { NewMessage } from 'telegram/events/index.js';
import { normalizeChatKey, findMatchingKeyword } from './config.js';
import { buildMessageLink } from './link.js';
import { formatNotification } from './formatter.js';
import * as logger from './logger.js';

const DEDUPE_CAP = 5000;

export async function startMonitor({ client, config, delivery }) {
  const chats = new Map();

  for (const entry of config.chats) {
    try {
      const entity = await client.getEntity(entry.input);
      const key = normalizeChatKey(entity.id);
      chats.set(key, {
        username: entity.username ?? null,
        title: entity.title ?? null,
      });
      logger.info(`Chat resolvido: ${entry.input} -> ${key}`);
    } catch (err) {
      logger.warn(`Não foi possível resolver o chat ${entry.input}: ${err.message}`);
    }
  }

  const seen = new Set();
  const eventBuilder = new NewMessage({ incoming: true });

  const handler = async (event) => {
    try {
      if (event.message.out) return;

      const key = normalizeChatKey(event.chatId);
      const chat = chats.get(key);
      if (!chat) return;

      const text = event.message.message ?? '';
      const keyword = findMatchingKeyword(text, config.keywords, config.caseSensitive);
      if (!keyword) return;

      const dedupeKey = `${key}:${String(event.message.id)}`;
      if (seen.has(dedupeKey)) return;
      seen.add(dedupeKey);
      if (seen.size > DEDUPE_CAP) {
        seen.delete(seen.values().next().value);
      }

      const link = buildMessageLink({
        chatKey: key,
        username: chat.username,
        messageId: event.message.id,
      });
      const notification = formatNotification({
        groupName: chat.title ?? key,
        keyword,
        text,
        link,
      });

      delivery.sendToUser(notification);
    } catch (err) {
      logger.error(`Erro ao processar mensagem: ${err.message}`);
    }
  };

  client.addEventHandler(handler, eventBuilder);
  logger.info(`${chats.size} chat(s) resolvido(s); ${config.keywords.length} palavra(s)-chave ativa(s).`);

  return {
    chatsCount: chats.size,
    stop() {
      if (typeof client.removeEventHandler === 'function') {
        client.removeEventHandler(handler, eventBuilder);
      }
    },
  };
}
