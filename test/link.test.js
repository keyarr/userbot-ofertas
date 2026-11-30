import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMessageLink } from '../src/link.js';

test('gera link via username quando disponível', () => {
  assert.equal(
    buildMessageLink({ chatKey: '@ofertasbr', username: 'ofertasbr', messageId: 123 }),
    'https://t.me/ofertasbr/123',
  );
});

test('gera link t.me/c para supergroup com ID negativo ou positivo', () => {
  assert.equal(
    buildMessageLink({ chatKey: '-1001234567890', username: null, messageId: 456 }),
    'https://t.me/c/1234567890/456',
  );
  assert.equal(
    buildMessageLink({ chatKey: '1234567890', username: null, messageId: 456 }),
    'https://t.me/c/1234567890/456',
  );
});

test('retorna null para chaves não numéricas', () => {
  assert.equal(buildMessageLink({ chatKey: '-123456789', username: null, messageId: 1 }), null);
  assert.equal(buildMessageLink({ chatKey: '@ofertasbr', username: null, messageId: 1 }), null);
});
