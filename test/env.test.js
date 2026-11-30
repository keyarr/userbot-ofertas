import test from 'node:test';
import assert from 'node:assert/strict';
import { getEnv } from '../src/env.js';

const KEYS = [
  'TELEGRAM_API_ID',
  'TELEGRAM_API_HASH',
  'TELEGRAM_BOT_TOKEN',
  'USER_CHAT_ID',
  'SESSION_FILE',
  'TELEGRAM_SESSION',
  'BOT_START_SECRET',
];

function baseEnv(overrides = {}) {
  return {
    TELEGRAM_API_ID: '12345',
    TELEGRAM_API_HASH: 'hash',
    TELEGRAM_BOT_TOKEN: 'token',
    USER_CHAT_ID: '',
    ...overrides,
  };
}

function withEnv(values, fn) {
  const saved = Object.fromEntries(KEYS.map((key) => [key, process.env[key]]));
  try {
    for (const key of KEYS) delete process.env[key];
    for (const [key, value] of Object.entries(values)) {
      if (value !== undefined) process.env[key] = value;
    }
    return fn();
  } finally {
    for (const key of KEYS) {
      if (saved[key] === undefined) delete process.env[key];
      else process.env[key] = saved[key];
    }
  }
}

test('getEnv exige TELEGRAM_API_ID', () => {
  withEnv(baseEnv({ TELEGRAM_API_ID: undefined }), () => {
    assert.throws(() => getEnv(), /TELEGRAM_API_ID/);
  });
});

test('getEnv exige TELEGRAM_API_HASH não vazio', () => {
  withEnv(baseEnv({ TELEGRAM_API_HASH: '   ' }), () => {
    assert.throws(() => getEnv(), /TELEGRAM_API_HASH/);
  });
});

test('getEnv exige TELEGRAM_BOT_TOKEN não vazio', () => {
  withEnv(baseEnv({ TELEGRAM_BOT_TOKEN: '' }), () => {
    assert.throws(() => getEnv(), /TELEGRAM_BOT_TOKEN/);
  });
});

test('getEnv aceita USER_CHAT_ID em branco e retorna null', () => {
  withEnv(baseEnv(), () => {
    assert.doesNotThrow(() => getEnv());
    assert.equal(getEnv().userChatId, null);
  });
  withEnv(baseEnv({ USER_CHAT_ID: undefined }), () => {
    assert.equal(getEnv().userChatId, null);
  });
});

test('getEnv retorna botStartSecret nulo quando vazio', () => {
  withEnv(baseEnv(), () => {
    assert.equal(getEnv().botStartSecret, null);
  });
  withEnv(baseEnv({ BOT_START_SECRET: '  segredo  ' }), () => {
    assert.equal(getEnv().botStartSecret, 'segredo');
  });
});

test('getEnv preserva tipo do USER_CHAT_ID', () => {
  withEnv(baseEnv({ USER_CHAT_ID: '42' }), () => {
    assert.equal(getEnv().userChatId, 42);
  });
  withEnv(baseEnv({ USER_CHAT_ID: '9999999999999999999' }), () => {
    assert.equal(getEnv().userChatId, '9999999999999999999');
  });
});
