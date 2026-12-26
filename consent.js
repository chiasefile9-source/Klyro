/* Klyro: đồng ý cookie. Không công cụ theo dõi nào được tải trước khi người dùng đồng ý. */
(function () {
  'use strict';
  var CFG = window.KLYRO_CONFIG || {}, T = CFG.tracking || {}, KEY = 'klyro_consent';
  var TEXT = CFG.consentTexts || {};
  var state = { age: '', tokens: {} }, views = [];
  try { state = JSON.parse(sessionStorage.getItem('klyro_age')) || state; } catch (e) {}
  // Mã phụ huynh hết hạn sau 6 giờ ở server: phía trình duyệt cũng phải bỏ để xin lại được
  state.at = state.at || {};
  Object.keys(state.tokens).forEach(function (k) { if (!(Date.now() - state.at[k] < 5.9 * 36e5)) delete state.tokens[k]; });
  function keep() { try { sessionStorage.setItem('klyro_age', JSON.stringify(state)); } catch (e) {} views.forEach(function (f) { f(); }); }
  var Age = window.KlyroAge = {
    ok: function (p) { return state.age === '16' || (state.age === 'u16' && !!state.tokens[p]); },
    fields: function (p) { return { age: state.age, guardianToken: state.tokens[p] || '' }; },
    mount: function (el, purpose) {
      var n = 'age-' + views.length;
      el.innerHTML = '<div>Bạn bao nhiêu tuổi?</div><label><input type="radio" name="' + n + '" value="16"> Từ 16 tuổi trở lên</label> <label><input type="radio" name="' + n + '" value="u16"> Dưới 16 tuổi</label>' +
        '<div data-g hidden><div data-t></div><input type="email" placeholder="Email cha mẹ/người giám hộ" style="color:#000;width:100%;margin:4px 0;padding:6px"><button type="button" data-s style="border:1px solid #888;padding:4px 8px">Gửi mã cho phụ huynh</button> <input inputmode="numeric" maxlength="6" placeholder="Mã 6 số" style="color:#000;width:100px;padding:4px"> <button type="button" data-v style="border:1px solid #888;padding:4px 8px">Xác nhận</button></div><div role="status"></div>';
      var g = el.querySelector('[data-g]'), msg = el.querySelector('[role=status]'), inputs = g.querySelectorAll('input');
      el.querySelector('[data-t]').textContent = 'Cha mẹ/người giám hộ nhận mã qua email và chỉ đưa mã khi đồng ý: ' + TEXT['g_' + purpose];
      function paint() {
        Array.prototype.forEach.call(el.querySelectorAll('[type=radio]'), function (r) { r.checked = r.value === state.age; });
        g.hidden = !(state.age === 'u16' && !state.tokens[purpose]);
        msg.textContent = state.age === 'u16' && state.tokens[purpose] ? 'Phụ huynh đã đồng ý.' : '';
      }
      el.addEventListener('change', function (e) {
        if (e.target.type !== 'radio') return;
        state.age = e.target.value; keep();
        if (!Age.ok('tracking') && Age.onBlocked) Age.onBlocked();
      });
      function call(action, extra) {
        msg.textContent = 'Đang gửi...';
        extra.action = action; extra.purpose = purpose; extra.email = inputs[0].value.trim();
        send(extra).then(function (r) { return r.json(); }).then(function (d) {
          if (d.token) { state.tokens[purpose] = d.token; state.at[purpose] = Date.now(); keep(); }
          else msg.textContent = d.status === 'success' ? 'Đã gửi mã tới phụ huynh.' : d.message;
        }).catch(function () { msg.textContent = 'Không gửi được, hãy thử lại.'; });
      }
      el.querySelector('[data-s]').addEventListener('click', function () { call('guardianCode', {}); });
      el.querySelector('[data-v]').addEventListener('click', function () { call('guardianVerify', { code: inputs[1].value.trim() }); });
      views.push(paint); paint();
    }
  };

  // Trả '' khi chưa cấu hình; ngược lại tải Turnstile và lấy một mã dùng một lần
  var botScript;
  function botToken() {
    if (!CFG.turnstileSiteKey) return Promise.resolve('');
    botScript = botScript || new Promise(function (ok, fail) {
      var s = document.createElement('script');
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      s.onload = ok; s.onerror = function () { botScript = null; s.remove(); fail(new Error('captcha')); };
      document.head.appendChild(s);
    });
    return botScript.then(function () {
      return new Promise(function (ok, fail) {
        var el = document.createElement('div');
        el.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:2147483647';
        document.body.appendChild(el);
        var id;
        function end(f, v) { setTimeout(function () { window.turnstile.remove(id); el.remove(); }, 0); f(v); }
        id = window.turnstile.render(el, {
          sitekey: CFG.turnstileSiteKey, appearance: 'interaction-only',
          callback: function (t) { end(ok, t); },
          'error-callback': function () { end(fail, new Error('captcha')); }
        });
      });
    });
  }
  window.KlyroBot = { token: botToken };

  function send(data) {
    if (data.action === 'guardianCode' || data.action === 'withdrawCode') {
      return botToken().then(function (t) { data.captcha = t; return post(data); });
    }
    return post(data);
  }
  function post(data) {
    return fetch(CFG.apiEndpoint, { method: 'POST', body: new URLSearchParams(data), keepalive: true });
  }

  var form = document.getElementById('withdraw-form');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var msg = form.querySelector('[role=status]');
    var list = Array.prototype.map.call(form.querySelectorAll('[name=p]:checked'), function (i) { return i.value; });
    msg.textContent = 'Đang gửi...';
    send({ action: 'withdraw', email: form.elements.email.value, code: form.elements.code.value, purposes: list.join(',') })
      .then(function (r) { return r.json(); })
      .then(function (d) { msg.textContent = d.message;
        if (d.status === 'success' && list.indexOf('device') !== -1 && window.KlyroDevice) window.KlyroDevice.forget(); })
      .catch(function () { msg.textContent = 'Không gửi được. Hãy email cho Klyro.'; });
  });

  var codeBtn = document.getElementById('wd-code');
  if (codeBtn) codeBtn.addEventListener('click', function () {
    var msg = form.querySelector('[role=status]');
    send({ action: 'withdrawCode', email: form.elements.email.value })
      .then(function (r) { return r.json(); })
      .then(function (d) { msg.textContent = d.status === 'success' ? 'Đã gửi mã, hãy kiểm tra email.' : d.message; })
      .catch(function () { msg.textContent = 'Không gửi được. Hãy email cho Klyro.'; });
  });

  // Banner luôn hiện; mã theo dõi chỉ chạy khi đã điền ID và khách đồng ý

  function read() {
    try {
      var c = JSON.parse(localStorage.getItem(KEY));
      var age = Date.now() - c.at;
      return c.v === CFG.policyVersion && age < (T.retentionDays || 180) * 864e5 ? c : null;
    } catch (e) { return null; }
  }

  function script(src) {
    var s = document.createElement('script'); s.async = true; s.src = src; document.head.appendChild(s);
  }

  function load(c) {
    // Không để Pixel/GA đọc email nằm trên đường dẫn
    if (/email=/i.test(location.search + location.hash)) return;
    if (c.analytics && T.gaId) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      window.gtag('config', T.gaId, { cookie_expires: (T.retentionDays || 180) * 86400, allow_google_signals: c.tracking });
      script('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(T.gaId));
    }
    if (c.tracking && T.fbPixelId) {
      var f = window.fbq = function () { f.callMethod ? f.callMethod.apply(f, arguments) : f.queue.push(arguments); };
      window._fbq = f; f.push = f; f.loaded = true; f.version = '2.0'; f.queue = [];
      f('set', 'autoConfig', false, T.fbPixelId); // không tự thu dữ liệu từ ô nhập
      f('init', T.fbPixelId); f('track', 'PageView');
      script('https://connect.facebook.net/en_US/fbevents.js');
    }
    if (c.tracking && T.tiktokPixelId) {
      var q = window.ttq = window.ttq || [];
      window.TiktokAnalyticsObject = 'ttq';
      q.methods = ['page', 'track', 'identify'];
      q.methods.forEach(function (m) { q[m] = function () { q.push([m].concat([].slice.call(arguments))); }; });
      q._i = {}; q._i[T.tiktokPixelId] = []; q._i[T.tiktokPixelId]._u = 'https://analytics.tiktok.com/i18n/pixel/events.js';
      q._t = {}; q._t[T.tiktokPixelId] = Date.now(); q._o = {}; q._o[T.tiktokPixelId] = {};
      q.page();
      script('https://analytics.tiktok.com/i18n/pixel/events.js?sdkid=' + encodeURIComponent(T.tiktokPixelId) + '&lib=ttq');
    }
  }

  function clearCookies() {
    var parts = location.hostname.split('.'), domains = [''];
    for (var i = 0; i < parts.length - 1; i++) domains.push('; domain=.' + parts.slice(i).join('.'));
    document.cookie.split(';').forEach(function (kv) {
      var name = kv.split('=')[0].trim();
      if (/^(_ga|_gid|_gat|_gcl|_fbp|_fbc|_ttp|_tt_)/.test(name)) {
        domains.forEach(function (d) { document.cookie = name + '=; max-age=0; path=/' + d; });
      }
    });
  }

  function save(analytics, tracking) {
    var old = read(), id;
    try { id = (JSON.parse(localStorage.getItem(KEY)) || {}).id; } catch (e) {}
    var c = { v: CFG.policyVersion, at: Date.now(), analytics: analytics, tracking: tracking, id: id || 'v-' + Math.random().toString(36).slice(2) + Date.now().toString(36) };
    try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {}
    var data = Age.fields('tracking');
    data.action = 'consent'; data.visitorId = c.id; data.version = c.v; data.analytics = analytics ? '1' : '0'; data.tracking = tracking ? '1' : '0';
    send(data).catch(function () {});
    box.hidden = true; open.hidden = false;
    // Rút bớt quyền: xoá cookie và tải lại để dừng mã đang chạy
    if (old && ((old.analytics && !analytics) || (old.tracking && !tracking))) { clearCookies(); location.reload(); }
    else if (!old) load(c);
    else load({ analytics: analytics && !old.analytics, tracking: tracking && !old.tracking });
  }

  var css = document.createElement('style');
  css.textContent = '#kc{position:fixed;left:12px;right:12px;bottom:12px;z-index:2147483647;max-width:640px;max-height:80vh;overflow:auto;margin:auto;padding:16px;background:#18181b;color:#e4e4e7;border:1px solid #52525b;border-radius:14px;font-size:14px;line-height:1.5}' +
    '#kc label{display:flex;gap:8px;margin-top:8px}#kc .row{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}' +
    '#kc button,#kc-open{font:inherit;font-weight:700;background:#27272a;color:#fff;border:1px solid #71717a;border-radius:8px;padding:8px 12px;cursor:pointer}#kc .row button{flex:1 1 140px}' +
    '#kc-open{position:fixed;left:12px;bottom:12px;z-index:2147483646;font-size:12px}#kc[hidden],#kc [hidden],#kc-open[hidden]{display:none}';
  document.head.appendChild(css);

  var box = document.createElement('div');
  box.id = 'kc'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Cài đặt cookie');
  box.innerHTML = '<strong>Cookie và theo dõi</strong><div>Klyro muốn dùng cookie phân tích và quảng cáo. Dữ liệu theo dõi hành vi là dữ liệu nhạy cảm, được giữ lựa chọn tối đa ' + (T.retentionDays || 180) +
    ' ngày. Bạn từ chối vẫn dùng website bình thường. <a href="privacy.html" style="text-decoration:underline">Chi tiết</a></div>' +
    '<div id="kc-opts" hidden><label><input type="checkbox" id="kc-a"><span></span></label><label><input type="checkbox" id="kc-t"><span></span></label></div>' +
    '<div id="kc-age" style="margin-top:8px"></div><div id="kc-msg" role="alert"></div>' +
    '<div class="row"><button type="button" data-a="no">Từ chối tất cả</button><button type="button" data-a="yes">Đồng ý tất cả</button><button type="button" data-a="more">Tùy chọn</button></div>';
  var open = document.createElement('button');
  open.id = 'kc-open'; open.type = 'button'; open.textContent = 'Cài đặt cookie';
  document.body.appendChild(box); document.body.appendChild(open);
  var a = box.querySelector('#kc-a'), t = box.querySelector('#kc-t'), opts = box.querySelector('#kc-opts');
  a.nextSibling.textContent = TEXT.analytics; t.nextSibling.textContent = TEXT.tracking;

  Age.mount(box.querySelector('#kc-age'), 'tracking');
  Age.onBlocked = function () { var c = read(); if (c && (c.analytics || c.tracking)) save(false, false); };
  box.addEventListener('click', function (e) {
    var act = e.target.getAttribute('data-a');
    var wants = act === 'yes' || (act === 'save' && (a.checked || t.checked));
    if (wants && !Age.ok('tracking')) { box.querySelector('#kc-msg').textContent = 'Hãy chọn độ tuổi (dưới 16 cần phụ huynh đồng ý) hoặc bấm Từ chối.'; return; }
    if (act === 'no') save(false, false);
    if (act === 'yes') save(true, true);
    if (act === 'save') save(a.checked, t.checked);
    if (act === 'more') { opts.hidden = false; e.target.setAttribute('data-a', 'save'); e.target.textContent = 'Lưu lựa chọn'; }
  });
  open.addEventListener('click', function () {
    var c = read() || {};
    a.checked = !!c.analytics; t.checked = !!c.tracking;
    box.hidden = false; open.hidden = true;
  });

  var cur = read();
  box.hidden = !!cur; open.hidden = !cur;
  if (cur) load(cur);
})();
