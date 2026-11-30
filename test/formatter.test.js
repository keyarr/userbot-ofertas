import test from 'node:test';
import assert from 'node:assert/strict';
import { escapeHtml, formatNotification } from '../src/formatter.js';

test('escapeHtml escapa <, > e &', () => {
  assert.equal(escapeHtml('a<b>&c'), 'a&lt;b&gt;&amp;c');
});

test('escapeHtml escapa aspas duplas e simples', () => {
  assert.equal(escapeHtml('"x" e \'y\''), '&quot;x&quot; e &#39;y&#39;');
});

test('formatNotification escapa aspas no texto e no href', () => {
  const out = formatNotification({
    groupName: 'Grupo',
    keyword: 'RTX',
    text: 'a"b\'c',
    link: 'https://t.me/x/1"\'',
  });
  assert.match(out, /a&quot;b&#39;c/);
  assert.match(out, /href="https:\/\/t\.me\/x\/1&quot;&#39;"/);
  assert.doesNotMatch(out, /1"'/);
});

test('formatNotification escapa o texto da mensagem', () => {
  const out = formatNotification({ groupName: 'Grupo', keyword: 'RTX', text: '<b>&', link: null });
  assert.match(out, /&lt;b&gt;&amp;/);
  assert.doesNotMatch(out, /<b>&/);
});

test('formatNotification inclui o link quando fornecido', () => {
  const out = formatNotification({
    groupName: 'Grupo',
    keyword: 'RTX',
    text: 'oi',
    link: 'https://t.me/x/1',
  });
  assert.match(out, /Oferta encontrada/);
  assert.match(out, /Grupo: Grupo/);
  assert.match(out, /Palavra-chave: RTX/);
  assert.match(out, /Mensagem: oi/);
  assert.match(out, /<a href="https:\/\/t\.me\/x\/1">Abrir mensagem<\/a>/);
});

test('formatNotification indica link indisponível quando não há link', () => {
  const out = formatNotification({ groupName: 'Grupo', keyword: 'RTX', text: 'oi', link: null });
  assert.match(out, /\(link indisponível\)/);
});
