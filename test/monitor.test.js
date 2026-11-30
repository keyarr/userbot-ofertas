import test from 'node:test';
import assert from 'node:assert/strict';
import { startMonitor } from '../src/monitor.js';

function makeClient(entity) {
  const state = { inputs: [], listeners: [], removed: [] };
  const client = {
    async getEntity(input) {
      state.inputs.push(input);
      return entity;
    },
    addEventHandler(handler, builder) {
      state.listeners.push({ handler, builder });
    },
    removeEventHandler(handler, builder) {
      state.removed.push({ handler, builder });
    },
  };
  return { client, state };
}

const config = {
  caseSensitive: false,
  keywords: ['RTX 3050'],
  chats: [{ key: '1234567890', input: '-1001234567890' }],
};

function event(chatId, id, message, out = false) {
  return { chatId, message: { out, id, message } };
}

test('monitor filtra eventos, deduplica e monta link t.me/c', async () => {
  const { client, state } = makeClient({ id: 1234567890n, username: null, title: 'Ofertas' });
  const sent = [];
  const delivery = { sendToUser: (msg) => sent.push(msg) };
  const monitor = await startMonitor({ client, config, delivery });

  assert.equal(monitor.chatsCount, 1);
  assert.deepEqual(state.inputs, ['-1001234567890']);
  assert.equal(state.listeners.length, 1);
  const { handler } = state.listeners[0];

  await handler(event(1234567890n, 1, 'RTX 3050', true));
  await handler(event(999n, 2, 'RTX 3050'));
  await handler(event(1234567890n, 3, 'GTX 1660'));
  assert.equal(sent.length, 0);

  await handler(event(1234567890n, 4, 'RTX 3050 a R$ 1.999'));
  assert.equal(sent.length, 1);
  assert.match(sent[0], /https:\/\/t\.me\/c\/1234567890\/4/);
  assert.match(sent[0], /Palavra-chave: RTX 3050/);

  await handler(event('1234567890', 4, 'RTX 3050'));
  assert.equal(sent.length, 1);

  monitor.stop();
  assert.equal(state.removed.length, 1);
});

test('monitor usa link por username quando o chat tem username', async () => {
  const { client, state } = makeClient({ id: 1234567890n, username: 'ofertasbr', title: 'Ofertas' });
  const sent = [];
  await startMonitor({ client, config, delivery: { sendToUser: (msg) => sent.push(msg) } });
  const { handler } = state.listeners[0];

  await handler(event(1234567890n, 5, 'RTX 3050'));
  assert.equal(sent.length, 1);
  assert.match(sent[0], /https:\/\/t\.me\/ofertasbr\/5/);
});
