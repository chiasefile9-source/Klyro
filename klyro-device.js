/*!
 * Klyro — nhận diện thiết bị cho giới hạn "gói miễn phí chỉ 1 lần / thiết bị".
 *
 * Gồm 2 thứ, đều không chứa thông tin cá nhân:
 *  1. Mã thiết bị: chuỗi ngẫu nhiên, lưu song song ở localStorage + cookie + IndexedDB
 *     (xoá một nơi thì vẫn khôi phục được từ nơi còn lại).
 *  2. Dấu vân tay thiết bị: chuỗi băm (SHA-256) từ cấu hình máy (màn hình, GPU, múi giờ, ngôn ngữ...).
 *     Dùng để nhận ra thiết bị khi khách xoá hết dữ liệu trình duyệt / dùng tab ẩn danh.
 *
 * Giới hạn đã biết: không có cách nào nhận diện thiết bị tuyệt đối trên web. Người am hiểu kỹ thuật vẫn có thể
 * né (đổi trình duyệt + xoá dữ liệu + đổi cấu hình). Server (Code.gs) là nơi quyết định cuối cùng.
 */
(function () {
  'use strict';

  var ID_KEY = 'klyro_device_id';
  var USED_KEY = 'klyro_free_used';
  var DB_NAME = 'klyro_device';
  var ID_RE = /^[A-Za-z0-9\-]{20,64}$/;

  function uuid() {
    try { if (crypto.randomUUID) return crypto.randomUUID(); } catch (e) {}
    var b = new Uint8Array(16);
    try { crypto.getRandomValues(b); } catch (e) { for (var i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256); }
    b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
    var h = Array.prototype.map.call(b, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
  }

  /* ---------- lưu trữ 3 nơi ---------- */
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  function ckGet(k) {
    try {
      var m = document.cookie.match(new RegExp('(?:^|; )' + k + '=([^;]*)'));
      return m ? decodeURIComponent(m[1]) : null;
    } catch (e) { return null; }
  }
  function ckSet(k, v) {
    try {
      document.cookie = k + '=' + encodeURIComponent(v) + '; max-age=31536000; path=/; SameSite=Lax' +
        (location.protocol === 'https:' ? '; Secure' : '');
    } catch (e) {}
  }

  function idbOpen() {
    return new Promise(function (resolve) {
      try {
        var req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = function () { req.result.createObjectStore('kv'); };
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { resolve(null); };
        req.onblocked = function () { resolve(null); };
      } catch (e) { resolve(null); }
    });
  }
  function idbGet(k) {
    return idbOpen().then(function (db) {
      if (!db) return null;
      return new Promise(function (resolve) {
        try {
          var r = db.transaction('kv', 'readonly').objectStore('kv').get(k);
          r.onsuccess = function () { resolve(r.result == null ? null : r.result); };
          r.onerror = function () { resolve(null); };
        } catch (e) { resolve(null); }
      });
    });
  }
  function idbSet(k, v) {
    return idbOpen().then(function (db) {
      if (!db) return;
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction('kv', 'readwrite');
          tx.objectStore('kv').put(v, k);
          tx.oncomplete = function () { resolve(); };
          tx.onerror = function () { resolve(); };
        } catch (e) { resolve(); }
      });
    });
  }

  function saveEverywhere(k, v) {
    lsSet(k, v); ckSet(k, v);
    return idbSet(k, v);
  }

  /* ---------- mã thiết bị ---------- */
  var idPromise = null;
  function getDeviceId() {
    if (idPromise) return idPromise;
    idPromise = idbGet(ID_KEY).then(function (fromDb) {
      var found = [lsGet(ID_KEY), ckGet(ID_KEY), fromDb].filter(function (v) { return typeof v === 'string' && ID_RE.test(v); })[0];
      var id = found || uuid();
      return saveEverywhere(ID_KEY, id).then(function () { return id; });
    }).catch(function () { return uuid(); });
    return idPromise;
  }

  /* ---------- dấu vân tay ---------- */
  function canvasPart() {
    try {
      var c = document.createElement('canvas');
      c.width = 220; c.height = 40;
      var x = c.getContext('2d');
      x.textBaseline = 'top';
      x.font = '16px Arial';
      x.fillStyle = '#f60'; x.fillRect(4, 4, 90, 24);
      x.fillStyle = '#069'; x.fillText('Klyro \u2713 Xin chào 1.23', 6, 8);
      x.strokeStyle = 'rgba(102,204,0,0.7)'; x.arc(150, 20, 14, 0, Math.PI * 2); x.stroke();
      return c.toDataURL();
    } catch (e) { return 'nocanvas'; }
  }

  function webglPart() {
    try {
      var c = document.createElement('canvas');
      var gl = c.getContext('webgl') || c.getContext('experimental-webgl');
      if (!gl) return 'nogl';
      var ext = gl.getExtension('WEBGL_debug_renderer_info');
      return ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) + '|' + gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : String(gl.getParameter(gl.VERSION));
    } catch (e) { return 'nogl'; }
  }

  function sha256Hex(str) {
    try {
      if (crypto && crypto.subtle) {
        return crypto.subtle.digest('SHA-256', new TextEncoder().encode(str)).then(function (buf) {
          return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
        });
      }
    } catch (e) {}
    // Dự phòng khi trình duyệt không có crypto.subtle (trang không HTTPS): băm FNV-1a nối 2 vòng
    var h1 = 0x811c9dc5, h2 = 0x01000193;
    for (var i = 0; i < str.length; i++) {
      h1 ^= str.charCodeAt(i); h1 = Math.imul(h1, 16777619);
      h2 = Math.imul(h2 ^ str.charCodeAt(i), 2246822519);
    }
    var hex = function (n) { return ('00000000' + (n >>> 0).toString(16)).slice(-8); };
    return Promise.resolve(hex(h1) + hex(h2) + hex(h1 ^ h2) + hex(h1 + h2));
  }

  var fpPromise = null;
  function getFingerprint() {
    if (fpPromise) return fpPromise;
    var nav = navigator || {}, scr = screen || {};
    var parts = [
      nav.platform, nav.hardwareConcurrency, nav.deviceMemory, nav.maxTouchPoints,
      (nav.languages || [nav.language]).join(','),
      scr.width + 'x' + scr.height + 'x' + scr.colorDepth, window.devicePixelRatio,
      (function () { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { return ''; } })(),
      webglPart(), canvasPart()
    ];
    fpPromise = sha256Hex(parts.join('||')).then(function (h) { return h.slice(0, 32); }).catch(function () { return ''; });
    return fpPromise;
  }

  /* ---------- cờ "máy này đã dùng gói miễn phí" (để báo sớm, server vẫn kiểm tra lại) ---------- */
  function freeUsedLocally() {
    return lsGet(USED_KEY) === '1' || ckGet(USED_KEY) === '1';
  }
  function markFreeUsed() {
    return saveEverywhere(USED_KEY, '1');
  }
  function freeUsedAnywhere() {
    if (freeUsedLocally()) return Promise.resolve(true);
    return idbGet(USED_KEY).then(function (v) { return v === '1'; });
  }

  window.KlyroDevice = Object.freeze({
    get: function () {
      return Promise.all([getDeviceId(), getFingerprint()]).then(function (r) { return { deviceId: r[0], fp: r[1] }; });
    },
    freeUsedLocally: freeUsedAnywhere,
    markFreeUsed: markFreeUsed,
    forget: function () {
      [ID_KEY, USED_KEY].forEach(function (k) {
        try { localStorage.removeItem(k); } catch (e) {}
        document.cookie = k + '=; max-age=0; path=/';
      });
      try { indexedDB.deleteDatabase(DB_NAME); } catch (e) {}
    }
  });
})();
