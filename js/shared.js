/* =============================================
   共享工具 — HS Deck
   包含：导航高亮、Toast、主题切换、防抖、
   滚动到顶、快捷键面板、工具函数
   ============================================= */

var App = (function() {
  'use strict';

  // =============================================
  // 导航 — 根据当前页 URL 高亮对应导航链接
  // =============================================
  function setActiveNav() {
    var path = location.pathname.replace(/\/$/, '').split('/').pop() || 'index.html';
    var links = document.querySelectorAll('.nav-links a');
    links.forEach(function(a) {
      var href = a.getAttribute('href');
      if (href === path || (path === '' && href === 'index.html')) {
        a.classList.add('active');
      } else {
        a.classList.remove('active');
      }
    });
  }

  // =============================================
  // Toast 提示
  // =============================================
  function toast(msg, icon) {
    icon = icon || '✅';
    var container = document.getElementById('toastContainer');
    if (!container) {
      container = document.createElement('div');
      container.className = 'toast-container';
      container.id = 'toastContainer';
      document.body.appendChild(container);
    }
    var t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = '<span class="toast-icon">' + icon + '</span> ' + msg;
    container.appendChild(t);
    setTimeout(function() { t.remove(); }, 3000);
  }

  // =============================================
  // 防抖
  // =============================================
  function debounce(fn, delay) {
    delay = delay || 300;
    var timer;
    return function() {
      var context = this, args = arguments;
      clearTimeout(timer);
      timer = setTimeout(function() { fn.apply(context, args); }, delay);
    };
  }

  // =============================================
  // 主题管理
  // =============================================
  function initTheme() {
    // 读取本地存储的主题偏好
    var saved = localStorage.getItem('hsdeck-theme');
    if (saved) {
      document.documentElement.setAttribute('data-theme', saved);
    }

    // 绑定主题切换按钮
    var btn = document.getElementById('themeToggle');
    if (!btn) return;
    btn.addEventListener('click', function() {
      var html = document.documentElement;
      var current = html.getAttribute('data-theme');
      var next = current === 'dark' ? 'light' : 'dark';
      html.setAttribute('data-theme', next);
      localStorage.setItem('hsdeck-theme', next);
      toast(next === 'light' ? '已切换到亮色模式 ☀️' : '已切换到暗色模式 🌙',
            next === 'light' ? '☀️' : '🌙');
    });
  }

  // =============================================
  // 胜率颜色判断
  // =============================================
  function getWinClass(rate) {
    if (rate >= 55) return 'win-high';
    if (rate >= 50) return 'win-mid';
    return 'win-low';
  }

  // =============================================
  // 复制文本（兼容旧浏览器）
  // =============================================
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function() {
        toast('已复制到剪贴板', '📋');
      });
    } else {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      toast('已复制到剪贴板', '📋');
    }
  }

  // =============================================
  // 格式化数字（千分位）
  // =============================================
  function formatNumber(n) {
    return n.toLocaleString();
  }

  // =============================================
  // 滚动到顶按钮初始化
  // =============================================
  function initScrollTop() {
    var btn = document.getElementById('scrollTop');
    if (!btn) return;
    window.addEventListener('scroll', function() {
      btn.classList.toggle('visible', window.scrollY > 500);
      var navbar = document.getElementById('navbar');
      if (navbar) navbar.classList.toggle('scrolled', window.scrollY > 10);
    });
    btn.addEventListener('click', function() {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // =============================================
  // 快捷键面板初始化
  // =============================================
  function initShortcuts() {
    var panel = document.getElementById('shortcutsPanel');
    var btn = document.getElementById('shortcutsBtn');
    if (!panel || !btn) return;

    btn.addEventListener('click', function() {
      panel.classList.add('show');
    });
    panel.addEventListener('click', function(e) {
      if (e.target === panel) panel.classList.remove('show');
    });
  }

  // =============================================
  // 全局初始化（DOM 加载后自动执行）
  // =============================================
  function init() {
    setActiveNav();
    initTheme();
    initScrollTop();
    initShortcuts();
  }

  // DOM 就绪后初始化
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // 公开 API
  return {
    setActiveNav: setActiveNav,
    toast: toast,
    debounce: debounce,
    initTheme: initTheme,
    getWinClass: getWinClass,
    copyText: copyText,
    formatNumber: formatNumber
  };
})();
