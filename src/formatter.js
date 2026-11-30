export function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatNotification({ groupName, keyword, text, link }) {
  const lines = [
    '<b>Oferta encontrada</b>',
    `Grupo: ${escapeHtml(groupName)}`,
    `Palavra-chave: ${escapeHtml(keyword)}`,
    `Mensagem: ${escapeHtml(text)}`,
  ];

  if (link) {
    lines.push(`<a href="${escapeHtml(link)}">Abrir mensagem</a>`);
  } else {
    lines.push('(link indisponível)');
  }

  return lines.join('\n');
}
