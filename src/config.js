import { readFileSync } from 'node:fs';

export function normalizeKeywords(list) {
  const seen = new Set();
  const result = [];
  for (const item of list) {
    const value = String(item).trim();
    if (!value || seen.has(value)) continue;
    seen.add(value);
    result.push(value);
  }
  return result;
}

export function normalizeChatKey(value) {
  if (value === null || value === undefined) return null;
  const raw = String(value).trim();
  if (raw === '') return null;
  if (raw.startsWith('@')) return raw;

  const telegramPrefix = raw.match(/^-100(\d+)$/);
  if (telegramPrefix) return telegramPrefix[1];

  if (/^-?\d+$/.test(raw)) return raw;
  return raw;
}

export function findMatchingKeyword(text, keywords, caseSensitive = false) {
  if (!text) return null;
  const haystack = caseSensitive ? text : text.toLowerCase();
  for (const keyword of keywords) {
    const needle = caseSensitive ? keyword : keyword.toLowerCase();
    if (haystack.includes(needle)) return keyword;
  }
  return null;
}

export function loadConfig(path = 'config.json') {
  let raw;
  try {
    raw = readFileSync(path, 'utf8');
  } catch (err) {
    if (err.code === 'ENOENT') {
      throw new Error(`Arquivo ${path} não encontrado. Copie config.example.json para ${path} e preencha seus valores.`);
    }
    throw err;
  }

  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error(`Arquivo ${path} contém JSON inválido.`);
  }

  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error(`Arquivo ${path} deve conter um objeto JSON.`);
  }
  if (!Array.isArray(data.keywords)) {
    throw new Error(`Propriedade "keywords" em ${path} deve ser um array.`);
  }
  if (!Array.isArray(data.chats)) {
    throw new Error(`Propriedade "chats" em ${path} deve ser um array.`);
  }

  const chats = data.chats.map((input) => {
    const key = normalizeChatKey(input);
    if (key === null) {
      throw new Error(`Chat inválido em ${path}: ${JSON.stringify(input)}.`);
    }
    return { key, input: String(input) };
  });

  return {
    caseSensitive: data.caseSensitive === true,
    keywords: normalizeKeywords(data.keywords),
    chats,
  };
}
