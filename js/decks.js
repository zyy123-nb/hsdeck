/* =============================================
   卡组推荐页 — HS Deck
   功能：fetch 加载数据、筛选、排序、渲染、
   详情弹窗、分享/复制、键盘快捷键
   ============================================= */

(function() {
  'use strict';

  // =============================================
  // 全局状态
  // =============================================
  var decks = [];
  var state = { currentClass: 'all', currentTier: 'all', currentSearch: '', currentSort: 'winRate', currentView: 'grid' };
  var isFirstRender = true;

  // =============================================
  // 数字递增动画
  // =============================================
  function animateCount(el) {
    var target = parseInt(el.dataset.target);
    var current = 0;
    var duration = 800;
    var start = performance.now();
    function tick(now) {
      var progress = Math.min((now - start) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      current = Math.round(target * eased);
      el.textContent = current;
      if (progress < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  // =============================================
  // 模拟在线人数
  // =============================================
  function initOnlineCount() {
    var el = document.getElementById('onlineCount');
    if (!el) return;
    var base = 80 + Math.floor(Math.random() * 60);
    el.textContent = base;
    setInterval(function() {
      var delta = Math.floor(Math.random() * 20) - 10;
      el.textContent = Math.max(50, Math.min(200, parseInt(el.textContent) + delta));
    }, 6000);
  }

  // =============================================
  // 排序
  // =============================================
  function sortDecks(arr) {
    if (state.currentSort === 'winRate') return arr.sort(function(a, b) { return b.winRate - a.winRate; });
    if (state.currentSort === 'dust')    return arr.sort(function(a, b) { return a.dust - b.dust; });
    if (state.currentSort === 'name')    return arr.sort(function(a, b) { return a.name.localeCompare(b.name, 'zh'); });
    return arr;
  }

  // =============================================
  // 更新统计数字
  // =============================================
  function updateStats(filtered) {
    if (isFirstRender) return;
    var s = filtered.filter(function(d) { return d.tier === 'S'; }).length;
    var a = filtered.filter(function(d) { return d.tier === 'A'; }).length;
    var b = filtered.filter(function(d) { return d.tier === 'B'; }).length;
    document.getElementById('countAll').textContent = filtered.length;
    document.getElementById('countS').textContent = s;
    document.getElementById('countA').textContent = a;
    document.getElementById('countB').textContent = b;
  }

  // =============================================
  // 渲染卡组卡片
  // =============================================
  function render() {
    var filtered = decks.filter(function(d) {
      if (state.currentClass !== 'all' && d.hero !== state.currentClass) return false;
      if (state.currentTier !== 'all' && d.tier !== state.currentTier) return false;
      if (state.currentSearch && d.name.indexOf(state.currentSearch) === -1 && d.hero.indexOf(state.currentSearch) === -1) return false;
      return true;
    });
    filtered = sortDecks(filtered.slice());

    document.getElementById('resultCount').textContent = filtered.length + ' 套';

    var grid = document.getElementById('deckGrid');
    grid.classList.toggle('list', state.currentView === 'list');

    if (filtered.length === 0) {
      grid.innerHTML = '<div class="no-result" style="grid-column:1/-1;"><div class="icon-wrap">🔍</div><h3>没有找到匹配的卡组</h3><p>试试调整筛选条件或搜索关键词</p><button class="btn btn-outline" onclick="resetAllFilters()">重置全部筛选</button></div>';
    } else {
      grid.innerHTML = filtered.map(function(d, i) {
        return '<div class="deck-card" style="animation-delay:' + (i * 0.04) + 's" data-name="' + d.name + '">'
          + '<div class="card-shimmer"></div>'
          + '<div class="deck-header">'
          + '<span class="deck-class"><span class="class-icon">' + d.icon + '</span> ' + d.hero + '</span>'
          + '<span class="tier-badge tier-' + d.tier + '">' + d.tier + '</span>'
          + '</div>'
          + '<div class="deck-name">' + d.name + '</div>'
          + '<div class="deck-tags">' + d.tags.map(function(t) { return '<span class="tag">' + t + '</span>'; }).join('') + '</div>'
          + '<div class="deck-stats">'
          + '<span>胜率 <span class="stat-value ' + App.getWinClass(d.winRate) + '">' + d.winRate + '%</span></span>'
          + '<span>费用 <span class="stat-value">' + App.formatNumber(d.dust) + '</span></span>'
          + '</div>'
          + '<div class="deck-desc">' + d.desc + '</div>'
          + '<div class="deck-footer">'
          + '<span class="view-detail">查看详情 →</span>'
          + '<div class="card-actions">'
          + '<button class="card-action-btn share-btn" title="分享">🔗</button>'
          + '<button class="card-action-btn copy-btn" title="复制信息">📝</button>'
          + '</div>'
          + '</div>'
          + '</div>';
      }).join('');

      // 绑定卡片点击事件
      grid.querySelectorAll('.deck-card').forEach(function(card) {
        card.addEventListener('click', function(e) {
          // 如果点击的是操作按钮，不打开弹窗
          if (e.target.closest('.card-actions')) return;
          openModal(card.dataset.name);
        });
      });
      // 绑定分享和复制按钮
      grid.querySelectorAll('.share-btn').forEach(function(btn) {
        btn.addEventListener('click', function(e) {
          e.stopPropagation();
          var name = this.closest('.deck-card').dataset.name;
          shareDeck(name);
        });
      });
      grid.querySelectorAll('.copy-btn').forEach(function(btn) {
        btn.addEventListener('click', function(e) {
          e.stopPropagation();
          var name = this.closest('.deck-card').dataset.name;
          copyDeckInfo(name);
        });
      });
    }

    updateStats(filtered);
  }

  // =============================================
  // 详情弹窗
  // =============================================
  function openModal(name) {
    var deck = decks.find(function(d) { return d.name === name; });
    if (!deck) return;

    var winColor = deck.winRate >= 55 ? 'var(--green)' : deck.winRate >= 50 ? 'var(--accent)' : 'var(--red)';

    document.getElementById('modalContent').innerHTML =
      '<button class="modal-close" id="modalCloseBtn" aria-label="关闭">✕</button>'
      + '<div class="modal-header">'
      + '<div><div class="modal-class"><span class="big-icon">' + deck.icon + '</span> ' + deck.hero + '</div>'
      + '<div class="modal-name">' + deck.name + '</div></div>'
      + '<span class="modal-tier tier-badge tier-' + deck.tier + '" style="font-size:18px;padding:8px 18px;">' + deck.tier + ' 级</span>'
      + '</div>'
      + '<div class="modal-stats">'
      + '<div class="modal-stat-card"><div class="num" style="color:' + winColor + '">' + deck.winRate + '%</div><div class="lbl">胜率</div></div>'
      + '<div class="modal-stat-card"><div class="num" style="color:var(--accent)">' + App.formatNumber(deck.dust) + '</div><div class="lbl">奥术之尘</div></div>'
      + '<div class="modal-stat-card"><div class="num" style="color:var(--text)">' + deck.tags.join(' / ') + '</div><div class="lbl">卡组类型</div></div>'
      + '</div>'
      + '<p class="modal-desc">' + deck.desc + '</p>'
      + '<div class="modal-section"><h3>核心单卡</h3><div class="key-card-grid">'
      + deck.keyCards.map(function(c) { return '<span class="key-card"><span class="mana">' + c.cost + '</span> ' + c.name + '</span>'; }).join('')
      + '</div></div>'
      + '<div class="modal-section"><h3>对局优劣</h3><div class="matchup-row">'
      + '<div class="matchup-col"><h4 class="matchup-good">✅ 优势对局</h4>' + deck.goodVs.map(function(m) { return '<div class="matchup-item">🟢 ' + m + '</div>'; }).join('') + '</div>'
      + '<div class="matchup-col"><h4 class="matchup-bad">❌ 劣势对局</h4>' + deck.badVs.map(function(m) { return '<div class="matchup-item">🔴 ' + m + '</div>'; }).join('') + '</div>'
      + '</div></div>'
      + '<div class="modal-actions">'
      + '<button class="btn btn-primary" id="modalShareBtn">🔗 分享卡组</button>'
      + '<button class="btn btn-outline" id="modalCopyBtn">📝 复制卡组信息</button>'
      + '</div>';

    // 绑定弹窗内按钮
    document.getElementById('modalCloseBtn').addEventListener('click', closeModal);
    document.getElementById('modalShareBtn').addEventListener('click', function() { shareDeck(deck.name); });
    document.getElementById('modalCopyBtn').addEventListener('click', function() { copyDeckInfo(deck.name); });

    document.getElementById('modalOverlay').classList.add('show');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    document.getElementById('modalOverlay').classList.remove('show');
    document.body.style.overflow = '';
  }

  // 分享
  function shareDeck(name) {
    var deck = decks.find(function(d) { return d.name === name; });
    if (!deck) return;
    var text = '🔥 ' + deck.name + '（' + deck.hero + '·' + deck.tier + '级）\n胜率 ' + deck.winRate + '% | 费用 ' + deck.dust + '\n' + deck.desc + '\n\n来源：HS Deck';
    App.copyText(text);
  }

  // 复制卡组信息
  function copyDeckInfo(name) {
    var deck = decks.find(function(d) { return d.name === name; });
    if (!deck) return;
    var text = '【' + deck.name + '】' + deck.hero + ' ' + deck.tier + '级\n胜率：' + deck.winRate + '% 费用：' + deck.dust + '\n核心卡：' + deck.keyCards.map(function(c) { return c.name; }).join('、') + '\n优势对局：' + deck.goodVs.join('、') + '\n劣势对局：' + deck.badVs.join('、') + '\n\n' + deck.desc;
    App.copyText(text);
  }

  // 重置筛选
  window.resetAllFilters = function() {
    state.currentClass = 'all'; state.currentTier = 'all';
    state.currentSearch = '';
    document.getElementById('searchInput').value = '';
    var activeBtns = document.querySelectorAll('.filter-btn.active');
    activeBtns.forEach(function(b) { b.classList.remove('active'); });
    var allBtns = document.querySelectorAll('.filter-btn[data-value="all"]');
    allBtns.forEach(function(b) { b.classList.add('active'); });
    render();
  };

  // =============================================
  // 加载数据并初始化
  // =============================================
  function loadDecks() {
    var bar = document.getElementById('loadingBar');
    bar.style.width = '30%';

    setTimeout(function() { bar.style.width = '70%'; }, 200);

    fetch('data/decks.json')
      .then(function(resp) {
        if (!resp.ok) throw new Error('HTTP ' + resp.status);
        return resp.json();
      })
      .then(function(data) {
        decks = data;
        bar.style.width = '100%';
        setTimeout(function() { bar.style.opacity = '0'; bar.style.transition = 'opacity 0.4s'; }, 200);

        // 延迟渲染 + 数字递增动画
        setTimeout(function() {
          render();
          // 数字递增
          var targets = { countAll: 22, countS: 4, countA: 10, countB: 8 };
          ['countAll', 'countS', 'countA', 'countB'].forEach(function(id) {
            var el = document.getElementById(id);
            el.textContent = '0';
            el.dataset.target = targets[id];
            animateCount(el);
          });
          isFirstRender = false;
        }, 150);
      })
      .catch(function(err) {
        console.error('卡组数据加载失败:', err);
        document.getElementById('deckGrid').innerHTML = '<div class="no-result" style="grid-column:1/-1;"><div class="icon-wrap">⚠️</div><h3>数据加载失败</h3><p>请刷新页面重试（' + err.message + '）</p></div>';
        bar.style.width = '100%';
        bar.style.background = 'var(--red)';
      });
  }

  // =============================================
  // 事件绑定
  // =============================================

  // 弹窗关闭 — 点击遮罩层
  document.getElementById('modalOverlay').addEventListener('click', function(e) {
    if (e.target === this) closeModal();
  });

  // 筛选按钮 — 事件委托
  document.getElementById('filterBar').addEventListener('click', function(e) {
    if (!e.target.classList.contains('filter-btn')) return;
    var btn = e.target;
    var type = btn.dataset.type;
    var value = btn.dataset.value;

    var siblings = document.querySelectorAll('.filter-bar [data-type="' + type + '"]');
    siblings.forEach(function(b) { b.classList.remove('active'); });
    btn.classList.add('active');

    if (type === 'class') state.currentClass = value;
    if (type === 'tier')  state.currentTier  = value;

    var bar = document.getElementById('loadingBar');
    bar.style.width = '50%'; bar.style.opacity = '1';
    setTimeout(function() {
      render();
      bar.style.width = '100%';
      setTimeout(function() { bar.style.opacity = '0'; }, 200);
    }, 80);
  });

  // 搜索
  document.getElementById('searchInput').addEventListener('input', function() {
    state.currentSearch = this.value.trim();
    render();
  });

  // 清除搜索
  document.getElementById('clearSearch').addEventListener('click', function() {
    var input = document.getElementById('searchInput');
    input.value = '';
    state.currentSearch = '';
    render();
    input.focus();
  });

  // 排序
  document.getElementById('sortSelect').addEventListener('change', function() {
    state.currentSort = this.value;
    render();
  });

  // 视图切换
  document.querySelectorAll('.view-toggle').forEach(function(btn) {
    btn.addEventListener('click', function() {
      document.querySelectorAll('.view-toggle').forEach(function(b) { b.classList.remove('active'); });
      this.classList.add('active');
      state.currentView = this.dataset.view;
      render();
    });
  });

  // 键盘快捷键
  document.addEventListener('keydown', function(e) {
    // / 聚焦搜索
    if (e.key === '/' && document.activeElement !== document.getElementById('searchInput') && document.activeElement && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
      e.preventDefault();
      document.getElementById('searchInput').focus();
      document.getElementById('searchInput').select();
    }
    // Esc 关闭弹窗 / 清除筛选
    if (e.key === 'Escape') {
      if (document.getElementById('modalOverlay').classList.contains('show')) {
        closeModal();
      } else {
        resetAllFilters();
      }
    }
    // Ctrl+T 切换主题
    if (e.key === 't' && e.ctrlKey) {
      e.preventDefault();
      document.getElementById('themeToggle').click();
    }
    // ? 打开快捷键面板
    if (e.key === '?' && document.activeElement && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
      e.preventDefault();
      document.getElementById('shortcutsPanel').classList.add('show');
    }
    // Ctrl+R 随机卡组
    if (e.key === 'r' && e.ctrlKey && decks.length > 0) {
      e.preventDefault();
      var random = decks[Math.floor(Math.random() * decks.length)];
      openModal(random.name);
      App.toast('随机推荐：' + random.name, '🎲');
    }
  });

  // 卡片鼠标跟踪光晕
  document.addEventListener('mousemove', function(e) {
    document.querySelectorAll('.deck-card:hover').forEach(function(card) {
      var rect = card.getBoundingClientRect();
      var x = ((e.clientX - rect.left) / rect.width) * 100;
      var y = ((e.clientY - rect.top) / rect.height) * 100;
      card.style.setProperty('--mx', x + '%');
      card.style.setProperty('--my', y + '%');
    });
  });

  // =============================================
  // 启动
  // =============================================
  initOnlineCount();
  loadDecks();

})();
