/* =====================================================================
   server/index.js — сайт + приём заявок с формы → Telegram
   ---------------------------------------------------------------------
   Запуск:  node server/index.js      (или npm start)
   Нужен только express. Node >= 18 (встроенный fetch).

   Сайт в этом репозитории лежит дважды: копии index.html/app.js в корне
   (без data/) и рабочая версия в landing_service_plan/. Сервер сам находит
   папку, где есть index.html И data/defaults.js, и раздаёт её.
   Переопределяется через WEB_ROOT.
   ===================================================================== */
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

/* ---------- мини-загрузчик .env (без зависимостей) ---------- */
function loadEnv(file) {
  try {
    const txt = fs.readFileSync(file, 'utf8');
    for (const line of txt.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
      if (!m) continue;
      const v = m[2].trim().replace(/^["']|["']$/g, '');
      if (!(m[1] in process.env)) process.env[m[1]] = v;
    }
  } catch { /* .env нет — берём из окружения */ }
}
loadEnv(path.join(ROOT, '.env'));

const PORT = Number(process.env.PORT || 8787);
const TG_TOKEN = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
const TG_CHAT = (process.env.TELEGRAM_CHAT_ID || '').trim();
const TG_THREAD = (process.env.TELEGRAM_THREAD_ID || '').trim();
const LEADS_FILE = path.resolve(ROOT, process.env.LEADS_FILE || 'data/leads.jsonl');
const ALLOWED_ORIGIN = (process.env.ALLOWED_ORIGIN || '').trim();

/* ---------- поиск папки сайта ---------- */
function isSiteDir(dir) {
  return (
    fs.existsSync(path.join(dir, 'index.html')) &&
    fs.existsSync(path.join(dir, 'data', 'defaults.js'))
  );
}

function findWebRoot() {
  if (process.env.WEB_ROOT) {
    const explicit = path.resolve(ROOT, process.env.WEB_ROOT);
    if (!isSiteDir(explicit)) {
      console.warn(`[warn] WEB_ROOT=${process.env.WEB_ROOT}: нет index.html или data/defaults.js`);
    }
    return explicit;
  }
  for (const dir of [ROOT, path.join(ROOT, 'landing_service_plan')]) {
    if (isSiteDir(dir)) return dir;
  }
  console.warn('[warn] не нашёл папку сайта (index.html + data/defaults.js) — раздаю корень');
  return ROOT;
}

const WEB_ROOT = findWebRoot();

if (!TG_TOKEN || !TG_CHAT) {
  console.warn('[warn] TELEGRAM_BOT_TOKEN или TELEGRAM_CHAT_ID не заданы — заявки будут только писаться в файл');
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', true);
app.use(express.json({ limit: '16kb' }));

/* ---------- CORS: только если фронтенд живёт на другом домене ---------- */
if (ALLOWED_ORIGIN) {
  app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', ALLOWED_ORIGIN);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
  });
}

/* ---------- антиспам: не чаще раза в 3 сек и не больше 8 заявок в час с IP ----------
   Мягкий лимит: живой человек, исправивший опечатку, не должен получать ошибку. */
const hits = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < 3600_000);
  if (list.length >= 8) return true;
  if (list.length && now - list[list.length - 1] < 3_000) return true;
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return false;
}

/* ---------- утилиты ---------- */
const esc = (v) => String(v ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

const cut = (s, n) => String(s ?? '').trim().slice(0, n);
const digits = (s) => String(s ?? '').replace(/\D/g, '');

function humanDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  if (!m) return cut(iso, 20);
  return `${m[3]}.${m[2]}.${m[1]}`;
}

function buildMessage(lead, meta) {
  const rows = [
    '🆕 <b>Новая заявка с сайта</b>',
    '',
    `🔧 <b>Услуга:</b> ${esc(lead.repair || '—')}`,
    `📅 <b>Дата:</b> ${esc(humanDate(lead.date) || '—')}`,
    `🕘 <b>Время:</b> ${esc(lead.time || '—')}`,
    `👤 <b>Имя:</b> ${esc(lead.name || '—')}`,
    `📞 <b>Телефон:</b> <a href="tel:${esc(digits(lead.phone))}">${esc(lead.phone || '—')}</a>`,
  ];
  if (lead.comment) rows.push(`💬 <b>Комментарий:</b> ${esc(cut(lead.comment, 600))}`);
  rows.push('', `🌐 ${esc(cut(lead.page, 300) || '—')}`, `🕒 ${esc(meta.when)} · IP ${esc(meta.ip)}`);
  return rows.join('\n');
}

async function sendToTelegram(text) {
  const url = `https://api.telegram.org/bot${TG_TOKEN}/sendMessage`;
  const body = {
    chat_id: TG_CHAT,
    text,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
  };
  if (TG_THREAD) body.message_thread_id = Number(TG_THREAD);

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(12_000),
      });
      const data = await res.json().catch(() => ({}));
      if (data.ok) return;
      if (attempt === 2) throw new Error(data.description || `HTTP ${res.status}`);
    } catch (e) {
      if (attempt === 2) throw e;
      await new Promise((r) => setTimeout(r, 600));
    }
  }
}

/* ---------- запрет раздачи служебных файлов ----------
   Если сайт раздаётся из корня репозитория, иначе .env и заявки
   окажутся доступны по прямой ссылке. */
const BLOCKED = [
  /^\/\.env/i,
  /^\/\.git/i,
  /^\/server(\/|$)/i,
  /^\/scripts(\/|$)/i,
  /^\/node_modules(\/|$)/i,
  /^\/data\/leads\.jsonl$/i,
  /^\/(package(-lock)?\.json|tsconfig\.json|vite\.config\.\w+|README.*\.md|JOURNAL\.md|\.gitignore)$/i,
];
app.use((req, res, next) => {
  if (BLOCKED.some((re) => re.test(req.path))) return res.status(404).type('text/plain').send('Not found');
  next();
});

/* ---------- приём заявки ---------- */
app.post('/api/lead', async (req, res) => {
  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.ip || 'unknown';
  const b = req.body || {};

  if (b.hp) return res.json({ ok: true }); // honeypot: бот попался, тихо игнорируем

  const lead = {
    repair: cut(b.repair, 120),
    date: cut(b.date, 10),
    time: cut(b.time, 10),
    name: cut(b.name, 80),
    phone: cut(b.phone, 30),
    comment: cut(b.comment, 600),
    consent: b.consent === true || b.consent === 'true',
    page: cut(b.page, 300),
    source: cut(b.source || 'landing', 30),
  };

  const errors = [];
  if (lead.name.length < 2) errors.push('Укажите имя');
  if (digits(lead.phone).length < 10) errors.push('Укажите корректный телефон');
  if (!lead.consent) errors.push('Нужно согласие на обработку данных');
  if (errors.length) return res.status(400).json({ ok: false, error: errors.join('. ') });

  if (rateLimited(ip)) {
    return res.status(429).json({ ok: false, error: 'Слишком много заявок подряд. Попробуйте через минуту.' });
  }

  const meta = {
    ip,
    when: new Date().toLocaleString('ru-RU', { timeZone: 'Asia/Yekaterinburg' }) + ' (Екб)',
  };

  // 1) сначала сохраняем локально — заявка не потеряется даже при сбое Telegram
  try {
    fs.mkdirSync(path.dirname(LEADS_FILE), { recursive: true });
    fs.appendFileSync(LEADS_FILE, JSON.stringify({ at: new Date().toISOString(), ...lead, ...meta }) + '\n');
  } catch (e) {
    console.error('[leads] не удалось записать файл:', e.message);
  }

  // 2) потом отправляем в Telegram
  try {
    if (TG_TOKEN && TG_CHAT) await sendToTelegram(buildMessage(lead, meta));
    return res.json({ ok: true });
  } catch (e) {
    console.error('[telegram] ошибка отправки:', e.message);
    return res.status(502).json({ ok: false, error: 'Не удалось доставить заявку, попробуйте позвонить' });
  }
});

app.get('/api/lead', (_req, res) => res.status(405).json({ ok: false, error: 'Только POST' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    telegram: Boolean(TG_TOKEN && TG_CHAT),
    webRoot: path.relative(ROOT, WEB_ROOT) || '.',
  });
});

/* ---------- статика сайта ---------- */
app.use(express.static(WEB_ROOT, { extensions: ['html'], maxAge: '1h', dotfiles: 'ignore' }));
app.get('*', (_req, res) => res.sendFile(path.join(WEB_ROOT, 'index.html')));

app.listen(PORT, () => {
  console.log(`Сайт: http://localhost:${PORT}`);
  console.log(`Папка сайта: ${path.relative(ROOT, WEB_ROOT) || '.'}`);
  console.log(`Приём заявок: POST /api/lead → Telegram ${TG_CHAT || '(не задан)'}`);
});
