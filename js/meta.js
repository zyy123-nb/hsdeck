/* =============================================
   环境数据页 — HS Deck
   功能：fetch 加载数据、ECharts 图表渲染、
   柱状图/散点图/雷达图、职业切换联动
   ============================================= */

(function() {
  'use strict';

  var metaData = null;
  var charts = {};
  var selectedClass = null;

  // =============================================
  // 获取 CSS 变量值（用于 ECharts 暗色适配）
  // =============================================
  function getCSSVar(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }

  function getChartColors() {
    return {
      text: getCSSVar('--text'),
      text2: getCSSVar('--text2'),
      text3: getCSSVar('--text3'),
      surface: getCSSVar('--surface'),
      surface2: getCSSVar('--surface2'),
      border: getCSSVar('--border'),
      accent: getCSSVar('--accent'),
      green: getCSSVar('--green'),
      red: getCSSVar('--red'),
      blue: getCSSVar('--blue')
    };
  }

  // =============================================
  // 图表 1：职业胜率柱状图（横向）
  // =============================================
  function renderWinRateChart() {
    var colors = getChartColors();
    var sorted = metaData.classes.slice().sort(function(a, b) { return b.winRate - a.winRate; });

    var option = {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: function(params) {
          var d = params[0];
          return '<b>' + d.name + '</b><br/>胜率：<b style="color:' + d.color + '">' + d.value + '%</b>';
        }
      },
      grid: { left: '3%', right: '8%', top: '3%', bottom: '3%', containLabel: true },
      xAxis: {
        type: 'value',
        min: 45,
        max: 60,
        axisLabel: { color: colors.text3, formatter: '{value}%' },
        splitLine: { lineStyle: { color: colors.border } },
        axisLine: { lineStyle: { color: colors.border } }
      },
      yAxis: {
        type: 'category',
        data: sorted.map(function(c) { return c.icon + ' ' + c.class; }),
        axisLabel: { color: colors.text2, fontSize: 13 },
        axisLine: { lineStyle: { color: colors.border } },
        inverse: true
      },
      series: [{
        type: 'bar',
        data: sorted.map(function(c) {
          var barColor = c.winRate >= 54 ? colors.green : c.winRate >= 51 ? colors.accent : colors.red;
          return { value: c.winRate, itemStyle: { color: barColor, borderRadius: [0, 4, 4, 0] } };
        }),
        barMaxWidth: 28,
        label: { show: true, position: 'right', color: colors.text2, formatter: '{c}%' }
      }]
    };

    charts.winRate.setOption(option);
  }

  // =============================================
  // 图表 2：胜率 × 热度散点/气泡图
  // =============================================
  function renderScatterChart() {
    var colors = getChartColors();

    var data = metaData.classes.map(function(c) {
      // 气泡大小 = 综合评分（胜率 × 热度归一化）
      var score = (c.winRate / 100) * (c.playRate / 20);
      return {
        name: c.icon + ' ' + c.class,
        value: [c.playRate, c.winRate, score * 100],
        topDecks: c.topDecks
      };
    });

    var option = {
      tooltip: {
        formatter: function(params) {
          return '<b>' + params.name + '</b><br/>'
            + '使用率：<b>' + params.value[0] + '%</b><br/>'
            + '胜率：<b>' + params.value[1] + '%</b><br/>'
            + '热门卡组：' + params.data.topDecks.join('、');
        }
      },
      grid: { left: '8%', right: '5%', top: '5%', bottom: '8%', containLabel: true },
      xAxis: {
        type: 'value',
        name: '使用率 (%)',
        nameTextStyle: { color: colors.text3 },
        axisLabel: { color: colors.text3, formatter: '{value}%' },
        splitLine: { lineStyle: { color: colors.border } },
        axisLine: { lineStyle: { color: colors.border } }
      },
      yAxis: {
        type: 'value',
        name: '胜率 (%)',
        min: 48,
        max: 57,
        nameTextStyle: { color: colors.text3 },
        axisLabel: { color: colors.text3, formatter: '{value}%' },
        splitLine: { lineStyle: { color: colors.border } },
        axisLine: { lineStyle: { color: colors.border } }
      },
      series: [{
        type: 'scatter',
        data: data,
        symbolSize: function(val) { return Math.max(12, val[2] * 2); },
        label: {
          show: true,
          formatter: function(p) { return p.name; },
          position: 'top',
          color: colors.text2,
          fontSize: 12
        },
        itemStyle: {
          color: function(p) {
            var winRate = p.value[1];
            if (winRate >= 54) return colors.green;
            if (winRate >= 51) return colors.accent;
            return colors.red;
          },
          shadowBlur: 8,
          shadowColor: 'rgba(0,0,0,0.3)'
        }
      }]
    };

    charts.scatter.setOption(option);
  }

  // =============================================
  // 图表 3：对阵分布雷达图
  // =============================================
  function renderRadarChart(className) {
    var colors = getChartColors();
    var cls = metaData.classes.find(function(c) { return c.class === className; });
    if (!cls) return;

    // 获取对阵数据
    var matchupKeys = Object.keys(cls.matchups);
    var matchupValues = matchupKeys.map(function(k) { return cls.matchups[k]; });

    var option = {
      tooltip: {
        formatter: function(params) {
          return params.name + '<br/>胜率：<b>' + params.value + '%</b>';
        }
      },
      radar: {
        center: ['50%', '55%'],
        radius: '65%',
        indicator: matchupKeys.map(function(k) {
          return { name: k, max: 60, min: 40 };
        }),
        axisName: { color: colors.text2, fontSize: 12 },
        splitArea: {
          areaStyle: { color: [colors.surface2, colors.surface] }
        },
        splitLine: { lineStyle: { color: colors.border } },
        axisLine: { lineStyle: { color: colors.border } }
      },
      series: [{
        type: 'radar',
        data: [{
          value: matchupValues,
          name: cls.icon + ' ' + cls.class,
          areaStyle: { color: 'rgba(255, 178, 71, 0.15)' },
          lineStyle: { color: colors.accent, width: 2 },
          itemStyle: { color: colors.accent },
          symbol: 'circle',
          symbolSize: 6
        }]
      }]
    };

    charts.radar.setOption(option);
  }

  // =============================================
  // 初始化雷达图职业选择器
  // =============================================
  function initRadarSelector() {
    var container = document.getElementById('radarSelector');
    if (!container) return;

    container.innerHTML = metaData.classes.map(function(c, i) {
      var active = i === 0 ? ' active' : '';
      return '<button class="radar-class-btn' + active + '" data-class="' + c.class + '">' + c.icon + ' ' + c.class + '</button>';
    }).join('');

    // 默认选中第一个职业
    selectedClass = metaData.classes[0].class;
    renderRadarChart(selectedClass);

    // 事件委托
    container.addEventListener('click', function(e) {
      if (!e.target.classList.contains('radar-class-btn')) return;
      var btns = container.querySelectorAll('.radar-class-btn');
      btns.forEach(function(b) { b.classList.remove('active'); });
      e.target.classList.add('active');
      selectedClass = e.target.dataset.class;
      renderRadarChart(selectedClass);
    });
  }

  // =============================================
  // 加载数据并初始化
  // =============================================
  function loadMeta() {
    var bar = document.getElementById('loadingBar');
    bar.style.width = '40%';

    fetch('data/meta.json')
      .then(function(resp) {
        if (!resp.ok) throw new Error('HTTP ' + resp.status);
        return resp.json();
      })
      .then(function(data) {
        metaData = data;
        document.getElementById('updateTime').textContent = data.updateTime;
        document.getElementById('segmentInfo').textContent = data.segment;

        bar.style.width = '100%';
        setTimeout(function() { bar.style.opacity = '0'; bar.style.transition = 'opacity 0.4s'; }, 200);

        // 初始化三个图表
        initRadarSelector();
        renderWinRateChart();
        renderScatterChart();
      })
      .catch(function(err) {
        console.error('环境数据加载失败:', err);
        document.querySelector('.charts-grid').innerHTML = '<div class="no-result" style="grid-column:1/-1;"><div class="icon-wrap">⚠️</div><h3>数据加载失败</h3><p>请刷新页面重试（' + err.message + '）</p></div>';
        bar.style.width = '100%';
        bar.style.background = 'var(--red)';
      });
  }

  // =============================================
  // 初始化 ECharts 实例
  // =============================================
  function initCharts() {
    charts.winRate = echarts.init(document.getElementById('chartWinRate'));
    charts.scatter = echarts.init(document.getElementById('chartScatter'));
    charts.radar   = echarts.init(document.getElementById('chartRadar'));

    // 响应式
    window.addEventListener('resize', function() {
      charts.winRate.resize();
      charts.scatter.resize();
      charts.radar.resize();
    });

    // 主题切换后更新图表（监听主题变化）
    var themeObserver = new MutationObserver(function() {
      if (metaData) {
        renderWinRateChart();
        renderScatterChart();
        if (selectedClass) renderRadarChart(selectedClass);
      }
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  }

  // =============================================
  // 键盘快捷键
  // =============================================
  document.addEventListener('keydown', function(e) {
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
  initCharts();
  loadMeta();

})();
