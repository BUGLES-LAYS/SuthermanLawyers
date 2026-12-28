import https from 'node:https';

// Alerte dans un salon privé. Sans DISCORD_WEBHOOK_URL, rien n'est envoyé ; un échec ne bloque jamais le site.
export function alerte(message, variable = 'DISCORD_WEBHOOK_URL') {
  const url = process.env[variable];
  if (!url?.startsWith('https://discord.com/api/webhooks/')) return Promise.resolve(false);
  const data = JSON.stringify({ content: message.slice(0, 500), allowed_mentions: { parse: [] } });
  let done; const sent = new Promise(r => { done = r; });
  const q = https.request(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data), 'User-Agent': 'DiscordBot (sutherman, 1.0)' } }, r => {
    r.resume(); done(r.statusCode < 300);
    if (r.statusCode >= 300) console.error(`Alerte Discord : HTTP ${r.statusCode}`);
  });
  q.on('error', e => done(false) || console.error(`Alerte Discord : ${e.message}`));
  q.setTimeout(8000, () => q.destroy(new Error('délai dépassé'))); q.end(data);
  return sent;
}
