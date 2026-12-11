/* 建站工坊 · 安装引导 PWA 助手 · 20261211d
   做四件事：
   1) 注册 Service Worker（装成 App 后能离线打开）
   2) 接住 beforeinstallprompt，把「安装」变成一次点击
   3) 给 iOS / 不支持一键安装的浏览器一份可照做的步骤
   4) 暴露 window.WR_PWA，任何页面都能调用

   没做二维码：手机上本来就能直接装，「复制链接」比扫码更好用，
   也免得图片依赖第三方服务。 */
(function () {
  'use strict';
  if (window.__wrPwaLoaded) return;
  window.__wrPwaLoaded = true;

  var ua = navigator.userAgent || '';
  var isIOS = /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isAndroid = /Android/i.test(ua);
  var isSafari = /^((?!chrome|android|crios|fxios|edg).)*safari/i.test(ua);
  var deferred = null;
  var installed = isStandalone();

  function isStandalone() {
    try {
      return window.matchMedia('(display-mode: standalone)').matches ||
        window.matchMedia('(display-mode: window-controls-overlay)').matches ||
        window.navigator.standalone === true;
    } catch (e) { return false; }
  }
  function isSecure() {
    return location.protocol === 'https:' ||
      location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  }

  /* ---------- 1 注册 Service Worker ---------- */
  var swReady = null;
  if ('serviceWorker' in navigator && isSecure()) {
    swReady = navigator.serviceWorker.register('sw.js', { scope: './' })
      .then(function (reg) { return reg; })
      .catch(function (err) {
        if (window.console) console.warn('[pwa] Service Worker 注册失败：', err && err.message);
        return null;
      });
  }

  /* ---------- 2 安装事件 ---------- */
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferred = e;
    refreshButtons();
  });
  window.addEventListener('appinstalled', function () {
    installed = true;
    deferred = null;
    refreshButtons();
    toast('已安装，桌面 / 主屏上可以打开了');
    closeModal();
  });
  try {
    window.matchMedia('(display-mode: standalone)').addEventListener('change', function (ev) {
      installed = ev.matches;
      refreshButtons();
    });
  } catch (e) {}

  /* ---------- 样式 ---------- */
  var CSS = [
    '.wrp-mask{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;',
    'padding:18px;background:rgba(4,9,18,.72);backdrop-filter:blur(6px);opacity:0;pointer-events:none;transition:opacity .22s}',
    '.wrp-mask.is-on{opacity:1;pointer-events:auto}',
    '.wrp-box{width:min(460px,100%);max-height:88vh;overflow:auto;border-radius:18px;',
    'background:linear-gradient(180deg,#132238,#0a1220);border:1px solid rgba(120,170,230,.24);',
    'box-shadow:0 24px 70px rgba(0,0,0,.5);color:#e6f0ff;font-size:14px;line-height:1.7;',
    'transform:translateY(10px) scale(.985);transition:transform .22s}',
    '.wrp-mask.is-on .wrp-box{transform:none}',
    '.wrp-hd{display:flex;align-items:center;gap:12px;padding:18px 20px 14px;border-bottom:1px solid rgba(120,170,230,.14)}',
    '.wrp-hd img{width:42px;height:42px;border-radius:11px;display:block}',
    '.wrp-hd b{display:block;font-size:16px;font-weight:800;letter-spacing:-.01em}',
    '.wrp-hd span{display:block;font-size:11.5px;opacity:.58;margin-top:2px}',
    '.wrp-x{margin-left:auto;width:30px;height:30px;border:0;border-radius:9px;background:rgba(255,255,255,.07);',
    'color:#cfe0f7;font-size:14px;line-height:1;cursor:pointer}',
    '.wrp-x:hover{background:rgba(255,255,255,.14)}',
    '.wrp-body{padding:16px 20px 18px}',
    '.wrp-state{display:flex;align-items:center;gap:8px;padding:9px 12px;border-radius:10px;margin-bottom:14px;',
    'font-size:12.5px;background:rgba(59,130,246,.13);border:1px solid rgba(59,130,246,.26);color:#bcd6ff}',
    '.wrp-state.is-ok{background:rgba(34,197,94,.13);border-color:rgba(34,197,94,.3);color:#b7f3cf}',
    '.wrp-tabs{display:flex;gap:6px;margin-bottom:14px}',
    '.wrp-tabs button{flex:1;border:1px solid rgba(120,170,230,.2);background:rgba(255,255,255,.04);',
    'color:#a9c0dc;font-size:12px;padding:7px 4px;border-radius:9px;cursor:pointer;line-height:1.4}',
    '.wrp-tabs button.on{background:rgba(59,130,246,.22);border-color:rgba(59,130,246,.6);color:#fff;font-weight:600}',
    '.wrp-steps{display:none;margin:0;padding:0 0 0 2px;list-style:none}',
    '.wrp-steps.is-on{display:block}',
    '.wrp-steps li{display:flex;gap:9px;padding:7px 0;font-size:12.5px;color:#c6d6ea}',
    '.wrp-steps i{flex:0 0 20px;height:20px;border-radius:50%;background:rgba(59,130,246,.2);color:#8fc0ff;',
    'font-style:normal;font-size:11px;font-weight:700;display:grid;place-items:center;margin-top:2px}',
    '.wrp-steps code{background:rgba(255,255,255,.08);border-radius:4px;padding:1px 5px;font-size:11.5px}',
    '.wrp-acts{display:flex;gap:8px;margin-top:16px}',
    '.wrp-btn{flex:1;height:40px;border:0;border-radius:10px;font-size:13px;font-weight:700;cursor:pointer;',
    'background:rgba(255,255,255,.08);color:#dbe8fa}',
    '.wrp-btn:hover{background:rgba(255,255,255,.14)}',
    '.wrp-btn.is-main{background:linear-gradient(135deg,#3b82f6,#2563eb);color:#fff;box-shadow:0 6px 20px rgba(37,99,235,.4)}',
    '.wrp-btn.is-main:hover{background:linear-gradient(135deg,#4f92ff,#2f6df0)}',
    '.wrp-btn[disabled]{opacity:.45;cursor:default;box-shadow:none}',
    '.wrp-note{margin:12px 0 0;font-size:11.5px;line-height:1.65;opacity:.5}',
    '.wrp-toast{position:fixed;left:50%;bottom:28px;transform:translate(-50%,14px);z-index:2147483001;',
    'padding:9px 16px;border-radius:10px;background:rgba(15,26,44,.96);border:1px solid rgba(120,170,230,.3);',
    'color:#dceaff;font-size:12.5px;opacity:0;transition:all .24s;pointer-events:none;white-space:nowrap}',
    '.wrp-toast.is-on{opacity:1;transform:translate(-50%,0)}'
  ].join('');

  function injectStyle() {
    if (document.getElementById('wrpStyle')) return;
    var st = document.createElement('style');
    st.id = 'wrpStyle';
    st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  var toastEl = null, toastTimer = 0;
  function toast(msg) {
    if (!document.body) return;
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'wrp-toast';
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-on'); }, 2200);
  }

  /* ---------- 弹层 ---------- */
  var mask = null, tabKey = '';

  function guessTab() {
    if (isStandalone()) return 'desktop';
    if (isIOS) return 'ios';
    if (isAndroid) return 'android';
    return 'desktop';
  }

  var TABS = [
    { k: 'android', n: 'Android' },
    { k: 'ios', n: 'iPhone / iPad' },
    { k: 'desktop', n: '电脑' }
  ];

  function stepsHTML() {
    return '' +
      '<ul class="wrp-steps" data-wrp-steps="android">' +
        '<li><i>1</i><span>用 <b>Chrome / Edge</b> 打开本站（微信、QQ 内置浏览器装不了）。</span></li>' +
        '<li><i>2</i><span>点右上角 <code>⋮</code> 菜单，选 <b>「安装应用」</b> 或 <b>「添加到主屏幕」</b>。</span></li>' +
        '<li><i>3</i><span>确认后，桌面会出现「建站工坊」图标，点开是全屏的，不带地址栏。</span></li>' +
      '</ul>' +
      '<ul class="wrp-steps" data-wrp-steps="ios">' +
        '<li><i>1</i><span>必须用 <b>Safari</b> 打开（其他浏览器 iOS 上装不了）。</span></li>' +
        '<li><i>2</i><span>点底部中间的 <b>分享</b> 按钮（方框 + 向上箭头）。</span></li>' +
        '<li><i>3</i><span>往下滑，选 <b>「添加到主屏幕」</b>，再点右上角「添加」。</span></li>' +
        '<li><i>4</i><span>主屏出现图标，打开后全屏运行，和原生 App 一样。</span></li>' +
      '</ul>' +
      '<ul class="wrp-steps" data-wrp-steps="desktop">' +
        '<li><i>1</i><span>用 <b>Chrome / Edge</b> 打开本站。</span></li>' +
        '<li><i>2</i><span>点地址栏右侧的 <b>安装</b> 图标（显示器带下箭头），或菜单里的「安装建站工坊」。</span></li>' +
        '<li><i>3</i><span>装好后是一个独立窗口，任务栏 / 程序坞里能直接启动，不占浏览器标签。</span></li>' +
        '<li><i>4</i><span>想放桌面就再右键图标「创建快捷方式」。</span></li>' +
      '</ul>';
  }

  function buildMask() {
    if (mask) return mask;
    injectStyle();
    mask = document.createElement('div');
    mask.className = 'wrp-mask';
    mask.innerHTML =
      '<div class="wrp-box" role="dialog" aria-modal="true" aria-label="安装建站工坊">' +
        '<div class="wrp-hd">' +
          '<img src="icon-maskable-192.png" alt="">' +
          '<div><b>建站工坊 · App</b><span>手机和电脑都能装，装完是独立窗口</span></div>' +
          '<button class="wrp-x" type="button" data-wrp="close" aria-label="关闭">✕</button>' +
        '</div>' +
        '<div class="wrp-body">' +
          '<div class="wrp-state" data-wrp-state></div>' +
          '<div class="wrp-tabs">' + TABS.map(function (t) {
            return '<button type="button" data-wrp-tab="' + t.k + '">' + t.n + '</button>';
          }).join('') + '</div>' +
          stepsHTML() +
          '<div class="wrp-acts">' +
            '<button class="wrp-btn is-main" type="button" data-wrp="do">一键安装</button>' +
            '<button class="wrp-btn" type="button" data-wrp="copy">复制链接</button>' +
          '</div>' +
          '<p class="wrp-note">不占应用商店、不用等审核，装完随网站自动更新。' +
            '安装后可以离线打开编辑器，画布和素材都在本地。</p>' +
        '</div>' +
      '</div>';
    document.body.appendChild(mask);

    mask.addEventListener('click', function (e) {
      if (e.target === mask) { closeModal(); return; }
      var tab = e.target.closest ? e.target.closest('[data-wrp-tab]') : null;
      if (tab) { setTab(tab.getAttribute('data-wrp-tab')); return; }
      var btn = e.target.closest ? e.target.closest('[data-wrp]') : null;
      if (!btn) return;
      var act = btn.getAttribute('data-wrp');
      if (act === 'close') closeModal();
      else if (act === 'do') doInstall();
      else if (act === 'copy') copyLink();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && mask && mask.classList.contains('is-on')) closeModal();
    });
    return mask;
  }

  function setTab(k) {
    tabKey = k;
    if (!mask) return;
    [].slice.call(mask.querySelectorAll('[data-wrp-tab]')).forEach(function (b) {
      b.classList.toggle('on', b.getAttribute('data-wrp-tab') === k);
    });
    [].slice.call(mask.querySelectorAll('[data-wrp-steps]')).forEach(function (u) {
      u.classList.toggle('is-on', u.getAttribute('data-wrp-steps') === k);
    });
  }

  function stateText() {
    if (installed) return { ok: true, t: '已经装在你的设备上了，可以直接从桌面 / 主屏启动。' };
    // iOS 无论浏览器怎么说都得走「分享 → 添加到主屏幕」，先给准确的那句
    if (isIOS) return { ok: false, t: 'iOS 需要用 Safari 手动添加，照下面几步做。' };
    if (deferred) return { ok: true, t: '这台设备支持一键安装，点下面的按钮即可。' };
    return { ok: false, t: '当前浏览器没开放一键安装，照下面步骤操作即可。' };
  }

  function refreshMask() {
    if (!mask) return;
    var s = stateText();
    var box = mask.querySelector('[data-wrp-state]');
    box.className = 'wrp-state' + (s.ok ? ' is-ok' : '');
    box.textContent = s.t;
    var doBtn = mask.querySelector('[data-wrp="do"]');
    if (doBtn) {
      doBtn.disabled = installed ? true : (isIOS ? true : !deferred);
      doBtn.textContent = installed ? '已安装'
        : (isIOS ? 'iOS 需手动添加' : (deferred ? '一键安装' : '按下面步骤操作'));
    }
    if (!tabKey) setTab(guessTab());
  }

  function openModal() {
    buildMask();
    mask.classList.add('is-on');
    refreshMask();
    setTab(guessTab());
  }
  function closeModal() {
    if (mask) mask.classList.remove('is-on');
  }

  function doInstall() {
    if (!deferred) {
      var s = stateText();
      toast(s.ok ? '按下面的步骤操作即可' : '按下面步骤操作即可');
      return;
    }
    var d = deferred;
    deferred = null;
    d.prompt();
    (d.userChoice || Promise.resolve()).then(function (res) {
      if (res && res.outcome === 'accepted') {
        installed = true;
        toast('正在安装…');
      } else {
        deferred = d;
        toast('已取消，随时可以再装');
      }
      refreshButtons();
      refreshMask();
    }).catch(function () { deferred = d; refreshButtons(); });
  }

  function copyLink() {
    var url = location.origin + location.pathname + (location.pathname === '/editor.html' ? '?source=pwa' : '');
    function done(ok) {
      toast(ok ? '链接已复制，发到手机上打开即可安装' : '复制失败，手动复制地址栏链接吧');
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () { done(true); }, function () { done(false); });
      return;
    }
    try {
      var ta = document.createElement('textarea');
      ta.value = url;
      ta.style.cssText = 'position:fixed;left:-9999px';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand && document.execCommand('copy');
      document.body.removeChild(ta);
      done(!!ok);
    } catch (e) { done(false); }
  }

  /* ---------- 按钮状态 ---------- */
  function refreshButtons() {
    var list = document.querySelectorAll('[data-pwa]');
    [].slice.call(list).forEach(function (el) {
      var act = el.getAttribute('data-pwa');
      if (act !== 'install' && act !== 'open') return;
      el.classList.toggle('is-pwa-off', installed);
      if (installed) {
        el.setAttribute('title', '已安装');
      } else if (deferred) {
        el.setAttribute('title', '一键安装到这台设备');
      } else {
        el.setAttribute('title', '查看在当前设备上的安装方法');
      }
    });
  }

  function boot() {
    injectStyle();
    refreshButtons();
    document.addEventListener('click', function (e) {
      var el = e.target.closest ? e.target.closest('[data-pwa]') : null;
      if (!el) return;
      e.preventDefault();
      var act = el.getAttribute('data-pwa');
      if (act === 'open') { openModal(); return; }
      if (act === 'install') {
        if (installed) { toast('已经装好了'); return; }
        if (deferred) { doInstall(); return; }
        openModal();
      }
    }, true);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('controllerchange', function () {
        // 首次安装后接管，不打扰用户
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  window.WR_PWA = {
    open: openModal,
    close: closeModal,
    prompt: doInstall,
    copy: copyLink,
    isInstalled: function () { return installed; },
    canInstall: function () { return !!deferred; },
    isIOS: function () { return isIOS; },
    sw: swReady,
    toast: toast
  };
})();
