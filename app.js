/* =====================================================================
   app.js — рендер сайта из config.js + логика формы записи
   Не требует сборки и зависимостей. Работает на любом статическом хостинге.
   ===================================================================== */
(function () {
  'use strict';

  var CFG = window.SITE_CONFIG;
  var root = document.getElementById('app');

  if (!CFG) {
    root.innerHTML = '<p style="padding:40px;font:16px system-ui">Не найден config.js — проверьте, что файл лежит рядом с index.html.</p>';
    return;
  }

  /* ---------------------------- Утилиты ---------------------------- */
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function kebab(s) { return s.replace(/[A-Z]/g, function (m) { return '-' + m.toLowerCase(); }); }
  function pad(n) { return String(n).length < 2 ? '0' + n : String(n); }
  function isoDate(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function addDays(d, n) { var c = new Date(d.getTime()); c.setDate(c.getDate() + n); return c; }

  var MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  var WEEKDAYS = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];
  function humanDate(iso) {
    if (!iso) return '';
    var p = iso.split('-');
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    return d.getDate() + ' ' + MONTHS[d.getMonth()] + ', ' + WEEKDAYS[d.getDay()];
  }

  /* ---------------------------- Иконки ---------------------------- */
  var ICONS = {
    body: '<path d="M5 16.5h14M6.5 16.5a2 2 0 1 0 4 0M13.5 16.5a2 2 0 1 0 4 0"/><path d="M3.5 16.5v-3.1a2 2 0 0 1 .3-1l2.3-4.4a2 2 0 0 1 1.8-1.1h8.2a2 2 0 0 1 1.8 1.1l2.3 4.4a2 2 0 0 1 .3 1v3.1"/>',
    paint: '<rect x="8" y="8" width="8" height="12" rx="2"/><path d="M10.5 8V6h3v2"/><path d="M18 6.5h.01M20.5 10h.01M18 13.5h.01"/>',
    engine: '<rect x="3.5" y="9" width="11" height="8" rx="1.5"/><path d="M14.5 12h3l2 2v3"/><path d="M6.5 9V6h5v3"/><path d="M6 20h5"/><path d="M7.5 5.5h3"/>',
    wheel: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 4v5M12 15v5M4 12h5M15 12h5"/>',
    glass: '<path d="M4 16.5 6.5 8h11L20 16.5z"/><path d="M4 16.5h16"/>',
    to: '<circle cx="12" cy="12" r="8.5"/><path d="M12 12l4-4"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/>',
    battery: '<rect x="3" y="8" width="14" height="9" rx="2"/><path d="M20.5 11v3"/><path d="M7.5 11v3M11.5 11v3"/>',
    ac: '<path d="M12 3v18M5 7l14 10M19 7 5 17"/>',
    shield: '<path d="M12 3.2 19 6v5.6c0 4.3-2.9 7.9-7 9.4-4.1-1.5-7-5.1-7-9.4V6z"/><path d="M9 12l2 2 4-4"/>',
    doc: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13.5h6M9 17h4"/>',
    wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z"/>',
    box: '<path d="M21 8.2 12 3 3 8.2l9 5.2z"/><path d="M3 8.2v8L12 21.5l9-5.3v-8"/><path d="M12 13.4v8"/>',
    phone: '<path d="M5.2 3h3.4l1.6 4-2 1.5a12.3 12.3 0 0 0 5.3 5.3l1.5-2 4 1.6v3.4a2 2 0 0 1-2.2 2A16.2 16.2 0 0 1 3.2 5.2 2 2 0 0 1 5.2 3z"/>',
    clock: '<circle cx="12" cy="12" r="8.6"/><path d="M12 7.2v5l3.2 2"/>',
    pin: '<path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11z"/><circle cx="12" cy="10" r="2.6"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2.4"/><path d="M3.6 6.6 12 13l8.4-6.4"/>',
    arrow: '<path d="M4.5 12h14"/><path d="m13 6.5 5.5 5.5-5.5 5.5"/>',
    check: '<path d="M20 6.5 9.2 17.3l-5.2-5.2"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    bolt: '<path d="M13 2 4.5 13.5H11l-1 8.5L18.5 10H12z"/>'
  };

  function icon(name, size) {
    var p = ICONS[name] || ICONS.wrench;
    return '<svg width="' + (size || 24) + '" height="' + (size || 24) + '" viewBox="0 0 24 24" fill="none" ' +
      'stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  }

  /* ---------------------------- Тема и мета ---------------------------- */
  function applyTheme() {
    var t = CFG.theme || {};
    Object.keys(t).forEach(function (k) {
      document.documentElement.style.setProperty('--' + kebab(k), typeof t[k] === 'number' ? t[k] + 'px' : t[k]);
    });
  }

  function applyMeta() {
    var seo = CFG.seo || {};
    if (seo.lang) document.documentElement.lang = seo.lang;
    if (seo.title) {
      document.title = seo.title;
      var ogt = $('meta[property="og:title"]'); if (ogt) ogt.setAttribute('content', seo.title);
    }
    if (seo.description) {
      var d = $('meta[name="description"]'); if (d) d.setAttribute('content', seo.description);
      var ogd = $('meta[property="og:description"]'); if (ogd) ogd.setAttribute('content', seo.description);
    }
    var tc = $('meta[name="theme-color"]'); if (tc && seo.themeColor) tc.setAttribute('content', seo.themeColor);

    var fav = seo.favicon || 'logo.png' || ('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
      '<rect width="64" height="64" rx="16" fill="' + (CFG.theme.accent || '#FF4B3F') + '"/>' +
      '<text x="32" y="41" font-family="Arial,Helvetica,sans-serif" font-size="26" font-weight="700" ' +
      'text-anchor="middle" fill="#14100a">' + esc(CFG.brand.logoText || 'А') + '</text></svg>')
    );
    var link = document.createElement('link');
    link.rel = 'icon';
    link.type = /\.png$/i.test(fav) ? 'image/png' : 'image/svg+xml';
    link.href = fav;
    document.head.appendChild(link);
  }

  /* ---------------------------- Разметка ---------------------------- */
  function headerHTML() {
    var b = CFG.brand;
    var nav = (CFG.nav || []).map(function (i) {
      return '<a href="' + esc(i.href) + '">' + esc(i.label) + '</a>';
    }).join('');

    return '' +
      '<a class="skip-link" href="#booking">Перейти к форме записи</a>' +

      '<header class="site-header" id="siteHeader">' +
        '<div class="container header__inner">' +
          '<a class="brand" href="#top" aria-label="' + esc(b.name) + ' — на главную">' +
            '<img class="brand__logo" src="logo.png" alt="" width="46" height="46" loading="eager">' +
            '<span class="brand__text">' +
              '<span class="brand__name">' + esc(b.name) + '</span>' +
              '<span class="brand__tagline">' + esc(b.tagline || '') + '</span>' +
            '</span>' +
          '</a>' +
          '<nav class="nav" aria-label="Основная навигация">' + nav + '</nav>' +
          '<div class="header__actions">' +
            '<a class="header__phone" href="tel:' + esc(b.phoneLink) + '">' + esc(b.phone) + '</a>' +
            '<a class="btn btn--primary btn--sm" href="#booking">' + esc(CFG.headerCta || 'Записаться') + '</a>' +
          '</div>' +
          '<button class="menu-toggle" id="menuToggle" type="button" aria-label="Открыть меню" aria-expanded="false" aria-controls="mobileMenu">' +
            icon('menu', 22) +
          '</button>' +
        '</div>' +
      '</header>' +

      '<div class="mobile-menu" id="mobileMenu">' +
        (CFG.nav || []).map(function (i) {
          return '<a href="' + esc(i.href) + '">' + esc(i.label) + '</a>';
        }).join('') +
        '<a class="btn btn--primary" href="#booking">' + esc(CFG.headerCta || 'Записаться') + '</a>' +
        '<a class="btn btn--ghost" href="tel:' + esc(b.phoneLink) + '">' + esc(b.phone) + '</a>' +
      '</div>';
  }

  function heroHTML() {
    var h = CFG.hero;
    if (!h) return '';

    var title = (h.title || []).map(function (part) {
      return part.accent ? '<span class="accent">' + esc(part.text) + '</span>' : esc(part.text);
    }).join('');

    var stats = (h.stats || []).map(function (s) {
      return '<div class="stat"><b>' + esc(s.value) + '</b><span>' + esc(s.label) + '</span></div>';
    }).join('');

    return '' +
      '<section class="hero" id="top">' +
        '<div class="container hero__grid">' +
          '<div class="hero__content">' +
            (h.badge ? '<span class="badge">' + esc(h.badge) + '</span>' : '') +
            '<h1 class="hero__title">' + title + '</h1>' +
            '<p class="hero__text">' + esc(h.text) + '</p>' +
            '<div class="hero__actions">' +
              '<a class="btn btn--primary" href="#booking">' + esc(h.primaryCta || 'Записаться') + '</a>' +
              '<a class="btn btn--ghost" href="tel:' + esc(CFG.brand.phoneLink) + '">' +
                icon('phone', 18) + '<span>' + esc(h.secondaryCta || 'Позвонить') + '</span></a>' +
            '</div>' +
            (h.note ? '<p class="hero__note">' + icon('check', 16) + '<span>' + esc(h.note) + '</span></p>' : '') +
          '</div>' +
          '<div class="hero__visual' + (h.image ? ' has-image' : '') + '"' +
              (h.image ? ' style="--hero-img:url(\'' + esc(h.image) + '\')"' : '') + '>' +
            '<span class="hero__ring" aria-hidden="true"></span>' +
            '<span class="hero__tag">' + icon('bolt', 15) + '<span>' + esc(CFG.brand.hours || '') + '</span></span>' +
            (stats ? '<div class="hero__stats">' + stats + '</div>' : '') +
          '</div>' +
        '</div>' +
      '</section>';
  }

  function servicesHTML() {
    var list = CFG.services || [];
    if (!list.length) return '';

    var cards = list.map(function (s, i) {
      return '' +
        '<article class="card reveal">' +
          '<div class="card__media' + (s.image ? ' has-image' : '') + '"' +
            (s.image ? ' style="--card-img:url(\'' + esc(s.image) + '\')"' : '') + '>' +
            '<span class="card__icon">' + icon(s.icon || 'wrench', 46) + '</span>' +
          '</div>' +
          '<div class="card__body">' +
            '<h3 class="card__title">' + esc(s.title) + '</h3>' +
            '<p class="card__text">' + esc(s.text) + '</p>' +
            '<div class="card__foot">' +
              (s.price ? '<span class="card__price">' + esc(s.price) + '</span>' : '<span></span>') +
              '<a class="card__link" href="#booking" data-preset="' + i + '">Записаться ' + icon('arrow', 16) + '</a>' +
            '</div>' +
          '</div>' +
        '</article>';
    }).join('');

    return '' +
      '<section class="section section--tight" id="services">' +
        '<div class="container">' +
          '<div class="section__head">' +
            '<div>' +
              '<h2 class="section__title">Услуги и цены</h2>' +
              '<p class="section__sub">Работаем с любыми марками. Точную стоимость называем после бесплатной диагностики.</p>' +
            '</div>' +
            '<a class="btn btn--ghost btn--sm" href="#booking">Оставить заявку</a>' +
          '</div>' +
          '<div class="services">' + cards + '</div>' +
        '</div>' +
      '</section>';
  }

  function advantagesHTML() {
    var list = CFG.advantages || [];
    if (!list.length) return '';

    var items = list.map(function (a) {
      return '' +
        '<div class="advantage reveal">' +
          '<span class="advantage__icon">' + icon(a.icon || 'shield', 22) + '</span>' +
          '<div>' +
            '<h3 class="advantage__title">' + esc(a.title) + '</h3>' +
            '<p class="advantage__text">' + esc(a.text) + '</p>' +
          '</div>' +
        '</div>';
    }).join('');

    return '' +
      '<section class="section" id="advantages">' +
        '<div class="container">' +
          '<div class="section__head">' +
            '<div>' +
              '<h2 class="section__title">Почему нам доверяют</h2>' +
              '<p class="section__sub">Прозрачные условия, документы на руках и гарантия, которая действительно работает.</p>' +
            '</div>' +
          '</div>' +
          '<div class="advantages">' + items + '</div>' +
        '</div>' +
      '</section>';
  }

  /* ---------------------------- Отзывы ---------------------------- */
  function plural(n, one, few, many) {
    n = Math.abs(n) % 100;
    var n1 = n % 10;
    if (n > 10 && n < 20) return many;
    if (n1 > 1 && n1 < 5) return few;
    if (n1 === 1) return one;
    return many;
  }

  function fmtDate(iso) {
    var p = String(iso || '').split('-');
    if (p.length < 3) return String(iso || '');
    return (+p[2]) + ' ' + (MONTHS[+p[1] - 1] || '') + ' ' + p[0];
  }

  function starsHTML(value, size) {
    var s = size || 15;
    var full = Math.round(Number(value) || 0);
    var out = '';
    for (var i = 1; i <= 5; i++) {
      out += '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" class="star' + (i <= full ? ' is-on' : '') + '" aria-hidden="true">' +
        '<path d="M12 2.8l2.84 5.76 6.36.93-4.6 4.48 1.09 6.33L12 17.31l-5.69 2.99 1.09-6.33-4.6-4.48 6.36-.93z" fill="currentColor"/>' +
        '</svg>';
    }
    return '<span class="stars" role="img" aria-label="Оценка ' + esc(value) + ' из 5">' + out + '</span>';
  }

  function initials(name) {
    var parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    return (parts[0].charAt(0) + (parts[1] ? parts[1].charAt(0) : '')).toUpperCase();
  }

  function reviewsHTML() {
    var rv = CFG.reviews || {};
    var items = rv.items || [];
    if (!rv.enabled || (!items.length && !rv.allUrl)) return '';

    var rating = Number(rv.rating || 0);
    var ratingTxt = rating ? rating.toFixed(1).replace('.', ',') : '—';
    var src = rv.provider || '2ГИС';

    var dist = rv.distribution || [];
    var distMax = dist.reduce(function (m, d) { return Math.max(m, Number(d.count) || 0); }, 0);
    var bars = dist.map(function (d) {
      var c = Number(d.count) || 0;
      var w = distMax ? Math.round((c / distMax) * 100) : 0;
      return '<div class="bar-row">' +
        '<span class="bar-row__label">' + esc(d.stars) + '</span>' +
        '<span class="bar-row__track"><span class="bar-row__fill" style="width:' + (c ? Math.max(w, 4) : 0) + '%"></span></span>' +
        '<span class="bar-row__count">' + c + '</span></div>';
    }).join('');

    var meta = [];
    if (rv.reviewsCount) meta.push(rv.reviewsCount + ' отзыв' + plural(rv.reviewsCount, '', 'а', 'ов'));
    if (rv.ratingsCount) meta.push(rv.ratingsCount + ' оцен' + plural(rv.ratingsCount, 'ка', 'ки', 'ок'));

    var cards = items.map(function (it, i) {
      var long = String(it.text || '').length > 300;
      var id = 'rev-' + i;
      return '<article class="review reveal">' +
        '<header class="review__head">' +
          '<span class="review__avatar" aria-hidden="true">' + esc(initials(it.name)) + '</span>' +
          '<span class="review__who"><b>' + esc(it.name) + '</b>' +
            '<span class="review__date">' + esc(fmtDate(it.date)) + '</span></span>' +
          starsHTML(it.rating || rating || 5) +
        '</header>' +
        '<div class="review__text' + (long ? ' is-clamped' : '') + '" id="' + id + '">' + esc(it.text) + '</div>' +
        (long ? '<button class="review__more" type="button" data-review="' + id + '" aria-controls="' + id + '">Читать полностью</button>' : '') +
        '<footer class="review__foot">' +
          '<a class="review__link" href="' + esc(it.url || rv.allUrl) + '" target="_blank" rel="noopener nofollow">' +
            'Отзыв на ' + esc(it.provider || src) + icon('arrow', 14) +
          '</a>' +
        '</footer>' +
      '</article>';
    }).join('');

    return '' +
      '<section class="section reviews" id="reviews">' +
        '<div class="container">' +
          '<div class="section__head">' +
            '<h2 class="section__title">' + esc(rv.title || 'Отзывы клиентов') + '</h2>' +
            (rv.subtitle ? '<p class="section__sub">' + esc(rv.subtitle) + '</p>' : '') +
          '</div>' +
          '<div class="reviews__layout">' +
            '<aside class="rating-card reveal">' +
              '<div class="rating-card__score">' + ratingTxt + '</div>' +
              starsHTML(rating, 18) +
              (meta.length ? '<p class="rating-card__meta">' + esc(meta.join(' · ')) + '</p>' : '') +
              (bars ? '<div class="rating-card__bars">' + bars + '</div>' : '') +
              (rv.allUrl
                ? '<a class="btn btn--primary btn--block" href="' + esc(rv.allUrl) + '" target="_blank" rel="noopener">Все отзывы на ' + esc(src) + '</a>'
                : '') +
              (rv.photosUrl
                ? '<a class="btn btn--ghost btn--block" href="' + esc(rv.photosUrl) + '" target="_blank" rel="noopener">Фотографии работ</a>'
                : '') +
              '<p class="rating-card__src">' + esc(src) + ' — карточка организации с подтверждёнными данными</p>' +
            '</aside>' +
            (cards ? '<div class="reviews__grid">' + cards + '</div>' : '') +
          '</div>' +
        '</div>' +
      '</section>';
  }

  /* ---------------------------- Карта и контакты ---------------------------- */
  function contactsHTML() {
    var c = CFG.contacts || {};
    if (!c.enabled) return '';
    var b = CFG.brand || {};

    var where = [b.city, b.district].filter(Boolean).join(' · ');

    var links = (c.links || []).map(function (l) {
      return '<a class="btn btn--ghost btn--sm" href="' + esc(l.href) + '" target="_blank" rel="noopener">' + esc(l.label) + '</a>';
    }).join('');

    return '' +
      '<section class="section contacts" id="contacts">' +
        '<div class="container">' +
          '<div class="section__head">' +
            '<h2 class="section__title">' + esc(c.title || 'Как нас найти') + '</h2>' +
            (c.subtitle ? '<p class="section__sub">' + esc(c.subtitle) + '</p>' : '') +
          '</div>' +
          '<div class="contacts__grid">' +
            '<div class="contacts__map reveal">' +
              (c.mapEmbed
                ? '<iframe src="' + esc(c.mapEmbed) + '" loading="lazy" title="Карта: ' + esc(b.name || '') + '" allowfullscreen referrerpolicy="no-referrer-when-downgrade"></iframe>'
                : '<div class="contacts__stub">Укажите mapEmbed в пресете, чтобы показать карту</div>') +
            '</div>' +
            '<div class="contacts__panel reveal">' +
              '<div class="info-list">' +
                '<div class="info-item"><span class="info-item__icon">' + icon('pin', 18) + '</span>' +
                  '<div><b>Адрес</b>' +
                    '<a href="' + esc(b.mapLink || '#') + '" target="_blank" rel="noopener">' + esc(b.address) + '</a>' +
                    (where ? '<span class="info-item__note">' + esc(where) + '</span>' : '') +
                  '</div></div>' +
                '<div class="info-item"><span class="info-item__icon">' + icon('phone', 18) + '</span>' +
                  '<div><b>Телефон</b><a href="tel:' + esc(b.phoneLink) + '">' + esc(b.phone) + '</a></div></div>' +
                '<div class="info-item"><span class="info-item__icon">' + icon('clock', 18) + '</span>' +
                  '<div><b>Часы работы</b><span>' + esc(b.hours) + '</span></div></div>' +
              '</div>' +
              (links ? '<div class="contacts__links">' + links + '</div>' : '') +
            '</div>' +
          '</div>' +
        '</div>' +
      '</section>';
  }

  /* ---------------------------- Разметка schema.org ---------------------------- */
  function injectSchema() {
    var b = CFG.brand || {};
    var rv = CFG.reviews || {};
    var data = {
      '@context': 'https://schema.org',
      '@type': 'AutoRepair',
      name: b.name,
      telephone: b.phoneLink || undefined,
      priceRange: '₽₽',
      address: {
        '@type': 'PostalAddress',
        streetAddress: b.address || undefined,
        addressLocality: b.city || undefined,
        addressCountry: 'RU'
      }
    };
    if (b.hoursSchema) data.openingHours = b.hoursSchema;
    if (b.mapLink) data.hasMap = b.mapLink;
    if (rv.enabled && rv.rating && (rv.ratingsCount || rv.reviewsCount)) {
      data.aggregateRating = {
        '@type': 'AggregateRating',
        ratingValue: rv.rating,
        reviewCount: rv.ratingsCount || rv.reviewsCount,
        bestRating: 5,
        worstRating: 1
      };
    }
    if (rv.enabled && (rv.items || []).length) {
      data.review = rv.items.slice(0, 8).map(function (it) {
        return {
          '@type': 'Review',
          author: { '@type': 'Person', name: it.name },
          datePublished: it.date,
          reviewRating: { '@type': 'Rating', ratingValue: it.rating, bestRating: 5, worstRating: 1 },
          reviewBody: it.text
        };
      });
    }
    var s = document.createElement('script');
    s.type = 'application/ld+json';
    s.textContent = JSON.stringify(data);
    document.head.appendChild(s);
  }

  function initReviews() {
    $$('.review__more').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var t = document.getElementById(btn.getAttribute('data-review'));
        if (!t) return;
        var clamped = t.classList.toggle('is-clamped');
        btn.textContent = clamped ? 'Читать полностью' : 'Свернуть';
        btn.setAttribute('aria-expanded', clamped ? 'false' : 'true');
      });
    });

    // Лёгкая задержка появления карточек — по очереди
    $$('.reviews__grid .review').forEach(function (el, i) {
      el.style.transitionDelay = Math.min(i * 55, 280) + 'ms';
    });
  }

  function bookingSectionHTML() {
    var bk = CFG.booking;
    var b = CFG.brand;

    return '' +
      '<section class="section booking" id="booking">' +
        '<div class="container booking__grid">' +
          '<div class="booking__info">' +
            '<h2 class="section__title">' + esc(bk.title) + '</h2>' +
            '<p>' + esc(bk.subtitle) + '</p>' +
            '<div class="info-list">' +
              '<div class="info-item"><span class="info-item__icon">' + icon('phone', 18) + '</span>' +
                '<div><b>Телефон</b><a href="tel:' + esc(b.phoneLink) + '">' + esc(b.phone) + '</a></div></div>' +
              '<div class="info-item"><span class="info-item__icon">' + icon('pin', 18) + '</span>' +
                '<div><b>Адрес</b><a href="' + esc(b.mapLink || '#') + '" target="_blank" rel="noopener">' + esc(b.address) + '</a></div></div>' +
              '<div class="info-item"><span class="info-item__icon">' + icon('clock', 18) + '</span>' +
                '<div><b>Часы работы</b><span>' + esc(b.hours) + '</span></div></div>' +
              (b.email ? '<div class="info-item"><span class="info-item__icon">' + icon('mail', 18) + '</span>' +
                '<div><b>E-mail</b><a href="mailto:' + esc(b.email) + '">' + esc(b.email) + '</a></div></div>' : '') +
            '</div>' +
          '</div>' +
          '<div class="form-card" id="formCard"></div>' +
        '</div>' +
      '</section>';
  }

  function footerHTML() {
    var b = CFG.brand;
    var f = CFG.footer || {};

    return '' +
      '<footer class="site-footer" id="site-footer">' +
        '<div class="container">' +
          '<div class="footer__grid">' +
            '<div>' +
              '<a class="brand" href="#top">' +
                '<img class="brand__logo" src="logo.png" alt="" width="46" height="46" loading="eager">' +
                '<span class="brand__text"><span class="brand__name">' + esc(b.name) + '</span>' +
                '<span class="brand__tagline">' + esc(b.tagline || '') + '</span></span>' +
              '</a>' +
              '<p class="footer__about">' + esc(f.about || '') + '</p>' +
            '</div>' +
            '<div>' +
              '<p class="footer__title">Контакты</p>' +
              '<div class="footer__links">' +
                '<a href="tel:' + esc(b.phoneLink) + '">' + esc(b.phone) + '</a>' +
                '<a href="' + esc(b.mapLink || '#') + '" target="_blank" rel="noopener">' + esc(b.address) + '</a>' +
                '<span>' + esc(b.hours) + '</span>' +
                (b.email ? '<a href="mailto:' + esc(b.email) + '">' + esc(b.email) + '</a>' : '') +
              '</div>' +
            '</div>' +
            '<div>' +
              '<p class="footer__title">Разделы</p>' +
              '<div class="footer__links">' +
                (CFG.nav || []).map(function (i) {
                  return '<a href="' + esc(i.href) + '">' + esc(i.label) + '</a>';
                }).join('') +
                '<a href="#booking">Записаться онлайн</a>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="footer__bottom">' +
            '<span>' + esc(f.copyright || '') + '</span>' +
            '<span>' + esc(f.legal || '') + '</span>' +
          '</div>' +
        '</div>' +
      '</footer>';
  }

  function mobileBarHTML() {
    var mb = CFG.mobileBar;
    if (!mb || !mb.enabled) return '';
    return '' +
      '<div class="mobile-bar">' +
        '<a class="btn btn--primary" href="#booking">' + esc(mb.primaryLabel || 'Записаться') + '</a>' +
        '<a class="btn btn--ghost" href="tel:' + esc(CFG.brand.phoneLink) + '">' + icon('phone', 17) + '<span>' + esc(mb.secondaryLabel || 'Позвонить') + '</span></a>' +
      '</div>';
  }

  /* ---------------------------- Форма ---------------------------- */
  function formHTML() {
    var bk = CFG.booking;

    var options = ['<option value="">Выберите вид работ</option>'].concat(
      (bk.repairs || []).map(function (r) { return '<option value="' + esc(r) + '">' + esc(r) + '</option>'; })
    ).join('');

    return '' +
      '<form id="bookingForm" novalidate autocomplete="on">' +
        '<div class="form-grid">' +

          '<div class="field field--full" data-field="repair">' +
            '<label for="f-repair">Вид поломки / работ</label>' +
            '<select class="select" id="f-repair" name="repair" required>' + options + '</select>' +
            '<span class="err"></span>' +
          '</div>' +

          '<div class="field field--full" data-field="date">' +
            '<label for="f-date">Дата визита</label>' +
            '<input class="input" type="date" id="f-date" name="date" required>' +
            '<span class="err"></span>' +
          '</div>' +

          '<div class="field field--full" data-field="time">' +
            '<label id="timeLabel">Удобное время</label>' +
            '<div class="chips" id="timeChips" role="radiogroup" aria-labelledby="timeLabel"></div>' +
            '<span class="err"></span>' +
          '</div>' +

          '<div class="field" data-field="name">' +
            '<label for="f-name">Как к вам обращаться</label>' +
            '<input class="input" type="text" id="f-name" name="name" placeholder="Иван" autocomplete="given-name" required>' +
            '<span class="err"></span>' +
          '</div>' +

          '<div class="field" data-field="phone">' +
            '<label for="f-phone">Телефон</label>' +
            '<input class="input" type="tel" id="f-phone" name="phone" placeholder="+7 (___) ___-__-__" inputmode="tel" autocomplete="tel" required>' +
            '<span class="err"></span>' +
          '</div>' +

          '<div class="field field--full" data-field="comment">' +
            '<label for="f-comment">Комментарий <span style="color:var(--muted);font-weight:400">(необязательно)</span></label>' +
            '<textarea class="textarea" id="f-comment" name="comment" placeholder="Марка и модель авто, что случилось"></textarea>' +
          '</div>' +

          '<div class="field field--full" data-field="consent">' +
            '<label class="checkbox" for="f-consent">' +
              '<input type="checkbox" id="f-consent" name="consent" required>' +
              '<span>' + esc(bk.consentText) + '</span>' +
            '</label>' +
            '<span class="err"></span>' +
          '</div>' +

        '</div>' +
        '<button class="btn btn--primary btn--block" type="submit" id="submitBtn">' + esc(bk.submitLabel) + '</button>' +
        '<p class="form-note">Стоимость работ согласуем до начала ремонта</p>' +
        '<div class="form-status" id="formStatus" role="alert"></div>' +
      '</form>';
  }

  function successHTML(data) {
    var bk = CFG.booking;
    return '' +
      '<div class="success">' +
        '<div class="success__icon">' + icon('check', 28) + '</div>' +
        '<h3>' + esc(bk.successTitle) + '</h3>' +
        '<p>' + esc(bk.successText) + '</p>' +
        '<div class="success__summary">' +
          '<div><span>Работы</span><b>' + esc(data.repair) + '</b></div>' +
          '<div><span>Дата</span><b>' + esc(humanDate(data.date)) + '</b></div>' +
          '<div><span>Время</span><b>' + esc(data.time) + '</b></div>' +
          '<div><span>Телефон</span><b>' + esc(data.phone) + '</b></div>' +
        '</div>' +
        '<button class="btn btn--ghost btn--block" type="button" id="againBtn">Оставить ещё одну заявку</button>' +
      '</div>';
  }

  /* ------------------- Часы работы и слоты времени ------------------- */
  function schedule() {
    var s = (CFG.booking.schedule) || {};
    return {
      from: s.from || '09:00',
      to: s.to || '20:00',
      step: s.stepMinutes || 30,
      workdays: s.workdays || [1, 2, 3, 4, 5, 6],
      maxDays: s.maxDaysAhead || 60
    };
  }

  function buildSlots() {
    var s = schedule();
    var f = s.from.split(':'), t = s.to.split(':');
    var cur = (+f[0]) * 60 + (+f[1]);
    var end = (+t[0]) * 60 + (+t[1]);
    var out = [];
    while (cur <= end) {
      out.push(pad(Math.floor(cur / 60)) + ':' + pad(cur % 60));
      cur += s.step;
    }
    return out;
  }

  function isWorkday(iso) {
    var p = iso.split('-');
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    return schedule().workdays.indexOf(d.getDay()) !== -1;
  }

  function nextWorkday(from) {
    var d = new Date(from.getTime());
    for (var i = 0; i < 14; i++) {
      if (schedule().workdays.indexOf(d.getDay()) !== -1) return d;
      d = addDays(d, 1);
    }
    return d;
  }

  function renderChips(dateIso, selected) {
    var wrap = $('#timeChips');
    if (!wrap) return;

    var now = new Date();
    var todayIso = isoDate(now);
    var leadMin = 60; // запись минимум за час
    var slots = buildSlots();
    var dayOff = dateIso && !isWorkday(dateIso);

    if (dayOff) {
      wrap.innerHTML = '<span style="color:var(--muted);font-size:14px;padding:6px 2px">В этот день мы не работаем — выберите другую дату.</span>';
      return;
    }

    wrap.innerHTML = slots.map(function (t) {
      var disabled = false;
      if (dateIso === todayIso) {
        var hhmm = t.split(':');
        var slotMin = (+hhmm[0]) * 60 + (+hhmm[1]);
        var nowMin = now.getHours() * 60 + now.getMinutes() + leadMin;
        disabled = slotMin < nowMin;
      }
      return '<button type="button" class="chip' + (selected === t ? ' is-active' : '') + '"' +
        ' role="radio" aria-checked="' + (selected === t) + '" data-time="' + t + '"' +
        (disabled ? ' disabled' : '') + '>' + t + '</button>';
    }).join('');
  }

  /* ---------------------------- Валидация ---------------------------- */
  function fieldOf(name) { return $('#bookingForm [data-field="' + name + '"]'); }

  function setError(name, msg) {
    var f = fieldOf(name);
    if (!f) return;
    f.classList.toggle('is-invalid', !!msg);
    var e = f.querySelector('.err');
    if (e) e.textContent = msg || '';
  }

  function clearErrors() {
    $$('#bookingForm .field').forEach(function (f) {
      f.classList.remove('is-invalid');
      var e = f.querySelector('.err');
      if (e) e.textContent = '';
    });
  }

  function validate(state) {
    var errors = [];

    if (!state.repair) { setError('repair', 'Выберите вид работ'); errors.push('repair'); }

    if (!state.date) {
      setError('date', 'Выберите дату визита'); errors.push('date');
    } else if (!isWorkday(state.date)) {
      setError('date', 'В этот день мы не работаем'); errors.push('date');
    }

    if (!state.time) { setError('time', 'Выберите удобное время'); errors.push('time'); }

    if (!state.name || state.name.trim().length < 2) {
      setError('name', 'Укажите имя (минимум 2 символа)'); errors.push('name');
    }

    var digits = (state.phone || '').replace(/\D/g, '');
    if (digits.length !== 11) {
      setError('phone', 'Введите телефон полностью: +7 (999) 123-45-67'); errors.push('phone');
    }

    if (!state.consent) { setError('consent', 'Без согласия мы не можем принять заявку'); errors.push('consent'); }

    if (errors.length) {
      var first = fieldOf(errors[0]);
      if (first) {
        var target = first.querySelector('input, select, button.chip:not([disabled]), textarea');
        if (target) target.focus({ preventScroll: true });
        if (first.scrollIntoView) first.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
    return errors.length === 0;
  }

  function formatPhone(value) {
    var d = String(value || '').replace(/\D/g, '');
    if (!d) return '';
    if (d[0] === '8') d = '7' + d.slice(1);
    if (d[0] !== '7') d = '7' + d;
    d = d.slice(0, 11);
    var out = '+7';
    if (d.length > 1) out += ' (' + d.slice(1, 4);
    if (d.length >= 5) out += ') ' + d.slice(4, 7);
    if (d.length >= 8) out += '-' + d.slice(7, 9);
    if (d.length >= 10) out += '-' + d.slice(9, 11);
    return out;
  }

  /* ---------------------------- Отправка ---------------------------- */
  function submitRequest(payload) {
    var endpoint = (CFG.booking.endpoint || '').trim();

    if (!endpoint) {
      // Демо-режим: заявка не уходит на сервер, а сохраняется в браузере.
      // Подключите endpoint в config.js, чтобы получать заявки.
      return new Promise(function (resolve) {
        setTimeout(function () {
          try {
            var key = 'site_requests';
            var list = JSON.parse(localStorage.getItem(key) || '[]');
            list.push({ id: Date.now(), created: new Date().toISOString(), data: payload });
            localStorage.setItem(key, JSON.stringify(list.slice(-200)));
          } catch (e) { /* приватный режим — просто пропускаем */ }
          if (window.console) console.info('[demo] Заявка (endpoint не задан в config.js):', payload);
          resolve({ ok: true, demo: true });
        }, 700);
      });
    }

    return fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return { ok: true };
    });
  }

  /* ---------------------------- Инициализация ---------------------------- */
  function initForm() {
    var card = $('#formCard');
    var form = null;
    var state = { repair: '', date: '', time: '', name: '', phone: '', comment: '', consent: false };

    function mount() {
      card.innerHTML = formHTML();
      form = $('#bookingForm');
      state = { repair: '', date: '', time: '', name: '', phone: '', comment: '', consent: false };
      bind();
    }

    function bind() {
      var dateInput = $('#f-date', form);
      var s = schedule();
      var today = new Date(); today.setHours(0, 0, 0, 0);

      dateInput.min = isoDate(today);
      dateInput.max = isoDate(addDays(today, s.maxDays));

      // Дата по умолчанию — ближайший рабочий день с доступными слотами
      var def = nextWorkday(today);
      if (isoDate(def) === isoDate(today)) {
        var slotsToday = buildSlots();
        var lastSlot = slotsToday[slotsToday.length - 1].split(':');
        var lastMin = (+lastSlot[0]) * 60 + (+lastSlot[1]);
        var nowMin = new Date().getHours() * 60 + new Date().getMinutes() + 60;
        if (lastMin < nowMin) def = nextWorkday(addDays(today, 1));
      }
      dateInput.value = isoDate(def);
      state.date = dateInput.value;
      renderChips(state.date, state.time);

      dateInput.addEventListener('change', function () {
        state.date = dateInput.value;
        state.time = '';
        setError('time', '');
        setError('date', state.date && !isWorkday(state.date) ? 'В этот день мы не работаем — выберите другую дату' : '');
        renderChips(state.date, state.time);
      });

      $('#timeChips', form).addEventListener('click', function (e) {
        var chip = e.target.closest('.chip');
        if (!chip || chip.disabled) return;
        state.time = chip.dataset.time;
        $$('#timeChips .chip', form).forEach(function (c) {
          var on = c === chip;
          c.classList.toggle('is-active', on);
          c.setAttribute('aria-checked', on ? 'true' : 'false');
        });
        setError('time', '');
      });

      $('#f-repair', form).addEventListener('change', function (e) {
        state.repair = e.target.value;
        setError('repair', '');
      });

      $('#f-name', form).addEventListener('input', function (e) {
        state.name = e.target.value;
        if (state.name.trim().length >= 2) setError('name', '');
      });

      var phone = $('#f-phone', form);
      phone.addEventListener('input', function () {
        var pos = phone.selectionStart === phone.value.length;
        phone.value = formatPhone(phone.value);
        if (pos) phone.setSelectionRange(phone.value.length, phone.value.length);
        state.phone = phone.value;
        if (phone.value.replace(/\D/g, '').length === 11) setError('phone', '');
      });
      phone.addEventListener('focus', function () {
        if (!phone.value) phone.value = '+7 (';
        state.phone = phone.value;
      });

      $('#f-comment', form).addEventListener('input', function (e) { state.comment = e.target.value; });

      $('#f-consent', form).addEventListener('change', function (e) {
        state.consent = e.target.checked;
        if (state.consent) setError('consent', '');
      });

      form.addEventListener('submit', function (e) {
        e.preventDefault();
        clearErrors();

        var payload = {
          repair: state.repair,
          date: state.date,
          time: state.time,
          name: state.name.trim(),
          phone: state.phone,
          comment: state.comment.trim(),
          consent: state.consent,
          page: location.href,
          source: 'landing'
        };

        if (!validate(state)) return;

        var btn = $('#submitBtn', form);
        var status = $('#formStatus', form);
        var original = btn.innerHTML;

        btn.disabled = true;
        btn.innerHTML = '<span class="spinner"></span><span>Отправляем…</span>';
        status.className = 'form-status';
        status.textContent = '';

        submitRequest(payload)
          .then(function () {
            card.innerHTML = successHTML(payload);
            var again = $('#againBtn');
            if (again) again.addEventListener('click', function () { state.time = ''; mount(); });
            if (card.scrollIntoView) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
          })
          .catch(function () {
            btn.disabled = false;
            btn.innerHTML = original;
            status.className = 'form-status is-error';
            status.textContent = CFG.booking.errorText || 'Не удалось отправить заявку. Позвоните нам.';
          });
      });
    }

    mount();

    // Клик по «Записаться» в карточке услуги — предзаполняем вид работ
    $$('.card__link').forEach(function (link) {
      link.addEventListener('click', function () {
        if (!$('#f-repair', card)) mount();           // форма уже отправлена — возвращаем её
        var idx = +link.dataset.preset;
        var list = CFG.booking.repairs || [];
        var sel = $('#f-repair', card);
        if (sel && list[idx]) {
          sel.value = list[idx];
          state.repair = list[idx];
          setError('repair', '');
        }
      });
    });
  }

  function initUI() {
    initReviews();
    var header = $('#siteHeader');
    var toggle = $('#menuToggle');
    var menu = $('#mobileMenu');

    function closeMenu() {
      if (!menu) return;
      menu.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Открыть меню');
      toggle.innerHTML = icon('menu', 22);
      document.body.style.overflow = '';
    }

    if (toggle && menu) {
      toggle.addEventListener('click', function () {
        var open = menu.classList.toggle('is-open');
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        toggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
        toggle.innerHTML = open ? icon('close', 22) : icon('menu', 22);
        document.body.style.overflow = open ? 'hidden' : '';
      });

      $$('a', menu).forEach(function (a) { a.addEventListener('click', closeMenu); });

      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && menu.classList.contains('is-open')) closeMenu();
      });
    }

    window.addEventListener('scroll', function () {
      if (header) header.classList.toggle('is-scrolled', window.scrollY > 8);
    }, { passive: true });

    // Подсветка активного пункта меню
    var sections = $$('section[id], footer[id]');
    if ('IntersectionObserver' in window && sections.length) {
      var navLinks = $$('.nav a');
      var obs = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          navLinks.forEach(function (a) {
            a.classList.toggle('is-active', a.getAttribute('href') === '#' + en.target.id);
          });
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      sections.forEach(function (s) { obs.observe(s); });
    }

    // Плавное появление блоков
    if ('IntersectionObserver' in window) {
      var ro = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add('is-in'); ro.unobserve(en.target); }
        });
      }, { rootMargin: '0px 0px -8% 0px' });
      $$('.reveal').forEach(function (el) { ro.observe(el); });
    } else {
      $$('.reveal').forEach(function (el) { el.classList.add('is-in'); });
    }
  }

  /* ---------------------------- Старт ---------------------------- */
  applyTheme();
  applyMeta();
  injectSchema();

  root.innerHTML =
    headerHTML() +
    '<main>' +
      heroHTML() +
      servicesHTML() +
      advantagesHTML() +
      reviewsHTML() +
      bookingSectionHTML() +
      contactsHTML() +
    '</main>' +
    footerHTML() +
    mobileBarHTML();

  initUI();
  initForm();
})();
