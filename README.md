# Лендинг автосервиса — готовый к развёртыванию шаблон

Одностраничный сайт с формой записи (вид поломки → дата → время).
Чистый HTML/CSS/JS, без сборки и зависимостей: заливается на любой хостинг как есть.

```
landing/
├── index.html      ← каркас страницы (править почти не нужно)
├── config.js       ← ВСЁ содержимое и цвета компании
├── styles.css      ← тема и адаптив
├── app.js          ← рендер из конфига + логика формы
└── backend/
    ├── send.php    ← приём заявок на PHP-хостинге (Telegram + e-mail)
    └── worker.js   ← приём заявок через Cloudflare Worker → Telegram
```

---

## 1. Запуск за 30 секунд

Открыть локально (форма работает в демо-режиме):

```bash
cd landing
python3 -m http.server 8080
# → http://localhost:8080
```

Открывать именно через сервер, а не двойным кликом по файлу — так `fetch` и
относительные пути ведут себя как на реальном хостинге.

---

## 2. Адаптация под новую компанию

Правится **только `config.js`**. Ни HTML, ни CSS трогать не нужно.

| Что меняем | Ключ в конфиге |
|---|---|
| Название, логотип-инициалы, слоган | `brand.name`, `brand.logoText`, `brand.tagline` |
| Телефон, адрес, часы, e-mail | `brand.phone`, `brand.phoneLink`, `brand.address`, `brand.hours`, `brand.email` |
| Заголовок первого экрана | `hero.title` (акцентная часть — `accent: true`), `hero.text` |
| Кнопки, бейдж, цифры | `hero.primaryCta`, `hero.badge`, `hero.stats` |
| Услуги (карточки) | `services[]` — `icon`, `title`, `text`, `price`, необязательный `image` |
| Преимущества | `advantages[]` |
| Виды поломок в форме | `booking.repairs[]` |
| Часы и сетка слотов | `booking.schedule` (`from`, `to`, `stepMinutes`, `workdays`, `maxDaysAhead`) |
| Приём заявок | `booking.endpoint` |
| Цвета | `theme.accent`, `theme.accent2`, `theme.bg`, `theme.surface` |
| Копирайт, реквизиты | `footer.copyright`, `footer.legal` |

### Новая компания за 5 минут
1. Скопируйте папку `landing` → `landing-<компания>`.
2. Отредактируйте `config.js` (название, телефон, услуги, цвета).
3. Замените `seo.title` / `seo.description`.
4. Залейте на хостинг.

Если компания не про автосервис — меняются только тексты и иконки.
Доступные иконки перечислены в `app.js` (объект `ICONS`):
`body, paint, engine, wheel, glass, to, battery, ac, shield, doc, wrench, box, phone, clock, pin, mail, arrow, check, bolt`.

### Свои фотографии
В конфиге можно задать пути к файлам — тогда вместо градиента поставится фото:

```js
hero:  { image: "img/hero.jpg" }              // первый экран
services: [ { ..., image: "img/body.jpg" } ]  // карточка услуги
```

Рекомендации: hero — 1400×900, карточки — 800×520, формат WebP/JPEG < 200 КБ.
Без фото сайт выглядит самодостаточно (градиенты + иконки), картинки грузятся не обязательно.

### Другая палитра
В `theme` достаточно двух акцентов:

```js
theme: { accent: "#2F80ED", accent2: "#56CCF2", bg: "#0B1220", surface: "#141C2B" }
```

Светлая тема: `bg: "#FFFFFF"`, `surface: "#F5F6F8"`, `text: "#141418"`, `muted: "#6B6B75"`
(плюс инвертировать `--border` в `styles.css` при желании).

---

## 3. Форма записи

Поля: **вид поломки** (список из `booking.repairs`), **дата** (нативный календарь,
только рабочие дни, не дальше `maxDaysAhead`), **время** (слоты по `schedule`,
прошедшие часы блокируются автоматически), имя, телефон, комментарий, согласие.

Что уже работает без сервера:
- маска телефона `+7 (999) 123-45-67`;
- валидация с подсказками под каждым полем;
- экран «Заявка принята» с кратким резюме;
- демо-режим: заявка пишется в `localStorage` (ключ `site_requests`), ничего не отправляется.

### Куда отправлять заявки

**Вариант A — Formspree (без своего сервера, 1 минута)**
1. Регистрация на formspree.io → New form → скопировать endpoint.
2. В `config.js`: `booking.endpoint = "https://formspree.io/f/xxxxxxxx"`.

**Вариант B — Telegram через Cloudflare Worker (бесплатно)**
1. Бот у `@BotFather` → токен; chat_id через `getUpdates`.
2. Deploy `backend/worker.js`, переменные `TELEGRAM_TOKEN`, `TELEGRAM_CHAT_ID`.
3. `booking.endpoint = "https://<worker>.workers.dev"`.

**Вариант C — обычный PHP-хостинг**
1. Загрузить `backend/send.php` как `/api/send.php`.
2. Прописать в нём токен бота и/или e-mail.
3. `booking.endpoint = "/api/send.php"`.

**Вариант D — Google Sheets** — через Apps Script Web App, тот же JSON-POST.

Формат запроса (единый для всех вариантов):

```json
{
  "repair": "Кузовной ремонт после ДТП",
  "date": "2026-12-15",
  "time": "11:30",
  "name": "Иван",
  "phone": "+7 (916) 123-45-67",
  "comment": "Kia Rio, заднее крыло",
  "consent": true,
  "page": "https://site.ru/",
  "source": "landing"
}
```

Ответ сервера: `2xx` → экран успеха, иначе показывается `booking.errorText`.

---

## 4. Развёртывание

| Хостинг | Что делать |
|---|---|
| **Netlify / Vercel** | перетащить папку `landing` в панель — готово |
| **GitHub Pages** | залить в репозиторий → Settings → Pages → root |
| **Обычный хостинг / VPS** | залить файлы в `public_html` (PHP-обработчик — рядом в `/api`) |
| **Nginx** | `root /var/www/landing; index index.html;` + `try_files $uri $uri/ /index.html;` |

HTTPS обязателен: без него не отправятся заявки на сторонний endpoint и просядет SEO.
Для SPA-подобного поведения (переходы по `#`-якорям) дополнительная настройка не нужна.

Чек-лист перед публикацией:
- [ ] `brand.phoneLink` в формате `+7XXXXXXXXXX`
- [ ] `seo.title` и `seo.description` под компанию и город
- [ ] `booking.endpoint` задан (иначе заявки остаются в браузере)
- [ ] тестовая заявка прошла и пришла в Telegram/на почту
- [ ] `<meta name="theme-color">` совпадает с `theme.bg`
- [ ] добавлен счётчик аналитики перед `</body>` в `index.html`

---

## 5. Устройства и совместимость

- Адаптив: 320px → 4K. Брейкпоинты 380 / 720 / 900 / 1024 / 1600 px.
- Мобильные: бургер-меню, нижняя панель «Записаться / Позвонить», крупные тапы (≥ 44px),
  нативный календарь и клавиатура `inputmode="tel"`, учтён `env(safe-area-inset-bottom)`.
- Браузеры: Chrome, Safari (iOS 14+), Firefox, Edge, Samsung Internet.
- Доступность: семантическая разметка, `label` у всех полей, `aria-*` у меню и слотов,
  фокус-стили, `prefers-reduced-motion`, ссылка «к форме записи» для клавиатуры.
- Внешних зависимостей нет — сайт работает и без интернета (кроме шрифтов системы).

---

## 6. Что менять в коде (редко)

- **Иконки** — объект `ICONS` в `app.js` (любой SVG 24×24, `stroke="currentColor"`).
- **Порядок блоков** — функция `root.innerHTML = ...` в конце `app.js`.
- **Новый блок** — добавьте свою функцию-шаблон и вставьте её в эту же сборку.
- **Стили** — `styles.css`, переменные темы сверху файла.
