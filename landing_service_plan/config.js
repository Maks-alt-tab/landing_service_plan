/* =====================================================================
   config.js — ВЫБОР АВТОСЕРВИСА
   ---------------------------------------------------------------------
   Здесь ровно одна рабочая строка: какой пресет включён.
   Все данные лежат в data/presets/<имя>.js — один файл на один сервис.

   Как сделать сайт для нового автосервиса:
     1) скопируйте data/presets/_template.js → data/presets/moy-servis.js
     2) заполните его данными (телефон, адрес, услуги, отзывы, карта)
     3) впишите имя пресета в ACTIVE_PRESET ниже
     4) добавьте <script src="data/presets/moy-servis.js"> в index.html

   Предпросмотр без правки файла:  index.html?preset=moy-servis
   ===================================================================== */

window.ACTIVE_PRESET = "niibu-customs";

(function () {
  "use strict";

  var DEFAULTS = window.SITE_DEFAULTS || {};
  var PRESETS = window.SERVICE_PRESETS || {};

  function isObj(v) {
    return v !== null && typeof v === "object" && Object.prototype.toString.call(v) !== "[object Array]";
  }

  // Глубокое слияние: объекты мержим, массивы и примитивы — заменяем целиком.
  function merge(base, over) {
    var out = {};
    var k;
    for (k in base) if (Object.prototype.hasOwnProperty.call(base, k)) out[k] = base[k];
    for (k in over) {
      if (!Object.prototype.hasOwnProperty.call(over, k)) continue;
      if (over[k] === undefined) continue;
      out[k] = isObj(base[k]) && isObj(over[k]) ? merge(base[k], over[k]) : over[k];
    }
    return out;
  }

  function presetName() {
    var fromUrl = "";
    try {
      fromUrl = new URLSearchParams(window.location.search).get("preset") || "";
    } catch (e) { /* очень старый браузер — игнорируем */ }
    if (fromUrl && PRESETS[fromUrl]) {
      try { window.console && console.info("[site] предпросмотр пресета: " + fromUrl); } catch (e) {}
      return fromUrl;
    }
    if (fromUrl) {
      try { window.console && console.warn("[site] пресет «" + fromUrl + "» не найден, показываю «" + window.ACTIVE_PRESET + "»"); } catch (e) {}
    }
    return window.ACTIVE_PRESET;
  }

  var name = presetName();
  var preset = PRESETS[name];

  if (!preset) {
    window.SITE_CONFIG = merge({}, DEFAULTS);
    window.SITE_CONFIG.__error =
      "Не найден пресет «" + name + "». Проверьте ACTIVE_PRESET в config.js " +
      "и что файл data/presets/" + name + ".js подключён в index.html.";
    try { window.console && console.error(window.SITE_CONFIG.__error); } catch (e) {}
    return;
  }

  var cfg = merge(merge({}, DEFAULTS), preset);

  // Служебное: имя активного пресета и список доступных.
  cfg.__preset = name;
  cfg.__presets = Object.keys(PRESETS);

  window.SITE_CONFIG = cfg;
})();
