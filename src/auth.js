import { readFileSync, writeFileSync } from 'node:fs';
import { stdin as input, stdout as output } from 'node:process';
import readline from 'node:readline/promises';
import { TelegramClient } from 'telegram';
import { StringSession } from 'telegram/sessions/index.js';
import * as logger from './logger.js';

function readSessionFile(path) {
  try {
    return readFileSync(path, 'utf8').trim();
  } catch (err) {
    if (err.code === 'ENOENT') return '';
    throw err;
  }
}

export function createClient(env) {
  const session = env.sessionString ?? readSessionFile(env.sessionFile);
  return new TelegramClient(new StringSession(session), env.apiId, env.apiHash, {
    connectionRetries: 5,
  });
}

export async function authenticate(client, env) {
  let rl = null;
  const prompt = async (question) => {
    if (!rl) rl = readline.createInterface({ input, output });
    return rl.question(`${question} `);
  };

  try {
    await client.start({
      phoneNumber: async () => prompt('Telefone (com +55):'),
      password: async () => prompt('Senha 2FA:'),
      phoneCode: async () => prompt('Código recebido:'),
      onError: (err) => logger.error(`Erro de autenticação: ${err.message}`),
    });
  } finally {
    if (rl) rl.close();
  }

  if (!env.sessionString) {
    writeFileSync(env.sessionFile, client.session.save(), { mode: 0o600 });
    logger.info(`Sessão salva em ${env.sessionFile}.`);
  }

  logger.info('Cliente de usuário autenticado.');
}
