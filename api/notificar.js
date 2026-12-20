const webpush = require('web-push');

webpush.setVapidDetails(
  'mailto:loja@matolahouse.local',
  process.env.VAPID_PUBLIC,
  process.env.VAPID_PRIVATE
);

// Lê todas as variáveis cujo nome começa por SUBSCRICAO (SUBSCRICAO_1, SUBSCRICAO_2, ...)
function subscricoes() {
  return Object.keys(process.env)
    .filter((k) => k.startsWith('SUBSCRICAO'))
    .map((k) => { try { return JSON.parse(process.env[k]); } catch (e) { return null; } })
    .filter(Boolean);
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ erro: 'metodo' });

  const { titulo, corpo, numero, pedido } = req.body || {};
  if (!titulo || !corpo) return res.status(400).json({ erro: 'dados em falta' });

  const lista = subscricoes();
  if (!lista.length) return res.status(500).json({ erro: 'sem telemoveis registados' });

  let carga = JSON.stringify({ titulo, corpo, numero, pedido });
  if (carga.length > 3800) carga = JSON.stringify({ titulo, corpo, numero, pedido: { ...pedido, itens: [] } });

  const resultados = await Promise.allSettled(
    lista.map((s) => webpush.sendNotification(s, carga))
  );
  const enviados = resultados.filter((r) => r.status === 'fulfilled').length;
  if (enviados === 0) return res.status(500).json({ erro: 'notificacao nao enviada' });
  return res.status(200).json({ ok: true, enviados, total: lista.length });
};
