import 'dotenv/config';
import { getEnv } from './env.js';
import { loadConfig } from './config.js';
import { createClient, authenticate } from './auth.js';
import { createDelivery } from './delivery.js';
import { startMonitor } from './monitor.js';
import * as logger from './logger.js';

async function main() {
  const env = getEnv();
  const config = loadConfig();

  const client = createClient(env);
  await authenticate(client, env);

  const delivery = createDelivery(env.botToken, env.userChatId, undefined, env.botStartSecret);
  await delivery.start();

  const monitor = await startMonitor({ client, config, delivery });
  logger.info(`Monitoramento iniciado (${monitor.chatsCount} chat(s), ${config.keywords.length} palavra(s)-chave).`);

  let shuttingDown = false;
  const shutdown = async (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info(`Encerrando (${signal})...`);
    monitor.stop();
    try {
      await delivery.stop(signal);
      await client.disconnect();
    } catch (err) {
      logger.error(`Erro no encerramento: ${err.message}`);
      process.exitCode = 1;
      return;
    }
    process.exitCode = 0;
  };

  process.once('SIGINT', () => { shutdown('SIGINT'); });
  process.once('SIGTERM', () => { shutdown('SIGTERM'); });
}

main().catch((err) => {
  logger.error(err?.stack ?? String(err));
  process.exitCode = 1;
});
