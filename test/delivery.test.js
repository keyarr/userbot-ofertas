import test from 'node:test';
import assert from 'node:assert/strict';
import { createDelivery } from '../src/delivery.js';

const flush = () => new Promise((resolve) => setImmediate(resolve));

function makeBot() {
  const calls = { sends: [], replies: [], stopped: [], launches: 0 };
  let startHandler = null;
  const bot = {
    start(fn) { startHandler = fn; },
    async launch() { calls.launches++; },
    stop(signal) { calls.stopped.push(signal); },
    telegram: {
      async sendMessage(chatId, text, opts) {
        calls.sends.push({ chatId, text, opts });
      },
    },
  };
  return { bot, calls, getStartHandler: () => startHandler };
}

test('/start captura o chat ID e o usa como destinatário', async () => {
  const { bot, calls, getStartHandler } = makeBot();
  const delivery = createDelivery('fake-token', null, bot);
  const handler = getStartHandler();
  assert.equal(typeof handler, 'function');

  await handler({ chat: { id: 555 }, reply: async (msg) => calls.replies.push(msg) });
  assert.match(calls.replies[0], /Seu chat ID: 555/);

  delivery.sendToUser('notificacao');
  await flush();

  assert.equal(calls.sends.length, 1);
  assert.equal(calls.sends[0].chatId, 555);
  assert.equal(calls.sends[0].text, 'notificacao');
  assert.equal(calls.sends[0].opts.parse_mode, 'HTML');
});

test('sem destinatário, sendToUser avisa e não envia nem lança', async () => {
  const { bot, calls } = makeBot();
  const delivery = createDelivery('fake-token', null, bot);
  const warnings = [];
  const originalWarn = console.warn;
  console.warn = (...args) => warnings.push(args.join(' '));
  try {
    assert.doesNotThrow(() => delivery.sendToUser('notificacao'));
    await flush();
  } finally {
    console.warn = originalWarn;
  }

  assert.equal(calls.sends.length, 0);
  assert.ok(warnings.length > 0);
  assert.match(warnings[0], /USER_CHAT_ID/);
});

test('destinatário inicial é usado quando já configurado', async () => {
  const { bot, calls } = makeBot();
  const delivery = createDelivery('fake-token', 42, bot);
  delivery.sendToUser('oi');
  await flush();
  assert.equal(calls.sends[0].chatId, 42);
});

test('/start de terceiro não redireciona destinatário já configurado', async () => {
  const { bot, calls, getStartHandler } = makeBot();
  const delivery = createDelivery('fake-token', 42, bot);

  await getStartHandler()({ chat: { id: 999 }, reply: async (msg) => calls.replies.push(msg) });
  delivery.sendToUser('notificacao');
  await flush();

  assert.equal(calls.sends.length, 1);
  assert.equal(calls.sends[0].chatId, 42);
  assert.match(calls.replies[0], /999/);
  assert.match(calls.replies[0], /não foram alteradas/);
});

test('segundo /start não substitui o primeiro destinatário capturado', async () => {
  const { bot, calls, getStartHandler } = makeBot();
  const delivery = createDelivery('fake-token', null, bot);
  const handler = getStartHandler();

  await handler({ chat: { id: 111 }, reply: async (msg) => calls.replies.push(msg) });
  await handler({ chat: { id: 222 }, reply: async (msg) => calls.replies.push(msg) });
  delivery.sendToUser('notificacao');
  await flush();

  assert.equal(calls.sends.length, 1);
  assert.equal(calls.sends[0].chatId, 111);
  assert.match(calls.replies[1], /já configurado/);
});

test('BOT_START_SECRET rejeita payload errado e aceita o correto travando o destinatário', async () => {
  const { bot, calls, getStartHandler } = makeBot();
  const delivery = createDelivery('fake-token', null, bot, 'segredo');
  const handler = getStartHandler();
  const reply = async (msg) => calls.replies.push(msg);

  await handler({ chat: { id: 333 }, startPayload: 'errado', reply });
  assert.match(calls.replies[0], /Segredo inválido/);
  delivery.sendToUser('notificacao');
  await flush();
  assert.equal(calls.sends.length, 0);

  await handler({ chat: { id: 444 }, startPayload: 'segredo', reply });
  await handler({ chat: { id: 555 }, startPayload: 'segredo', reply });
  delivery.sendToUser('notificacao');
  await flush();

  assert.equal(calls.sends.length, 1);
  assert.equal(calls.sends[0].chatId, 444);
  assert.match(calls.replies.at(-1), /já configurado/);
});

test('BOT_START_SECRET também é lido de ctx.message.text', async () => {
  const { bot, calls, getStartHandler } = makeBot();
  const delivery = createDelivery('fake-token', null, bot, 'segredo');

  await getStartHandler()({
    chat: { id: 777 },
    message: { text: '/start segredo' },
    reply: async (msg) => calls.replies.push(msg),
  });
  delivery.sendToUser('notificacao');
  await flush();

  assert.equal(calls.sends.length, 1);
  assert.equal(calls.sends[0].chatId, 777);
});

test('stop usa SIGINT por padrão e repassa o sinal informado', async () => {
  const { bot, calls } = makeBot();
  const delivery = createDelivery('fake-token', 42, bot);
  await delivery.stop();
  await delivery.stop('SIGTERM');
  assert.deepEqual(calls.stopped, ['SIGINT', 'SIGTERM']);
});
