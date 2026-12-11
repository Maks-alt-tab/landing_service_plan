# Заявки с сайта → Telegram

Форма записи (`app.js`, `submitRequest`) отправляет JSON на `CFG.booking.endpoint`.
Этим PR добавляется приёмник, который перекладывает заявку в Telegram.

## Что меняется

| Файл | Что |
|---|---|
| `server/index.js` | **новый.** Express: раздаёт сайт + `POST /api/lead` → Telegram |
| `api/lead.js` | **новый.** То же для Vercel, если не хотите свой сервер |
| `app.js`, `landing_service_plan/app.js` | `endpoint` по умолчанию `/api/lead` |
| `package.json` | `start`/`dev` → `node server/index.js` (было `server/index.ts`, файла нет) |
| `.env.example` | переменные Telegram вместо `ADMIN_PASSWORD` |
| `.gitignore` | заявки и база не попадают в репозиторий |

## Запуск

```bash
cp .env.example .env     # вписать TELEGRAM_BOT_TOKEN и TELEGRAM_CHAT_ID
npm install
npm start                # http://localhost:8787
```

`/api/health` покажет, всё ли на месте:

```bash
curl -s http://localhost:8787/api/health
# {"ok":true,"telegram":true,"webRoot":"landing_service_plan"}
```

## Получение chat_id

Напишите боту любое сообщение, затем:

```bash
curl -s "https://api.telegram.org/bot<ТОКЕН>/getUpdates" | grep -o '"chat":{"id":[-0-9]*'
```

Для группы id начинается с `-100`, бот должен быть её админом. Для топика в супергруппе
добавьте `TELEGRAM_THREAD_ID`.

## Важно: сайт в репозитории лежит дважды

`index.html` подключает `data/defaults.js` и `data/presets/niibu-customs.js`.
В корне папки `data/` нет — корневая копия откроется ошибкой «Не найден пресет niibu-customs».
Рабочая версия — в `landing_service_plan/`.

Сервер сам находит папку, где есть `index.html` **и** `data/defaults.js`, и раздаёт её
(в логе: `Папка сайта: landing_service_plan`). Переопределяется через `WEB_ROOT`.

## Как устроен приёмник

- только `POST`, тело ≤ 16 КБ, `GET` → 405;
- проверка имени (2+ символа), телефона (10+ цифр), согласия;
- **сначала** запись в `data/leads.jsonl`, **потом** Telegram — при сбое сети заявка не теряется;
- одна повторная попытка при ошибке Telegram;
- антиспам: 1 заявка / 3 сек и 8 / час с IP, плюс поле-ловушка `hp`;
- экранирование HTML, чтобы имя вида `<b>` не ломало разметку;
- `.env`, `.git`, `server/`, `scripts/`, `data/leads.jsonl` не отдаются по HTTP;
- CORS только при заданном `ALLOWED_ORIGIN`.

## Требования к хостингу

Нужен Node (VPS, Timeweb, Beget, Render, Railway) или Vercel.
GitHub Pages и чисто статический хостинг не подойдут: `/api/lead` там некому обрабатывать,
форма покажет «Не удалось отправить заявку».
