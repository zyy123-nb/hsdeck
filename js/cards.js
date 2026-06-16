/* =============================================
   卡牌查询页 — HS Deck
   功能：fetch 加载卡牌数据、多维筛选、
   搜索防抖、卡牌卡片渲染
   ============================================= */

(function() {
  'use strict';

  // =============================================
  // 状态
  // =============================================
  var cards = [];
  var filters = {
    search: '',
    class: 'all',
    costMin: 'all',
    costMax: 'all',
    rarity: 'all',
    type: 'all',
    set: 'all',
    mechanics: []
  };

  // =============================================
  // 获取所有扩展包列表（去重排序）
  // =============================================
  function populateSetFilter() {
    var sets = [];
    cards.forEach(function(c) {
      if (sets.indexOf(c.set) === -1) sets.push(c.set);
    });
    sets.sort();

    var select = document.getElementById('setFilter');
    // 保留第一个 "全部" option
    sets.forEach(function(s) {
      var opt = document.createElement('option');
      opt.value = s;
      opt.textContent = s;
      select.appendChild(opt);
    });
  }

  // =============================================
  // 多维筛选
  // =============================================
  function filterCards() {
    return cards.filter(function(card) {
      // 名称/效果搜索（模糊匹配）
      if (filters.search) {
        var q = filters.search.toLowerCase();
        if (card.name.toLowerCase().indexOf(q) === -1 &&
            card.effect.toLowerCase().indexOf(q) === -1) {
          return false;
        }
      }
      // 职业
      if (filters.class !== 'all' && card.class !== filters.class) return false;
      // 费用范围
      if (filters.costMin !== 'all') {
        var min = parseInt(filters.costMin);
        if (filters.costMin === '7') { min = 7; }
        if (card.cost < min) return false;
      }
      if (filters.costMax !== 'all') {
        var max = parseInt(filters.costMax);
        if (filters.costMax === '7') { max = 99; }
        if (card.cost > max) return false;
      }
      // 稀有度
      if (filters.rarity !== 'all' && card.rarity !== filters.rarity) return false;
      // 类型
      if (filters.type !== 'all' && card.type !== filters.type) return false;
      // 扩展包
      if (filters.set !== 'all' && card.set !== filters.set) return false;
      // 机制（AND 逻辑：选中的机制都必须有）
      if (filters.mechanics.length > 0) {
        for (var i = 0; i < filters.mechanics.length; i++) {
          if (card.mechanics.indexOf(filters.mechanics[i]) === -1) return false;
        }
      }
      return true;
    });
  }

  // =============================================
  // 渲染卡牌
  // =============================================
  function render() {
    var filtered = filterCards();
    var sorted = filtered.slice().sort(function(a, b) { return a.cost - b.cost || a.name.localeCompare(b.name, 'zh'); });

    document.getElementById('filterResult').textContent = sorted.length + ' 张';

    var grid = document.getElementById('cardsGrid');

    if (sorted.length === 0) {
      grid.innerHTML = '<div class="no-result" style="grid-column:1/-1;"><div class="icon-wrap">🔍</div><h3>没有找到匹配的卡牌</h3><p>试试调整筛选条件</p></div>';
      return;
    }

    grid.innerHTML = sorted.map(function(c, i) {
      var raceStr = c.race ? ' · ' + c.race : '';
      var statsStr = '';
      if (c.attack !== null && c.health !== null) {
        statsStr = '<span class="card-stat">' + c.attack + '/' + c.health + '</span>';
      }
      if (c.type === '武器' && c.attack !== null) {
        statsStr = '<span class="card-stat">' + c.attack + '/' + c.health + '</span>';
      }

      return '<div class="card-item rarity-' + c.rarity + '" style="animation-delay:' + (i * 0.02) + 's">'
        + '<div class="card-top">'
        + '<span class="card-cost">' + c.cost + '</span>'
        + '<span class="card-name">' + c.name + '</span>'
        + '<span class="card-type-tag">' + c.type + (c.race ? '/' + c.race : '') + '</span>'
        + '</div>'
        + '<div class="card-mid">'
        + '<span class="card-class-tag">' + c.class + '</span>'
        + '<span class="card-rarity-tag rarity-' + c.rarity + '-tag">' + c.rarity + '</span>'
        + statsStr
        + '</div>'
        + '<div class="card-effect">' + c.effect + '</div>'
        + '<div class="card-bottom">'
        + '<span class="card-set-tag">' + c.set + '</span>'
        + '</div>'
        + '</div>';
    }).join('');
  }

  // =============================================
  // 加载数据
  // =============================================
  function loadCards() {
    var bar = document.getElementById('loadingBar');
    bar.style.width = '40%';

    fetch('data/cards.json')
      .then(function(resp) {
        if (!resp.ok) throw new Error('HTTP ' + resp.status);
        return resp.json();
      })
      .then(function(data) {
        cards = data;
        bar.style.width = '100%';
        setTimeout(function() { bar.style.opacity = '0'; bar.style.transition = 'opacity 0.4s'; }, 200);

        populateSetFilter();
        render();
      })
      .catch(function(err) {
        console.error('卡牌数据加载失败:', err);
        document.getElementById('cardsGrid').innerHTML = '<div class="no-result" style="grid-column:1/-1;"><div class="icon-wrap">⚠️</div><h3>数据加载失败</h3><p>请刷新页面重试（' + err.message + '）</p></div>';
        bar.style.width = '100%';
        bar.style.background = 'var(--red)';
      });
  }

  // =============================================
  // 事件绑定
  // =============================================

  // 搜索（带防抖）
  var searchInput = document.getElementById('cardSearchInput');
  searchInput.addEventListener('input', App.debounce(function() {
    filters.search = this.value.trim();
    render();
  }, 300));

  // 清除搜索
  document.getElementById('heroSearchClear').addEventListener('click', function() {
    searchInput.value = '';
    filters.search = '';
    render();
    searchInput.focus();
  });

  // 筛选按钮 — 事件委托
  document.getElementById('filterSection').addEventListener('click', function(e) {
    if (!e.target.classList.contains('filter-btn')) return;
    var btn = e.target;
    var filterType = btn.dataset.filter;
    var value = btn.dataset.value;

    if (filterType === 'mechanic') {
      // 机制多选：切换
      btn.classList.toggle('active');
      if (btn.classList.contains('active')) {
        filters.mechanics.push(value);
      } else {
        var idx = filters.mechanics.indexOf(value);
        if (idx > -1) filters.mechanics.splice(idx, 1);
      }
    } else {
      // 单选：取消同类其他按钮
      var siblings = document.querySelectorAll('.filter-btn[data-filter="' + filterType + '"]');
      siblings.forEach(function(b) { b.classList.remove('active'); });
      btn.classList.add('active');

      if (filterType === 'class') filters.class = value;
      if (filterType === 'rarity') filters.rarity = value;
      if (filterType === 'type') filters.type = value;
    }
    render();
  });

  // 费用筛选
  document.getElementById('costMin').addEventListener('change', function() {
    filters.costMin = this.value;
    render();
  });
  document.getElementById('costMax').addEventListener('change', function() {
    filters.costMax = this.value;
    render();
  });

  // 扩展包筛选
  document.getElementById('setFilter').addEventListener('change', function() {
    filters.set = this.value;
    render();
  });

  // =============================================
  // 键盘快捷键
  // =============================================
  document.addEventListener('keydown', function(e) {
    if (e.key === '/' && document.activeElement !== searchInput && document.activeElement && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
      e.preventDefault();
      searchInput.focus();
      searchInput.select();
    }
    if (e.key === 't' && e.ctrlKey) {
      e.preventDefault();
      var themeBtn = document.getElementById('themeToggle');
      if (themeBtn) themeBtn.click();
    }
    if (e.key === '?' && document.activeElement && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
      e.preventDefault();
      var panel = document.getElementById('shortcutsPanel');
      if (panel) panel.classList.add('show');
    }
  });

  // =============================================
  // 启动
  // =============================================
  loadCards();

})();
