/* =====================================================================
   api/lead.js — вариант для Vercel (сайт как статика, без своего сервера)
   Vercel сам поднимает файлы из /api, адрес: https://ваш-домен/api/lead
   Переменные окружения: Project Settings → Environment Variables
     TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID
   ===================================================================== */
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false });

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body || '{}'); } catch { body = {}; }
  }
  body = body || {};

  const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const cut = (s, n) => String(s ?? '').trim().slice(0, n);
  const digits = (s) => String(s ?? '').replace(/\D/g, '');

  if (body.hp) return res.json({ ok: true });

  const name = cut(body.name, 80);
  const phone = cut(body.phone, 30);
  const consent = body.consent === true || body.consent === 'true';
  if (name.length < 2 || digits(phone).length < 10 || !consent) {
    return res.status(400).json({ ok: false, error: 'Проверьте имя, телефон и согласие' });
  }

  const date = /^\d{4}-\d{2}-\d{2}$/.test(body.date || '')
    ? body.date.split('-').reverse().join('.')
    : cut(body.date, 20);

  const text = [
    '🆕 <b>Новая заявка с сайта</b>', '',
    `🔧 <b>Услуга:</b> ${esc(body.repair || '—')}`,
    `📅 <b>Дата:</b> ${esc(date || '—')}`,
    `🕘 <b>Время:</b> ${esc(body.time || '—')}`,
    `👤 <b>Имя:</b> ${esc(name)}`,
    `📞 <b>Телефон:</b> <a href="tel:${esc(digits(phone))}">${esc(phone)}</a>`,
    body.comment ? `💬 <b>Комментарий:</b> ${esc(cut(body.comment, 600))}` : '',
    '', `🌐 ${esc(cut(body.page, 300) || '—')}`,
  ].filter(Boolean).join('\n');

  try {
    const r = await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: process.env.TELEGRAM_CHAT_ID,
        text,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
    });
    const data = await r.json();
    if (!data.ok) throw new Error(data.description || 'telegram error');
    return res.json({ ok: true });
  } catch (e) {
    console.error('telegram:', e.message);
    return res.status(502).json({ ok: false, error: 'Не удалось отправить заявку' });
  }
}
