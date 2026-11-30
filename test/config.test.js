import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeKeywords, normalizeChatKey, findMatchingKeyword } from '../src/config.js';

test('normalizeKeywords remove espaços, descarta vazios e deduplica', () => {
  assert.deepEqual(
    normalizeKeywords(['  RTX 3050 ', '', 'RX 7800 XT', 'RTX 3050', '   ']),
    ['RTX 3050', 'RX 7800 XT'],
  );
});

test('findMatchingKeyword encontra substring e ignora maiúsculas por padrão', () => {
  const keywords = ['RTX 3050'];
  assert.equal(findMatchingKeyword('RTX 3050 a R$ 1.999', keywords), 'RTX 3050');
  assert.equal(findMatchingKeyword('rtx 3050 a R$ 1.999', keywords), 'RTX 3050');
});

test('findMatchingKeyword respeita caseSensitive', () => {
  assert.equal(findMatchingKeyword('rtx 3050', ['RTX 3050'], true), null);
  assert.equal(findMatchingKeyword('RTX 3050', ['RTX 3050'], true), 'RTX 3050');
});

test('findMatchingKeyword retorna null quando ausente', () => {
  assert.equal(findMatchingKeyword('GTX 1660', ['RTX 3050']), null);
  assert.equal(findMatchingKeyword('', ['RTX 3050']), null);
});

test('normalizeChatKey lida com IDs do Telegram, username, BigInt e dígitos', () => {
  assert.equal(normalizeChatKey('-1001234567890'), '1234567890');
  assert.equal(normalizeChatKey('@ofertasbr'), '@ofertasbr');
  assert.equal(normalizeChatKey(1234567890n), '1234567890');
  assert.equal(normalizeChatKey('1234567890'), '1234567890');
  assert.equal(normalizeChatKey('-123456789'), '-123456789');
});
