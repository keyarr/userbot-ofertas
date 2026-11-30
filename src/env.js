function required(name, value) {
  if (value === undefined || String(value).trim() === '') {
    throw new Error(`Variável obrigatória ausente ou vazia: ${name}. Preencha o arquivo .env (veja .env.example).`);
  }
  return String(value).trim();
}

function parseUserChatId(raw) {
  if (raw === undefined || String(raw).trim() === '') return null;
  const value = String(raw).trim();
  if (!/^-?\d+$/.test(value)) {
    throw new Error('USER_CHAT_ID deve ser um número inteiro (veja o ID retornado pelo bot no /start).');
  }
  const numeric = Number(value);
  return Number.isSafeInteger(numeric) ? numeric : value;
}

export function getEnv() {
  const apiIdRaw = required('TELEGRAM_API_ID', process.env.TELEGRAM_API_ID);
  const apiId = Number(apiIdRaw);
  if (!Number.isInteger(apiId)) {
    throw new Error('TELEGRAM_API_ID deve ser um número inteiro.');
  }

  return {
    apiId,
    apiHash: required('TELEGRAM_API_HASH', process.env.TELEGRAM_API_HASH),
    botToken: required('TELEGRAM_BOT_TOKEN', process.env.TELEGRAM_BOT_TOKEN),
    userChatId: parseUserChatId(process.env.USER_CHAT_ID),
    sessionFile: process.env.SESSION_FILE?.trim() || './session.txt',
    sessionString: process.env.TELEGRAM_SESSION?.trim() || null,
    botStartSecret: process.env.BOT_START_SECRET?.trim() || null,
  };
}
