import { Telegraf } from 'telegraf';
import * as logger from './logger.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function startPayload(ctx) {
  if (ctx.startPayload !== undefined && ctx.startPayload !== null) {
    return String(ctx.startPayload).trim();
  }
  const text = String(ctx.message?.text ?? '');
  const match = text.match(/^\/start(?:@\w+)?\s+([\s\S]*)$/);
  return match ? match[1].trim() : '';
}

export function createDelivery(botToken, initialUserChatId, bot = new Telegraf(botToken), botStartSecret = null) {
  let userChatId = initialUserChatId ?? null;

  bot.start((ctx) => {
    const senderId = ctx.chat?.id;
    if (userChatId !== null) {
      return ctx.reply(`Destinatário já configurado. Seu ID: ${senderId ?? 'desconhecido'}. As notificações não foram alteradas.`);
    }
    if (botStartSecret && startPayload(ctx) !== botStartSecret) {
      return ctx.reply('Segredo inválido. O destinatário não foi alterado.');
    }
    if (senderId === undefined || senderId === null) {
      return ctx.reply('Não foi possível identificar seu chat ID.');
    }
    userChatId = senderId;
    return ctx.reply(`Seu chat ID: ${userChatId}. Copie para USER_CHAT_ID no .env e reinicie.`);
  });

  const queue = [];
  let draining = false;

  async function drain() {
    if (draining) return;
    draining = true;
    try {
      while (queue.length) {
        const text = queue.shift();
        try {
          await bot.telegram.sendMessage(userChatId, text, { parse_mode: 'HTML' });
          logger.info(`Notificação enviada ao usuário ${userChatId}.`);
        } catch (err) {
          logger.error(`Falha ao enviar notificação: ${err.message}`);
        }
        if (queue.length) await sleep(1000);
      }
    } finally {
      draining = false;
    }
  }

  return {
    async start() {
      await bot.launch();
      logger.info('Bot iniciado e aguardando comandos.');
    },
    sendToUser(text) {
      if (userChatId === null) {
        logger.warn('USER_CHAT_ID não definido; notificação ignorada. Envie /start ao bot para capturar o ID.');
        return;
      }
      queue.push(text);
      drain().catch((err) => logger.error(`Erro no envio de notificações: ${err.message}`));
    },
    async stop(signal) {
      bot.stop(signal ?? 'SIGINT');
    },
  };
}
