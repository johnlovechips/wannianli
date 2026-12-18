/*!
 * 万年历 · 单页应用
 * 农历 / 节气 / 宜忌：lunar-javascript v1.7.8 (MIT) · https://github.com/6tail/lunar-javascript
 * 法定节假日：国务院办公厅公告；在线更新尝试使用 timor.tech 免费接口，失败时使用内置数据。
 */
(function () {
  'use strict';

  var Solar = window.Solar;
  var HolidayUtil = window.HolidayUtil;

  var WEEK_SHORT_MON = ['一', '二', '三', '四', '五', '六', '日'];
  var WEEK_FULL = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
  var DEFAULT_OPTIONS = {
    lunar: true,
    holiday: true,
    yiji: true,
    western: false,
    memorial: false,
    horoscope: false
  };
  var OPTION_META = {
    lunar: {
      icon: '农',
      title: '中国农历',
      desc: '农历日期、二十四节气与传统节日'
    },
    holiday: {
      icon: '假',
      title: '中国法定节假日',
      desc: '放假安排、调休与补班标记'
    },
    yiji: {
      icon: '宜',
      title: '今日宜忌',
      desc: '每日宜忌、冲煞、值神与吉凶'
    },
    western: {
      icon: '西',
      title: '西方节日',
      desc: '情人节、感恩节、圣诞节等'
    },
    memorial: {
      icon: '纪',
      title: '纪念日',
      desc: '公祭日、世界地球日等重要纪念日'
    },
    horoscope: {
      icon: '星',
      title: '星座运势',
      desc: '十二星座每日运势 · 本地生成，仅供娱乐'
    }
  };

  var STORAGE_OPTIONS = 'wnl.options.v1';
  var STORAGE_A2HS = 'wnl.a2hs.v1';
  var COOKIE_A2HS = 'wnl_a2hs';
  var THEME_KEY = 'wnl.theme.v1';
  var SIGN_KEY = 'wnl.sign.v1';
  var HOLIDAY_CACHE_PREFIX = 'wnl.holiday.';
  var HOLIDAY_CACHE_TTL = 7 * 24 * 60 * 60 * 1000;
  var TIMOR_API = 'https://timor.tech/api/holiday/year/';

  var LUNAR_EXTRA = {
    '中元节': true,
    '寒衣节': true,
    '下元节': true,
    '祭灶日': true,
    '尾牙': true
  };

  var WESTERN_SET = {
    '情人节': true,
    '愚人节': true,
    '母亲节': true,
    '父亲节': true,
    '万圣节前夜': true,
    '万圣节': true,
    '感恩节': true,
    '平安夜': true,
    '圣诞节': true
  };

  var MEMORIAL = {
    '01-10': ['中国人民警察节'],
    '03-05': ['学雷锋纪念日'],
    '03-08': ['国际妇女节'],
    '03-12': ['中国植树节'],
    '03-15': ['国际消费者权益日'],
    '04-22': ['世界地球日'],
    '04-23': ['世界读书日'],
    '04-24': ['中国航天日'],
    '05-04': ['五四青年节'],
    '05-12': ['全国防灾减灾日', '国际护士节'],
    '05-18': ['国际博物馆日'],
    '06-01': ['国际儿童节'],
    '06-05': ['世界环境日'],
    '06-26': ['国际禁毒日'],
    '07-01': ['建党节'],
    '07-07': ['七七事变纪念日'],
    '08-01': ['建军节'],
    '09-03': ['中国人民抗日战争胜利纪念日'],
    '09-10': ['教师节'],
    '09-18': ['九一八事变纪念日'],
    '09-30': ['烈士纪念日'],
    '10-16': ['世界粮食日'],
    '11-08': ['记者节'],
    '11-09': ['消防宣传日'],
    '12-04': ['国家宪法日'],
    '12-13': ['南京大屠杀死难者国家公祭日']
  };

  var SHORT_NAMES = {
    '中国人民抗日战争胜利纪念日': '抗战胜利纪念日',
    '南京大屠杀死难者国家公祭日': '国家公祭日',
    '国际消费者权益日': '消费者权益日',
    '全国防灾减灾日': '防灾减灾日'
  };

  var HOLIDAY_NAME_FIX = {
    '元旦节': '元旦',
    '清明节': '清明'
  };

  /* ---------------- 工具函数 ---------------- */
  function pad2(n) {
    return (n < 10 ? '0' : '') + n;
  }

  function dateKey(date) {
    return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate());
  }

  function startOfDay(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  function addDays(date, n) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);
  }

  function addMonths(date, n) {
    return new Date(date.getFullYear(), date.getMonth() + n, 1);
  }

  function daysInMonth(year, month) {
    return new Date(year, month + 1, 0).getDate();
  }

  function daysInYear(year) {
    return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0 ? 366 : 365;
  }

  function sameDate(a, b) {
    return a.getFullYear() === b.getFullYear() &&
      a.getMonth() === b.getMonth() &&
      a.getDate() === b.getDate();
  }

  function dayOfYear(date) {
    var start = new Date(date.getFullYear(), 0, 1);
    return Math.floor((startOfDay(date) - start) / 86400000) + 1;
  }

  function mondayOf(date) {
    return addDays(date, -((date.getDay() + 6) % 7));
  }

  function weekNumber(date) {
    var d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    var dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    var yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  }

  function parseDateKey(key) {
    var parts = String(key).split('-');
    var y = parseInt(parts[0], 10);
    var m = parseInt(parts[1], 10);
    var d = parseInt(parts[2], 10);
    if (!y || !m || !d) return null;
    return new Date(y, m - 1, d);
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function clamp(n, min, max) {
    return Math.max(min, Math.min(max, n));
  }

  function normalizeHolidayName(name) {
    var value = String(name || '').trim();
    return HOLIDAY_NAME_FIX[value] || value || '节假日';
  }

  function shortName(name) {
    return SHORT_NAMES[name] || name;
  }

  function weekdayFull(date) {
    return WEEK_FULL[date.getDay()];
  }

  function loadOptions() {
    var options = {};
    var key;
    for (key in DEFAULT_OPTIONS) {
      if (Object.prototype.hasOwnProperty.call(DEFAULT_OPTIONS, key)) {
        options[key] = DEFAULT_OPTIONS[key];
      }
    }
    try {
      var raw = localStorage.getItem(STORAGE_OPTIONS);
      if (raw) {
        var saved = JSON.parse(raw);
        for (key in DEFAULT_OPTIONS) {
          if (Object.prototype.hasOwnProperty.call(DEFAULT_OPTIONS, key) &&
            typeof saved[key] === 'boolean') {
            options[key] = saved[key];
          }
        }
      }
    } catch (e) {
      /* 忽略本地存储不可用 */
    }
    return options;
  }

  function loadThemePref() {
    try {
      var value = localStorage.getItem(THEME_KEY);
      if (value === 'light' || value === 'dark' || value === 'system') return value;
    } catch (e) { /* 忽略 */ }
    return 'system';
  }

  function saveOptions() {
    try {
      localStorage.setItem(STORAGE_OPTIONS, JSON.stringify(state.options));
    } catch (e) {
      /* 忽略 */
    }
  }

  /* ---------------- 状态 ---------------- */
  var today = startOfDay(new Date());
  var queryView = '';
  try {
    queryView = new URLSearchParams(window.location.search).get('view') || '';
  } catch (e) {
    queryView = '';
  }
  if (['day', 'month', 'year'].indexOf(queryView) === -1) queryView = 'month';

  var state = {
    view: queryView,
    selected: today,
    cursor: initialCursor(queryView),
    page: 'main',
    options: loadOptions()
  };

  function initialCursor(view) {
    if (view === 'day') return today;
    if (view === 'year') return new Date(today.getFullYear(), 0, 1);
    return new Date(today.getFullYear(), today.getMonth(), 1);
  }

  var infoCache = new Map();
  var remoteHolidays = new Map();
  var loadedHolidayYears = new Map();
  var attemptedHolidayYears = new Map();
  var lastFocused = null;
  var currentSheet = null;
  var toastTimer = 0;
  var lastAnimatedView = '';
  var bannerDismissedSession = false;
  var themePref = loadThemePref();

  /* ---------------- DOM ---------------- */
  var el = {
    hero: document.getElementById('hero'),
    heroEyebrow: document.getElementById('heroEyebrow'),
    heroGanzhi: document.getElementById('heroGanzhi'),
    heroBig: document.getElementById('heroBig'),
    heroUnit: document.getElementById('heroUnit'),
    heroWeek: document.getElementById('heroWeek'),
    heroLunar: document.getElementById('heroLunar'),
    heroBadges: document.getElementById('heroBadges'),
    heroFoot: document.getElementById('heroFoot'),
    heroFootSide: document.getElementById('heroFootSide'),
    heroProgress: document.getElementById('heroProgress'),

    viewTabs: document.getElementById('viewTabs'),
    calTitle: document.getElementById('calTitle'),
    calSub: document.getElementById('calSub'),
    prevBtn: document.getElementById('prevBtn'),
    nextBtn: document.getElementById('nextBtn'),

    viewMonth: document.getElementById('viewMonth'),
    monthGrid: document.getElementById('monthGrid'),
    monthLegend: document.getElementById('monthLegend'),

    viewDay: document.getElementById('viewDay'),
    weekStrip: document.getElementById('weekStrip'),
    dayLegend: document.getElementById('dayLegend'),
    dayGlance: document.getElementById('dayGlance'),

    viewYear: document.getElementById('viewYear'),
    yearLegend: document.getElementById('yearLegend'),
    yearGrid: document.getElementById('yearGrid'),

    detailTitle: document.getElementById('detailTitle'),
    detailDate: document.getElementById('detailDate'),
    detailPill: document.getElementById('detailPill'),
    lunarHead: document.querySelector('.lunar-head'),
    lunarBig: document.getElementById('lunarBig'),
    lunarSub: document.getElementById('lunarSub'),
    factGrid: document.getElementById('factGrid'),
    festivalSection: document.getElementById('festivalSection'),
    festivalChips: document.getElementById('festivalChips'),
    yijiSection: document.getElementById('yijiSection'),
    yiChips: document.getElementById('yiChips'),
    jiChips: document.getElementById('jiChips'),
    yiCount: document.getElementById('yiCount'),
    jiCount: document.getElementById('jiCount'),
    detailExtra: document.getElementById('detailExtra'),
    detailEmpty: document.getElementById('detailEmpty'),

    horoscopePanel: document.getElementById('horoscopePanel'),
    horoDate: document.getElementById('horoDate'),
    horoSignPill: document.getElementById('horoSignPill'),
    horoBody: document.getElementById('horoBody'),

    settingsList: document.getElementById('settingsList'),
    resetOptions: document.getElementById('resetOptions'),
    themeSeg: document.getElementById('themeSeg'),
    themeState: document.getElementById('themeState'),
    dataStatus: document.getElementById('dataStatus'),

    todayBtn: document.getElementById('todayBtn'),
    settingsBtn: document.getElementById('settingsBtn'),
    backBtn: document.getElementById('backBtn'),
    homeBar: document.getElementById('homeBar'),
    settingsBar: document.getElementById('settingsBar'),
    mainPage: document.getElementById('mainPage'),
    settingsPage: document.getElementById('settingsPage'),
    installBanner: document.getElementById('installBanner'),
    installAdd: document.getElementById('installAdd'),
    installClose: document.getElementById('installClose'),
    modalBackdrop: document.getElementById('modalBackdrop'),
    snoozeSheet: document.getElementById('snoozeSheet'),
    guideSheet: document.getElementById('guideSheet'),
    copyLinkBtn: document.getElementById('copyLinkBtn'),
    toast: document.getElementById('toast')
  };

  /* ---------------- 节日数据 ---------------- */
  function getRemoteHoliday(year, key) {
    var map = remoteHolidays.get(year);
    return map ? map.get(key) : null;
  }

  function getBuiltinHoliday(date) {
    if (!HolidayUtil) return null;
    var h = HolidayUtil.getHoliday(date.getFullYear(), date.getMonth() + 1, date.getDate());
    if (!h) return null;
    return {
      name: normalizeHolidayName(h.getName()),
      work: !!h.isWork(),
      source: 'builtin',
      firstRest: false
    };
  }

  function getCoreHoliday(date, lunar, jieQi) {
    var md = pad2(date.getMonth() + 1) + '-' + pad2(date.getDate());
    var name = '';
    if (md === '01-01') name = '元旦';
    else if (md === '05-01') name = '劳动节';
    else if (md === '10-01') name = '国庆节';
    else if (lunar.getMonth() === 1 && lunar.getDay() === 1) name = '春节';
    else if (jieQi === '清明') name = '清明';
    else if (lunar.getMonth() === 5 && lunar.getDay() === 5) name = '端午节';
    else if (lunar.getMonth() === 8 && lunar.getDay() === 15) name = '中秋节';
    if (!name) return null;
    return {
      name: name,
      work: false,
      source: 'estimated',
      firstRest: true
    };
  }

  function getHolidayInfo(date) {
    var year = date.getFullYear();
    var key = dateKey(date);
    var remote = getRemoteHoliday(year, key);
    if (remote) {
      return {
        name: normalizeHolidayName(remote.name),
        work: !!remote.work,
        source: 'remote',
        firstRest: false
      };
    }
    return getBuiltinHoliday(date);
  }

  function getWesternFestivals(solar) {
    var list = [];
    var festivals = solar.getFestivals();
    for (var i = 0; i < festivals.length; i++) {
      var name = festivals[i];
      if (WESTERN_SET[name]) {
        list.push(name === '万圣节前夜' ? '万圣夜' : name);
      }
    }
    var md = pad2(solar.getMonth()) + '-' + pad2(solar.getDay());
    if (md === '03-14') list.push('白色情人节');
    if (md === '12-31') list.push('跨年夜');
    return unique(list);
  }

  function unique(list) {
    var seen = {};
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var value = list[i];
      if (!seen[value]) {
        seen[value] = true;
        out.push(value);
      }
    }
    return out;
  }

  function getDayInfo(date) {
    var key = dateKey(date);
    var cached = infoCache.get(key);
    if (cached) return cached;

    var solar = Solar.fromYmd(date.getFullYear(), date.getMonth() + 1, date.getDate());
    var lunar = solar.getLunar();
    var jieQi = lunar.getJieQi() || '';
    var holiday = getHolidayInfo(date);
    if (!holiday) holiday = getCoreHoliday(date, lunar, jieQi);

    var lunarFestivals = unique(lunar.getFestivals());
    var other = lunar.getOtherFestivals();
    for (var i = 0; i < other.length; i++) {
      if (LUNAR_EXTRA[other[i]]) lunarFestivals.push(other[i]);
    }
    lunarFestivals = unique(lunarFestivals);

    var md = pad2(date.getMonth() + 1) + '-' + pad2(date.getDate());
    var memorial = (MEMORIAL[md] || []).slice();
    var western = getWesternFestivals(solar);

    var info = {
      date: startOfDay(date),
      key: key,
      solar: solar,
      lunar: lunar,
      jieQi: jieQi,
      lunarFestivals: lunarFestivals,
      western: western,
      memorial: memorial,
      holiday: holiday,
      isWeekend: date.getDay() === 0 || date.getDay() === 6
    };

    if (holiday && !holiday.work) {
      var prev = getHolidayInfo(addDays(date, -1));
      info.holiday.firstRest = !(prev && !prev.work && prev.name === holiday.name);
    }

    infoCache.set(key, info);
    return info;
  }

  function getYiji(info) {
    if (!info._yi || !info._ji) {
      info._yi = info.lunar.getDayYi();
      info._ji = info.lunar.getDayJi();
    }
    return { yi: info._yi, ji: info._ji };
  }

  function getFestivalChips(info) {
    var chips = [];
    var seen = {};

    function add(name, cat) {
      var value = String(name || '').trim();
      if (!value || seen[value]) return;
      seen[value] = true;
      chips.push({ name: value, cat: cat });
    }

    if (state.options.holiday && info.holiday) {
      var holidayName = info.holiday.name;
      if (info.holiday.work && holidayName.indexOf('补班') === -1) {
        holidayName += '补班';
      }
      add(holidayName, 'holiday');
    }
    if (state.options.lunar) {
      for (var i = 0; i < info.lunarFestivals.length; i++) {
        add(info.lunarFestivals[i], 'lunar');
      }
      if (info.jieQi) add(info.jieQi, 'lunar');
    }
    if (state.options.western) {
      for (var j = 0; j < info.western.length; j++) add(info.western[j], 'western');
    }
    if (state.options.memorial) {
      for (var k = 0; k < info.memorial.length; k++) add(info.memorial[k], 'memorial');
    }
    return chips;
  }

  function getJieQiInfo(info) {
    var selected = info.date;
    var next = info.lunar.getNextJieQi(true);
    if (!next) return null;
    var nextSolar = next.getSolar();
    var nextDate = new Date(nextSolar.getYear(), nextSolar.getMonth() - 1, nextSolar.getDay());
    var diff = Math.round((startOfDay(nextDate) - startOfDay(selected)) / 86400000);
    return {
      current: info.jieQi,
      nextName: next.getName(),
      nextDate: nextDate,
      diff: diff
    };
  }

  /* 以年中年份对应的农历干支标注阳历年份，避免跨年差异 */
  function yearLunarGanzhi(year) {
    var lunar = Solar.fromYmd(year, 7, 1).getLunar();
    return {
      ganzhi: lunar.getYearInGanZhi(),
      shengxiao: lunar.getYearShengXiao()
    };
  }

  function getCellLabel(info) {
    var o = state.options;

    if (o.holiday && info.holiday && !info.holiday.work && info.holiday.firstRest) {
      return { text: info.holiday.name, tone: 'holiday', cat: 'holiday' };
    }
    if (o.lunar && info.lunarFestivals.length) {
      return { text: info.lunarFestivals[0], tone: 'lunar', cat: 'lunar' };
    }
    if (o.lunar && info.jieQi) {
      return { text: info.jieQi, tone: 'lunar', cat: 'lunar' };
    }
    if (o.western && info.western.length) {
      return { text: info.western[0], tone: 'western', cat: 'western' };
    }
    if (o.memorial && info.memorial.length) {
      return { text: shortName(info.memorial[0]), tone: 'memorial', cat: 'memorial' };
    }
    if (o.holiday && info.holiday && info.holiday.work) {
      return { text: '补班', tone: 'work', cat: 'holiday' };
    }
    if (o.lunar) {
      var dayCn = info.lunar.getDayInChinese();
      return {
        text: dayCn === '初一' ? info.lunar.getMonthInChinese() + '月' : dayCn,
        tone: 'lunar-day',
        cat: 'lunar-day'
      };
    }
    return null;
  }

  function getCellDots(info, labelCat) {
    var cats = [];
    if (state.options.holiday && info.holiday) cats.push('holiday');
    if (state.options.lunar && (info.lunarFestivals.length || info.jieQi)) cats.push('lunar');
    if (state.options.western && info.western.length) cats.push('western');
    if (state.options.memorial && info.memorial.length) cats.push('memorial');
    cats = unique(cats);
    if (labelCat) {
      cats = cats.filter(function (cat) { return cat !== labelCat; });
    }
    return cats;
  }

  function getAllDots(info) {
    var cats = [];
    if (state.options.holiday && info.holiday) cats.push('holiday');
    if (state.options.lunar && (info.lunarFestivals.length || info.jieQi)) cats.push('lunar');
    if (state.options.western && info.western.length) cats.push('western');
    if (state.options.memorial && info.memorial.length) cats.push('memorial');
    return unique(cats);
  }

  function dotsHtml(cats) {
    if (!cats.length) return '';
    var html = '<span class="day-dots">';
    for (var i = 0; i < cats.length && i < 4; i++) {
      html += '<i class="dot ' + cats[i] + '"></i>';
    }
    return html + '</span>';
  }

  function miniDotsHtml(cats) {
    if (!cats.length) return '';
    var html = '<span class="mini-dots">';
    for (var i = 0; i < cats.length && i < 4; i++) {
      html += '<i class="dot ' + cats[i] + '"></i>';
    }
    return html + '</span>';
  }

  /* ---------------- 主渲染 ---------------- */
  function renderAll(animate) {
    ensureHolidayCache(state.selected.getFullYear());
    ensureHolidayCache(state.cursor.getFullYear());

    renderHero();
    renderSegments();
    renderToolbar();
    renderView(!!animate);
    renderDetail();
    renderHoroscope();
    syncUrl();

    if (typeof requestIdleCallback === 'function') {
      requestIdleCallback(function () {
        syncHolidayYear(state.cursor.getFullYear());
      }, { timeout: 1500 });
    } else {
      setTimeout(function () {
        syncHolidayYear(state.cursor.getFullYear());
      }, 400);
    }
  }

  function renderHero() {
    var selected = state.selected;
    var info = getDayInfo(selected);
    var lunar = info.lunar;
    var year = selected.getFullYear();
    var month = selected.getMonth() + 1;
    var day = selected.getDate();
    var isYear = state.view === 'year';
    var isMonth = state.view === 'month';
    var total = daysInYear(year);
    var doy = dayOfYear(selected);

    el.hero.classList.toggle('is-year', isYear);

    if (isYear) {
      el.heroEyebrow.textContent = year + '年';
      el.heroBig.textContent = String(year);
      el.heroUnit.hidden = false;
      el.heroUnit.textContent = '年';
      el.heroWeek.textContent = '已选 ' + month + '月' + day + '日';
    } else if (isMonth) {
      el.heroEyebrow.textContent = year + '年' + month + '月';
      el.heroBig.textContent = String(month);
      el.heroUnit.hidden = false;
      el.heroUnit.textContent = '月';
      el.heroWeek.textContent = weekdayFull(selected) + ' · 已选 ' + month + '月' + day + '日';
    } else {
      el.heroEyebrow.textContent = year + '年' + month + '月';
      el.heroBig.textContent = String(day);
      el.heroUnit.hidden = true;
      el.heroUnit.textContent = '';
      el.heroWeek.textContent = weekdayFull(selected);
    }

    if (isYear) {
      var yearLunar = yearLunarGanzhi(year);
      el.heroGanzhi.textContent = state.options.lunar ?
        (yearLunar.ganzhi + ' · ' + yearLunar.shengxiao + '年') : (year + '年');
    } else {
      el.heroGanzhi.textContent = state.options.lunar ?
        (lunar.getYearInGanZhi() + ' · ' + lunar.getYearShengXiao() + '年') : (year + '年');
    }

    if (state.options.lunar) {
      el.heroLunar.hidden = false;
      el.heroLunar.textContent = '农历' + lunar.getMonthInChinese() + '月' + lunar.getDayInChinese();
    } else {
      el.heroLunar.hidden = true;
      el.heroLunar.textContent = '';
    }

    el.heroBadges.innerHTML = buildHeroBadges(info).join('');

    var footText = '';
    var footSide = '';
    if (isYear) {
      var passed = doy;
      var left = total - doy;
      footText = '已过 ' + passed + ' 天 · 还剩 ' + left + ' 天';
      footSide = (total === 366 ? '闰年 ' : '平年 ') + total + ' 天';
      el.heroProgress.hidden = false;
      var fill = el.heroProgress.firstElementChild;
      if (fill) fill.style.width = Math.min(100, (doy / total) * 100).toFixed(2) + '%';
    } else {
      el.heroProgress.hidden = true;
      if (isMonth) {
        var dim = daysInMonth(year, selected.getMonth());
        var restCount = 0;
        if (state.options.holiday) {
          var monthFirst = new Date(year, selected.getMonth(), 1);
          for (var md = 0; md < dim; md++) {
            var mdate = addDays(monthFirst, md);
            var minfo = getDayInfo(mdate);
            if (minfo.holiday && !minfo.holiday.work) restCount++;
          }
        }
        footText = '本月 ' + dim + ' 天' +
          (state.options.holiday ? ' · 法定假期 ' + restCount + ' 天' : '');
        footSide = '第 ' + weekNumber(selected) + ' 周';
      } else {
        var jq = state.options.lunar ? getJieQiInfo(info) : null;
        if (jq) {
          if (jq.current && jq.diff === 0) {
            footText = '今日' + jq.current + ' · 下一个节气 ' + jq.nextName;
          } else if (jq.diff >= 0) {
            footText = (jq.current ? jq.current + ' · ' : '') + '距' + jq.nextName + ' ' + jq.diff + ' 天';
          } else {
            footText = '今年第 ' + doy + ' 天';
          }
          footSide = '第 ' + doy + ' 天';
        } else {
          footText = '今年第 ' + doy + ' 天';
          footSide = '第 ' + weekNumber(selected) + ' 周';
        }
      }
    }

    el.heroFoot.textContent = footText;
    el.heroFootSide.textContent = footSide;
  }

  function buildHeroBadges(info) {
    var badges = [];
    if (state.options.holiday && info.holiday) {
      badges.push({
        text: info.holiday.name + (info.holiday.work ? ' · 补班' : ' · 休'),
        cls: info.holiday.work ? '' : 'is-red'
      });
    }
    if (state.options.lunar && info.jieQi) {
      badges.push({ text: '节气 · ' + info.jieQi, cls: 'is-gold' });
    }
    if (badges.length < 3) {
      var chips = getFestivalChips(info);
      for (var i = 0; i < chips.length && badges.length < 3; i++) {
        var chip = chips[i];
        if (chip.cat === 'holiday') continue;
        if (info.jieQi && chip.name === info.jieQi) continue;
        badges.push({ text: chip.name, cls: '' });
      }
    }
    return badges.slice(0, 3).map(function (badge) {
      return '<span class="hero-badge ' + badge.cls + '">' + escapeHtml(badge.text) + '</span>';
    });
  }

  function renderSegments() {
    var index = state.view === 'day' ? 0 : state.view === 'year' ? 2 : 1;
    el.viewTabs.style.setProperty('--seg-index', String(index));
    var buttons = el.viewTabs.querySelectorAll('[data-view]');
    for (var i = 0; i < buttons.length; i++) {
      var active = buttons[i].getAttribute('data-view') === state.view;
      buttons[i].classList.toggle('is-active', active);
      buttons[i].setAttribute('aria-selected', active ? 'true' : 'false');
    }
  }

  function renderToolbar() {
    var selected = state.selected;
    var info = getDayInfo(selected);
    var year = selected.getFullYear();
    var month = selected.getMonth() + 1;
    var day = selected.getDate();

    if (state.view === 'year') {
      el.calTitle.textContent = year + '年';
      var yearLunar = yearLunarGanzhi(year);
      el.calSub.textContent = state.options.lunar ?
        (yearLunar.ganzhi + ' · ' + yearLunar.shengxiao + '年 · 共 ' + daysInYear(year) + ' 天') :
        ('共 ' + daysInYear(year) + ' 天');
    } else if (state.view === 'month') {
      el.calTitle.textContent = year + '年' + month + '月';
      el.calSub.textContent = state.options.lunar ?
        ('农历' + info.lunar.getMonthInChinese() + '月 · ' + info.lunar.getYearInGanZhi() + '年') :
        ('已选 ' + month + '月' + day + '日');
    } else {
      el.calTitle.textContent = year + '年' + month + '月' + day + '日';
      el.calSub.textContent = weekdayFull(selected) + ' · 第 ' + weekNumber(selected) + ' 周';
    }

    var prevLabel = state.view === 'year' ? '上一年' : state.view === 'month' ? '上个月' : '前一天';
    var nextLabel = state.view === 'year' ? '下一年' : state.view === 'month' ? '下个月' : '后一天';
    el.prevBtn.setAttribute('aria-label', prevLabel);
    el.nextBtn.setAttribute('aria-label', nextLabel);
  }

  function renderView(animate) {
    var isDay = state.view === 'day';
    var isMonth = state.view === 'month';
    var isYear = state.view === 'year';
    el.viewDay.hidden = !isDay;
    el.viewMonth.hidden = !isMonth;
    el.viewYear.hidden = !isYear;

    if (isMonth) {
      renderMonth();
    } else if (isDay) {
      renderWeek();
      renderGlance();
    } else {
      renderYear();
    }

    if (animate && lastAnimatedView !== state.view) {
      lastAnimatedView = state.view;
      var current = isDay ? el.viewDay : isMonth ? el.viewMonth : el.viewYear;
      current.classList.remove('is-entering');
      void current.offsetWidth;
      current.classList.add('is-entering');
    }
  }

  function renderMonth() {
    var year = state.cursor.getFullYear();
    var month = state.cursor.getMonth();
    var first = new Date(year, month, 1);
    var offset = (first.getDay() + 6) % 7;
    var start = addDays(first, -offset);
    var html = [];

    for (var i = 0; i < 42; i++) {
      var date = addDays(start, i);
      var inMonth = date.getMonth() === month;
      var info = inMonth ? getDayInfo(date) : null;
      var classes = ['day-cell'];
      if (!inMonth) classes.push('is-other');
      if (date.getDay() === 0 || date.getDay() === 6) classes.push('is-weekend');
      if (sameDate(date, today)) classes.push('is-today');
      if (sameDate(date, state.selected)) classes.push('is-selected');
      if (state.options.holiday && info && info.holiday && !info.holiday.work) classes.push('is-holiday');
      if (state.options.holiday && info && info.holiday && info.holiday.work) classes.push('is-workday');

      var label = null;
      var badge = '';
      var dots = '';
      if (info) {
        label = getCellLabel(info);
        dots = dotsHtml(getCellDots(info, label ? label.cat : ''));
        if (state.options.holiday && info.holiday) {
          badge = '<span class="day-badge' + (info.holiday.work ? ' is-work' : '') + '">' +
            (info.holiday.work ? '班' : '休') + '</span>';
        }
      }

      var aria = inMonth ? dayAria(date, info) : (date.getFullYear() + '年' + (date.getMonth() + 1) + '月' + date.getDate() + '日');
      var labelHtml = label ? '<span class="day-label tone-' + label.tone + '">' + escapeHtml(label.text) + '</span>' : '';
      var tabIndex = inMonth ? '' : ' tabindex="-1"';

      html.push(
        '<button class="' + classes.join(' ') + '" type="button" role="gridcell" data-date="' + dateKey(date) + '"' +
        ' aria-label="' + escapeHtml(aria) + '" title="' + escapeHtml(aria) + '"' +
        (sameDate(date, state.selected) ? ' aria-selected="true"' : ' aria-selected="false"') +
        (sameDate(date, today) ? ' aria-current="date"' : '') + tabIndex + '>' +
        '<span class="day-num">' + date.getDate() + '</span>' +
        badge + labelHtml + dots +
        '</button>'
      );
    }

    el.monthGrid.innerHTML = html.join('');
    renderLegend(el.monthLegend, '点击日期查看详情');
  }

  function renderWeek() {
    var monday = mondayOf(state.selected);
    var html = [];

    for (var i = 0; i < 7; i++) {
      var date = addDays(monday, i);
      var info = getDayInfo(date);
      var classes = ['week-day'];
      if (date.getDay() === 0 || date.getDay() === 6) classes.push('is-weekend');
      if (sameDate(date, today)) classes.push('is-today');
      if (sameDate(date, state.selected)) classes.push('is-selected');
      var dots = dotsHtml(getAllDots(info));
      html.push(
        '<button class="' + classes.join(' ') + '" type="button" data-date="' + dateKey(date) + '"' +
        ' aria-label="' + escapeHtml(dayAria(date, info)) + '"' +
        ' aria-pressed="' + (sameDate(date, state.selected) ? 'true' : 'false') + '">' +
        '<span class="wd-label">' + WEEK_SHORT_MON[i] + '</span>' +
        '<span class="wd-num">' + date.getDate() + '</span>' +
        dots +
        '</button>'
      );
    }
    el.weekStrip.innerHTML = html.join('');
    renderLegend(el.dayLegend, '圆点＝当日有节日，点击切换日期');
  }

  function renderGlance() {
    var info = getDayInfo(state.selected);
    var lunar = info.lunar;
    var selected = state.selected;
    var xingzuo = info.solar.getXingZuo() + '座';
    var chips = getFestivalChips(info);
    var html = [];
    var tiles = [];

    if (state.options.lunar) {
      tiles.push({
        label: '农历',
        value: lunar.getMonthInChinese() + '月' + lunar.getDayInChinese(),
        sub: lunar.getYearInGanZhi() + ' · ' + lunar.getYearShengXiao() + '年'
      });
      tiles.push({
        label: '干支',
        value: lunar.getDayInGanZhi() + '日',
        sub: lunar.getMonthInGanZhi() + '月 · ' + lunar.getYearInGanZhi() + '年'
      });
    } else {
      tiles.push({
        label: '公历',
        value: (selected.getMonth() + 1) + '月' + selected.getDate() + '日',
        sub: selected.getFullYear() + '年'
      });
      tiles.push({
        label: '星期',
        value: weekdayFull(selected),
        sub: '第 ' + weekNumber(selected) + ' 周'
      });
    }
    tiles.push({
      label: '星座',
      value: xingzuo,
      sub: '第 ' + weekNumber(selected) + ' 周'
    });

    html.push('<div class="glance-grid">');
    for (var i = 0; i < tiles.length; i++) {
      html.push(
        '<div class="glance-tile">' +
        '<div class="glance-label">' + escapeHtml(tiles[i].label) + '</div>' +
        '<div class="glance-value">' + escapeHtml(tiles[i].value) + '</div>' +
        '<div class="glance-sub">' + escapeHtml(tiles[i].sub) + '</div>' +
        '</div>'
      );
    }
    html.push('</div>');

    if (chips.length) {
      html.push(
        '<div class="glance-section">' +
        '<div class="glance-section-head"><span>节日与节气</span><span>' + chips.length + ' 项</span></div>' +
        '<div class="chips">' + chipsHtml(chips) + '</div>' +
        '</div>'
      );
    }

    if (state.options.yiji) {
      var yj = getYiji(info);
      html.push(
        '<div class="glance-section">' +
        '<div class="glance-section-head"><span>今日宜忌</span><span>共 ' + (yj.yi.length + yj.ji.length) + ' 项</span></div>' +
        '<div class="glance-yiji">' +
        '<div class="mini-yiji">' +
        '<div class="mini-yiji-head"><span class="mini-yiji-mark">宜</span><span>宜 · ' + yj.yi.length + ' 项</span></div>' +
        '<div class="mini-yiji-text">' + escapeHtml(summaryText(yj.yi)) + '</div>' +
        '</div>' +
        '<div class="mini-yiji is-ji">' +
        '<div class="mini-yiji-head"><span class="mini-yiji-mark">忌</span><span>忌 · ' + yj.ji.length + ' 项</span></div>' +
        '<div class="mini-yiji-text">' + escapeHtml(summaryText(yj.ji)) + '</div>' +
        '</div>' +
        '</div>' +
        '</div>'
      );
    }

    if (!chips.length && !state.options.yiji && !state.options.lunar) {
      html.push('<div class="glance-empty">农历、宜忌与节日已隐藏，可在设置页「显示内容」中开启。</div>');
    }

    el.dayGlance.innerHTML = html.join('');
  }

  function summaryText(list) {
    if (!list || !list.length) return '无';
    var head = list.slice(0, 5).join(' · ');
    return list.length > 5 ? head + ' 等 ' + list.length + ' 项' : head;
  }

  function renderYear() {
    var year = state.cursor.getFullYear();
    var html = [];
    var todayKey = dateKey(today);
    var selectedKey = dateKey(state.selected);

    for (var month = 0; month < 12; month++) {
      var first = new Date(year, month, 1);
      var offset = (first.getDay() + 6) % 7;
      var start = addDays(first, -offset);
      var events = getMiniEvents(year, month);
      var miniDays = [];

      for (var i = 0; i < 42; i++) {
        var date = addDays(start, i);
        if (date.getMonth() !== month) {
          miniDays.push('<span class="mini-day is-blank" aria-hidden="true"></span>');
          continue;
        }
        var info = getDayInfo(date);
        var classes = ['mini-day'];
        if (date.getDay() === 0 || date.getDay() === 6) classes.push('is-weekend');
        var key = dateKey(date);
        if (key === todayKey) classes.push('is-today');
        if (key === selectedKey) classes.push('is-selected');
        miniDays.push(
          '<button class="' + classes.join(' ') + '" type="button" data-date="' + key + '"' +
          ' aria-label="' + escapeHtml(dayAria(date, info)) + '">' +
          '<span>' + date.getDate() + '</span>' +
          miniDotsHtml(getAllDots(info)) +
          '</button>'
        );
      }

      var eventHtml = '';
      if (events.length) {
        var visible = events.slice(0, 3);
        var parts = [];
        for (var e = 0; e < visible.length; e++) {
          parts.push('<span class="mini-event">' + escapeHtml(visible[e].name) + ' ' + visible[e].day + '</span>');
        }
        if (events.length > visible.length) {
          parts.push('<span class="mini-event">+' + (events.length - visible.length) + '</span>');
        }
        eventHtml = '<div class="mini-events" title="' + escapeHtml(events.map(function (ev) {
          return (ev.day < 10 ? '0' : '') + ev.day + '日 ' + ev.name;
        }).join('、')) + '">' + parts.join('<span class="sep">·</span>') + '</div>';
      }

      html.push(
        '<article class="mini-month">' +
        '<div class="mini-head">' +
        '<button class="mini-title" type="button" data-month="' + month + '" data-year="' + year + '"' +
        ' aria-label="查看' + (month + 1) + '月">' + (month + 1) + '月</button>' +
        (events.length ? '<span class="mini-count">' + events.length + ' 项</span>' : '') +
        '</div>' +
        '<div class="mini-week" aria-hidden="true"><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span><span>日</span></div>' +
        '<div class="mini-days">' + miniDays.join('') + '</div>' +
        eventHtml +
        '</article>'
      );
    }

    el.yearGrid.innerHTML = html.join('');
    renderLegend(el.yearLegend, '点击月份查看月视图，点击日期查看当日');
  }

  function getMiniEvents(year, month) {
    var days = daysInMonth(year, month);
    var primary = [];
    var solarTerms = [];
    var seen = {};

    function push(list, name, day, cat) {
      var key = day + '|' + name;
      if (seen[key]) return;
      seen[key] = true;
      list.push({ day: day, name: name, cat: cat });
    }

    for (var d = 1; d <= days; d++) {
      var date = new Date(year, month, d);
      var info = getDayInfo(date);

      if (state.options.holiday && info.holiday && !info.holiday.work && info.holiday.firstRest) {
        push(primary, info.holiday.name, d, 'holiday');
      }
      if (state.options.lunar) {
        for (var i = 0; i < info.lunarFestivals.length; i++) {
          push(primary, info.lunarFestivals[i], d, 'lunar');
        }
        if (info.jieQi) push(solarTerms, info.jieQi, d, 'lunar');
      }
      if (state.options.western) {
        for (var j = 0; j < info.western.length; j++) push(primary, info.western[j], d, 'western');
      }
      if (state.options.memorial) {
        for (var k = 0; k < info.memorial.length; k++) push(primary, info.memorial[k], d, 'memorial');
      }
    }

    var list = primary.length ? primary : solarTerms;
    list.sort(function (a, b) { return a.day - b.day; });
    return list;
  }

  function renderLegend(container, hint) {
    var labels = [
      ['lunar', '农历'],
      ['holiday', '法定节假日'],
      ['western', '西方节日'],
      ['memorial', '纪念日']
    ];
    var html = [];
    for (var i = 0; i < labels.length; i++) {
      if (state.options[labels[i][0]]) {
        html.push('<span class="legend-item"><span class="dot ' + labels[i][0] + '"></span>' + labels[i][1] + '</span>');
      }
    }
    if (!html.length) {
      html.push('<span class="legend-item">未选择节日显示项</span>');
    }
    if (hint) {
      html.push('<span class="legend-item legend-hint">' + escapeHtml(hint) + '</span>');
    }
    container.innerHTML = html.join('');
  }

  function dayAria(date, info) {
    var parts = [
      date.getFullYear() + '年' + (date.getMonth() + 1) + '月' + date.getDate() + '日',
      weekdayFull(date)
    ];
    if (info) {
      if (state.options.lunar) {
        parts.push('农历' + info.lunar.getMonthInChinese() + '月' + info.lunar.getDayInChinese());
      }
      if (state.options.holiday && info.holiday) {
        parts.push(info.holiday.name + (info.holiday.work ? '补班' : '放假'));
      }
      if (state.options.lunar && info.jieQi) parts.push('节气' + info.jieQi);
      var chips = getFestivalChips(info);
      for (var i = 0; i < chips.length && i < 2; i++) {
        if (chips[i].cat !== 'holiday') parts.push(chips[i].name);
      }
    }
    if (sameDate(date, today)) parts.push('今天');
    if (sameDate(date, state.selected)) parts.push('已选中');
    return parts.join('，');
  }

  /* ---------------- 详情 ---------------- */
  function renderDetail() {
    var selected = state.selected;
    var info = getDayInfo(selected);
    var lunar = info.lunar;
    var chips = getFestivalChips(info);
    var hasLunar = state.options.lunar;
    var hasYiji = state.options.yiji;
    var isToday = sameDate(selected, today);

    var title = '节日详情';
    if (hasLunar && hasYiji) title = isToday ? '农历 · 今日宜忌' : '农历 · 当日宜忌';
    else if (hasLunar) title = '农历详情';
    else if (hasYiji) title = isToday ? '今日宜忌' : '当日宜忌';

    el.detailTitle.textContent = title;
    el.detailDate.textContent = (selected.getMonth() + 1) + '月' + selected.getDate() + '日 · ' + weekdayFull(selected);
    el.detailPill.textContent = isToday ? '今日' : '所选';

    el.lunarHead.hidden = !hasLunar;
    el.factGrid.hidden = !hasLunar;
    el.yijiSection.hidden = !hasYiji;
    el.festivalSection.hidden = chips.length === 0;

    if (hasLunar) {
      el.lunarBig.textContent = lunar.getMonthInChinese() + '月' + lunar.getDayInChinese();
      el.lunarSub.textContent = lunar.getYearInGanZhi() + '年 · ' + lunar.getYearShengXiao() + '年 · ' + weekdayFull(selected);
      el.factGrid.innerHTML = buildFacts(info);
    }

    if (chips.length) {
      el.festivalChips.innerHTML = chipsHtml(chips);
    } else {
      el.festivalChips.innerHTML = '';
    }

    if (hasYiji) {
      var yj = getYiji(info);
      el.yiCount.textContent = yj.yi.length + ' 项';
      el.jiCount.textContent = yj.ji.length + ' 项';
      el.yiChips.innerHTML = yijiChipsHtml(yj.yi);
      el.jiChips.innerHTML = yijiChipsHtml(yj.ji);

      var extra = buildExtraRows(info, yj);
      el.detailExtra.innerHTML = extra;
      el.detailExtra.hidden = !extra;
    } else {
      el.detailExtra.innerHTML = '';
      el.detailExtra.hidden = true;
    }

    var nothing = !hasLunar && !hasYiji && chips.length === 0;
    el.detailEmpty.hidden = !nothing;
  }

  function buildFacts(info) {
    var lunar = info.lunar;
    var jq = getJieQiInfo(info);
    var jqValue = '—';
    if (jq) {
      if (jq.current) {
        jqValue = jq.current + ' · 今日交节';
      } else if (jq.diff >= 0) {
        jqValue = jq.nextName + ' · ' + (jq.nextDate.getMonth() + 1) + '月' + jq.nextDate.getDate() + '日';
      }
    }
    var facts = [
      {
        label: '干支',
        value: lunar.getYearInGanZhi() + '年 ' + lunar.getMonthInGanZhi() + '月 ' + lunar.getDayInGanZhi() + '日',
        wrap: true
      },
      { label: '生肖', value: lunar.getYearShengXiao() + '年' },
      { label: '星座', value: info.solar.getXingZuo() + '座' },
      { label: '节气', value: jqValue },
      { label: '冲煞', value: '冲' + lunar.getDayChongShengXiao() + ' · 煞' + lunar.getDaySha() },
      { label: '值神', value: lunar.getDayTianShen() + ' · ' + lunar.getDayTianShenType() }
    ];
    var html = [];
    for (var i = 0; i < facts.length; i++) {
      html.push(
        '<div class="fact">' +
        '<div class="fact-label">' + escapeHtml(facts[i].label) + '</div>' +
        '<div class="fact-value' + (facts[i].wrap ? ' is-wrap' : '') + '">' + escapeHtml(facts[i].value) + '</div>' +
        '</div>'
      );
    }
    return html.join('');
  }

  function buildExtraRows(info, yj) {
    var lunar = info.lunar;
    var rows = [];
    var jiShen = lunar.getDayJiShen();
    var xiongSha = lunar.getDayXiongSha();
    if (jiShen && jiShen.length) rows.push(['吉神宜趋', jiShen.join('、')]);
    if (xiongSha && xiongSha.length) rows.push(['凶煞宜忌', xiongSha.join('、')]);
    rows.push(['彭祖百忌', lunar.getPengZuGan() + '；' + lunar.getPengZuZhi()]);
    rows.push(['纳音', lunar.getDayNaYin()]);
    var html = [];
    for (var i = 0; i < rows.length; i++) {
      html.push('<div class="extra-row"><b>' + escapeHtml(rows[i][0]) + '</b><span>' + escapeHtml(rows[i][1]) + '</span></div>');
    }
    return html.join('');
  }

  function chipsHtml(chips) {
    var html = [];
    for (var i = 0; i < chips.length; i++) {
      var dot = chips[i].cat === 'holiday' || chips[i].cat === 'lunar' ||
        chips[i].cat === 'western' || chips[i].cat === 'memorial' ?
        '<span class="dot ' + chips[i].cat + '"></span>' : '';
      html.push(
        '<span class="chip cat-' + chips[i].cat + '">' + dot + escapeHtml(chips[i].name) + '</span>'
      );
    }
    return html.join('');
  }

  function yijiChipsHtml(list) {
    if (!list || !list.length) return '<span class="chip cat-yiji">无</span>';
    var html = [];
    for (var i = 0; i < list.length; i++) {
      html.push('<span class="chip cat-yiji">' + escapeHtml(list[i]) + '</span>');
    }
    return html.join('');
  }

  /* ---------------- 星座运势卡片（任意视图可见） ---------------- */
  function renderHoroscope() {
    if (!el.horoscopePanel) return;
    var enabled = !!state.options.horoscope;
    el.horoscopePanel.hidden = !enabled;
    if (!enabled) {
      el.horoBody.innerHTML = '';
      return;
    }

    var selected = state.selected;
    var sign = getSelectedSign();
    var ho = getHoroscope(sign, selected);
    var isToday = sameDate(selected, today);

    el.horoDate.textContent = (isToday ? '今日' : (selected.getMonth() + 1) + '月' + selected.getDate() + '日') +
      ' · ' + sign + ' · 仅供娱乐';
    el.horoSignPill.textContent = '综合 ' + ho.overall + '%';

    var signsHtml = [];
    for (var si = 0; si < SIGN_LIST.length; si++) {
      var signName = SIGN_LIST[si];
      signsHtml.push(
        '<button class="horo-sign' + (signName === sign ? ' is-active' : '') + '" type="button" data-sign="' +
        escapeHtml(signName) + '" aria-pressed="' + (signName === sign ? 'true' : 'false') + '">' +
        escapeHtml(signName) + '</button>'
      );
    }

    el.horoBody.innerHTML =
      '<div class="horo-card">' +
      '<div class="section-label">选择星座</div>' +
      '<div class="horo-signs">' + signsHtml.join('') + '</div>' +
      '<div class="horo-top">' +
      '<div><div class="horo-name">' + escapeHtml(ho.sign) + '</div>' +
      '<div class="horo-stars">' + ho.stars + '</div></div>' +
      '<div class="horo-score">' + ho.overall + '<small>%</small></div>' +
      '</div>' +
      '<div class="horo-bars">' +
      horoBar('爱情运', ho.love) +
      horoBar('工作运', ho.career) +
      horoBar('财富运', ho.wealth) +
      '</div>' +
      '<div class="horo-luck">' +
      '<span class="chip">幸运色 ' + escapeHtml(ho.luckyColor) + '</span>' +
      '<span class="chip">幸运数字 ' + ho.luckyNumber + '</span>' +
      '<span class="chip">速配星座 ' + escapeHtml(ho.match) + '</span>' +
      '</div>' +
      '<p class="horo-text">' + escapeHtml(ho.text) + '</p>' +
      '<p class="horo-source">运势由本地算法按日期与星座生成，仅供娱乐参考。</p>' +
      '</div>';
  }

  /* ---------------- 设置 ---------------- */
  function renderSettings() {
    var html = [];
    for (var key in OPTION_META) {
      if (!Object.prototype.hasOwnProperty.call(OPTION_META, key)) continue;
      var meta = OPTION_META[key];
      html.push(
        '<label class="switch-row">' +
        '<span class="switch-icon ' + key + '" aria-hidden="true">' + meta.icon + '</span>' +
        '<span class="switch-copy"><strong>' + escapeHtml(meta.title) + '</strong><small>' + escapeHtml(meta.desc) + '</small></span>' +
        '<span class="switch">' +
        '<input type="checkbox" role="switch" data-key="' + key + '" aria-label="' + escapeHtml(meta.title) + '"' +
        (state.options[key] ? ' checked' : '') + '>' +
        '<span class="switch-track"><span class="switch-thumb"></span></span>' +
        '</span>' +
        '</label>'
      );
    }
    el.settingsList.innerHTML = html.join('');
  }

  /* ---------------- 视图切换与导航 ---------------- */
  function setView(view) {
    if (['day', 'month', 'year'].indexOf(view) === -1 || view === state.view) return;
    state.view = view;
    if (view === 'day') {
      state.cursor = startOfDay(state.selected);
    } else if (view === 'month') {
      state.cursor = new Date(state.selected.getFullYear(), state.selected.getMonth(), 1);
    } else {
      state.cursor = new Date(state.selected.getFullYear(), 0, 1);
    }
    renderAll(true);
  }

  function goToday() {
    state.selected = startOfDay(new Date());
    if (state.view === 'day') state.cursor = startOfDay(state.selected);
    else if (state.view === 'month') state.cursor = new Date(state.selected.getFullYear(), state.selected.getMonth(), 1);
    else state.cursor = new Date(state.selected.getFullYear(), 0, 1);
    renderAll(true);
  }

  function navigate(delta) {
    if (state.view === 'day') {
      state.selected = addDays(state.selected, delta);
      state.cursor = startOfDay(state.selected);
    } else if (state.view === 'month') {
      var nextMonth = addMonths(state.cursor, delta);
      state.cursor = nextMonth;
      var dim = daysInMonth(nextMonth.getFullYear(), nextMonth.getMonth());
      state.selected = new Date(nextMonth.getFullYear(), nextMonth.getMonth(), clamp(state.selected.getDate(), 1, dim));
    } else {
      var nextYear = state.cursor.getFullYear() + delta;
      state.cursor = new Date(nextYear, 0, 1);
      var m = state.selected.getMonth();
      var d = clamp(state.selected.getDate(), 1, daysInMonth(nextYear, m));
      state.selected = new Date(nextYear, m, d);
    }
    renderAll(false);
  }

  function selectDate(date, switchView) {
    state.selected = startOfDay(date);
    if (switchView) {
      state.view = switchView;
    }
    if (state.view === 'year') {
      state.cursor = new Date(state.selected.getFullYear(), 0, 1);
    } else if (state.view === 'month') {
      state.cursor = new Date(state.selected.getFullYear(), state.selected.getMonth(), 1);
    } else {
      state.cursor = startOfDay(state.selected);
    }
    renderAll(!!switchView);
  }

  function moveSelection(days) {
    var next = addDays(state.selected, days);
    state.selected = next;
    if (state.view === 'month' || state.view === 'year') {
      state.cursor = state.view === 'month' ?
        new Date(next.getFullYear(), next.getMonth(), 1) :
        new Date(next.getFullYear(), 0, 1);
    } else {
      state.cursor = next;
    }
    renderAll(false);
    var target = el.monthGrid.querySelector('[data-date="' + dateKey(next) + '"]');
    if (target) target.focus();
  }

  /* ---------------- 移动端手势翻页（跟手滑动） ---------------- */
  var SWIPE_ENTER_MS = 320;
  var SWIPE_SPRING_MS = 300;
  var SWIPE_EASE = ' cubic-bezier(0.22, 0.8, 0.24, 1)';

  function currentViewEl() {
    return state.view === 'day' ? el.viewDay : state.view === 'year' ? el.viewYear : el.viewMonth;
  }

  function swipeSetX(node, x, ms) {
    node.style.transition = ms ? 'transform ' + ms + 'ms' + SWIPE_EASE : 'none';
    node.style.transform = x ? 'translateX(' + x + 'px)' : 'translateX(0)';
    node.style.willChange = 'transform';
  }

  function swipeSetOpacity(node, ratio) {
    node.style.opacity = String(1 - Math.min(0.22, Math.abs(ratio) * 0.22));
  }

  function swipeClear(node) {
    node.style.transition = '';
    node.style.transform = '';
    node.style.opacity = '';
    node.style.willChange = '';
  }

  function enableTouchNav() {
    var isTouch = 'ontouchstart' in window || (navigator.maxTouchPoints > 0);
    var panel = document.getElementById('calendarPanel');
    if (!isTouch || !panel) return;

    var startX = 0;
    var startY = 0;
    var dx = 0;
    var lock = null;
    var tracking = false;
    var animating = false;
    var width = 0;
    var lastDx = 0;
    var lastT = 0;
    var velocity = 0;

    panel.addEventListener('touchstart', function (event) {
      if (animating) {
        /* BUG-02：动画未收尾时收到新手势，立即收尾当前动画再接管，避免快速连滑丢翻页 */
        var pendingGhosts = panel.querySelectorAll('.swipe-ghost');
        for (var i = 0; i < pendingGhosts.length; i++) pendingGhosts[i].remove();
        swipeClear(currentViewEl());
        animating = false;
      }
      if (tracking) return;
      if (event.touches.length !== 1) return;
      var t = event.touches[0];
      startX = t.clientX;
      startY = t.clientY;
      dx = 0;
      lock = null;
      tracking = true;
      lastDx = 0;
      lastT = Date.now();
      velocity = 0;
      width = panel.getBoundingClientRect().width || panel.offsetWidth || 320;
    }, { passive: true });

    panel.addEventListener('touchmove', function (event) {
      if (!tracking || animating) return;
      if (event.touches.length !== 1) {
        /* 出现多指：取消手势并回弹 */
        tracking = false;
        lock = null;
        swipeSetX(currentViewEl(), 0, SWIPE_SPRING_MS);
        setTimeout(function () { swipeClear(currentViewEl()); }, SWIPE_SPRING_MS + 20);
        return;
      }
      var t = event.touches[0];
      var mx = t.clientX - startX;
      var my = t.clientY - startY;

      if (lock === null) {
        if (Math.abs(mx) < 10 && Math.abs(my) < 10) return;
        /* 方向锁定：垂直位移占优时让页面正常滚动 */
        lock = Math.abs(mx) > Math.abs(my) ? 'x' : 'y';
        if (lock === 'y') {
          tracking = false;
          return;
        }
      }
      if (lock !== 'x') return;

      event.preventDefault();
      dx = mx;
      var now = Date.now();
      if (now > lastT) {
        velocity = (dx - lastDx) / (now - lastT);
        lastDx = dx;
        lastT = now;
      }
      /* 未释放手指：面板持续跟随手指，可无限拖动 */
      var node = currentViewEl();
      swipeSetX(node, dx, 0);
      swipeSetOpacity(node, dx / width);
    }, { passive: false });

    panel.addEventListener('touchend', function (event) {
      if (!tracking || animating) {
        tracking = false;
        lock = null;
        return;
      }
      var wasHorizontal = lock === 'x';
      tracking = false;
      lock = null;
      if (!wasHorizontal) return;
      event.preventDefault();

      var node = currentViewEl();
      var threshold = Math.min(width * 0.28, 110);
      var flick = Math.abs(velocity) > 0.5 && Math.abs(dx) > 34;
      var go = 0;
      if (dx < -threshold || (dx < 0 && flick)) go = 1;
      else if (dx > threshold || (dx > 0 && flick)) go = -1;

      if (!go) {
        /* 未达到翻页阈值：弹回原位 */
        swipeSetX(node, 0, SWIPE_SPRING_MS);
        node.style.opacity = '';
        setTimeout(function () {
          if (!animating) swipeClear(node);
        }, SWIPE_SPRING_MS + 20);
        return;
      }

      /* 翻页：双面板联动滑动（旧内容为幽灵层，与新内容同向同距，相邻无空隙） */
      animating = true;
      var viewW = node.offsetWidth || width;
      var outX = -go * viewW;
      var ghost = null;
      try {
        ghost = node.cloneNode(true);
        ghost.removeAttribute('id');
        var ids = ghost.querySelectorAll('[id]');
        for (var gi = 0; gi < ids.length; gi++) ids[gi].removeAttribute('id');
        ghost.classList.add('swipe-ghost');
        /* BUG-03：幽灵层仅用于视觉过渡，禁止读屏重复朗读与 Tab 聚焦其内部按钮 */
        ghost.setAttribute('aria-hidden', 'true');
        ghost.setAttribute('inert', '');
        var gFocusable = ghost.querySelectorAll('button, a, input, select, textarea, [tabindex]');
        for (var gf = 0; gf < gFocusable.length; gf++) gFocusable[gf].setAttribute('tabindex', '-1');
        /* offsetLeft/Top 相对 panel 内边距盒，与绝对定位 left/top 同基准，且不受 transform 影响 */
        ghost.style.left = node.offsetLeft + 'px';
        ghost.style.top = node.offsetTop + 'px';
        ghost.style.width = viewW + 'px';
        ghost.style.transition = 'none';
        ghost.style.transform = 'translateX(' + dx + 'px)';
        ghost.style.opacity = node.style.opacity || '';
        ghost.style.willChange = 'transform';
        panel.appendChild(ghost);
      } catch (err) {
        ghost = null;
      }

      /* node 载入新内容并瞬移到与旧内容相邻的起始位（条带模型：go*viewW + dx） */
      swipeSetX(node, go * viewW + dx, 0);
      navigate(go);
      void node.offsetWidth;

      requestAnimationFrame(function () {
        if (ghost) swipeSetX(ghost, outX, SWIPE_ENTER_MS);
        swipeSetX(node, 0, SWIPE_ENTER_MS);
        node.style.opacity = '';
        setTimeout(function () {
          if (ghost && ghost.parentNode) ghost.parentNode.removeChild(ghost);
          swipeClear(currentViewEl());
          animating = false;
        }, SWIPE_ENTER_MS + 30);
      });
    });

    panel.addEventListener('touchcancel', function () {
      tracking = false;
      lock = null;
      if (animating) return;
      var node = currentViewEl();
      swipeSetX(node, 0, SWIPE_SPRING_MS);
      node.style.opacity = '';
      setTimeout(function () {
        if (!animating) swipeClear(currentViewEl());
      }, SWIPE_SPRING_MS + 20);
    });
  }

  /* ---------------- 页面路由（主页 / 设置页） ---------------- */
  var mainScrollY = 0;

  function pageFromHash() {
    return (window.location.hash || '') === '#/settings' ? 'settings' : 'main';
  }

  function showPage(page, options) {
    var opts = options || {};
    if (page !== 'settings' && page !== 'main') page = 'main';
    if (page === state.page && !opts.force) return;
    if (page === 'settings' && state.page === 'main') {
      mainScrollY = window.scrollY || window.pageYOffset || 0;
    }
    state.page = page;
    el.mainPage.hidden = page !== 'main';
    el.settingsPage.hidden = page !== 'settings';
    el.homeBar.hidden = page !== 'main';
    el.settingsBar.hidden = page !== 'settings';
    document.body.setAttribute('data-page', page);
    document.title = page === 'settings' ? '设置 · 万年历' : '万年历 · 农历 · 宜忌 · 法定节假日';
    if (page === 'main') {
      if (opts.restoreScroll !== false) {
        window.scrollTo(0, mainScrollY);
      }
    } else {
      window.scrollTo(0, 0);
    }
    if (!opts.fromHash) {
      try {
        var targetHash = page === 'settings' ? '#/settings' : '#/';
        if (window.location.hash !== targetHash) {
          window.history.pushState(null, '', targetHash);
        }
      } catch (e) { /* 忽略 */ }
    }
    /* 焦点管理：切页后焦点交给新页面的主操作按钮，避免焦点落到隐藏元素 */
    try {
      var focusTarget = page === 'settings' ? el.backBtn : el.settingsBtn;
      if (focusTarget) focusTarget.focus({ preventScroll: true });
    } catch (e) { /* 忽略 */ }
  }

  function syncUrl() {
    try {
      if (window.location.protocol === 'file:') return;
      var url = new URL(window.location.href);
      url.searchParams.set('view', state.view);
      window.history.replaceState(null, '', url.toString());
    } catch (e) {
      /* 忽略 */
    }
  }

  /* ---------------- 节假日在线数据 ---------------- */
  function ensureHolidayCache(year) {
    if (loadedHolidayYears.get(year)) return;
    loadedHolidayYears.set(year, true);
    try {
      var raw = localStorage.getItem(HOLIDAY_CACHE_PREFIX + year);
      if (!raw) return;
      var cached = JSON.parse(raw);
      if (cached && cached.days) {
        remoteHolidays.set(year, new Map(Object.keys(cached.days).map(function (key) {
          return [key, cached.days[key]];
        })));
        infoCache.clear();
      }
    } catch (e) {
      /* 忽略损坏缓存 */
    }
  }

  function syncHolidayYear(year) {
    if (!year || year < 2000 || year > 2100) return;
    if (typeof fetch !== 'function') return;
    if (attemptedHolidayYears.get(year)) return;
    attemptedHolidayYears.set(year, true);
    ensureHolidayCache(year);

    var cached = null;
    try {
      var raw = localStorage.getItem(HOLIDAY_CACHE_PREFIX + year);
      cached = raw ? JSON.parse(raw) : null;
    } catch (e) {
      cached = null;
    }
    if (cached && cached.at && Date.now() - cached.at < HOLIDAY_CACHE_TTL) {
      return;
    }

    var controller = null;
    var timer = 0;
    try {
      controller = new AbortController();
      timer = setTimeout(function () { controller.abort(); }, 5000);
    } catch (e) {
      controller = null;
    }

    fetch(TIMOR_API + year + '/', controller ? { signal: controller.signal } : {})
      .then(function (response) {
        if (!response.ok) throw new Error('HTTP ' + response.status);
        return response.json();
      })
      .then(function (data) {
        if (!data || data.code !== 0 || !data.holiday) throw new Error('bad data');
        var days = {};
        var keys = Object.keys(data.holiday);
        for (var i = 0; i < keys.length; i++) {
          var md = keys[i];
          var item = data.holiday[md] || {};
          var date = item.date || (year + '-' + md);
          days[date] = {
            name: normalizeHolidayName(item.name),
            work: !item.holiday
          };
        }
        if (!Object.keys(days).length) throw new Error('empty');
        var payload = { at: Date.now(), days: days };
        try {
          localStorage.setItem(HOLIDAY_CACHE_PREFIX + year, JSON.stringify(payload));
        } catch (e) { /* 忽略 */ }
        remoteHolidays.set(year, new Map(Object.keys(days).map(function (key) {
          return [key, days[key]];
        })));
        infoCache.clear();
        if (el.dataStatus) el.dataStatus.textContent = '（已同步在线数据）';
        if (year === state.cursor.getFullYear() || year === state.selected.getFullYear()) {
          renderAll(false);
        }
      })
      .catch(function () {
        if (el.dataStatus && !cached) el.dataStatus.textContent = '（内置公告数据）';
      })
      .then(function () {
        if (timer) clearTimeout(timer);
      });
  }

  function setDataStatus(text) {
    if (el.dataStatus) el.dataStatus.textContent = text;
  }

  /* ---------------- 外观（深浅色模式） ---------------- */
  function resolvedTheme() {
    if (themePref === 'light' || themePref === 'dark') return themePref;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function applyTheme() {
    var theme = resolvedTheme();
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.style.colorScheme = theme;
    var meta = document.getElementById('themeColorMeta');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#000000' : '#F2F2F7');
    if (el.themeState) {
      el.themeState.textContent = theme === 'dark' ? '深色' : '浅色';
      if (themePref === 'system') {
        el.themeState.textContent = '跟随系统 · ' + el.themeState.textContent;
      }
    }
    renderThemeSeg();
  }

  function renderThemeSeg() {
    if (!el.themeSeg) return;
    var order = ['system', 'light', 'dark'];
    var index = order.indexOf(themePref);
    el.themeSeg.style.setProperty('--seg-index', String(index < 0 ? 0 : index));
    var buttons = el.themeSeg.querySelectorAll('[data-theme-pref]');
    for (var i = 0; i < buttons.length; i++) {
      var active = buttons[i].getAttribute('data-theme-pref') === themePref;
      buttons[i].classList.toggle('is-active', active);
      buttons[i].setAttribute('aria-pressed', active ? 'true' : 'false');
    }
  }

  function setThemePref(pref) {
    if (pref !== 'system' && pref !== 'light' && pref !== 'dark') return;
    themePref = pref;
    try {
      localStorage.setItem(THEME_KEY, pref);
    } catch (e) { /* 忽略 */ }
    applyTheme();
  }

  /* ---------------- 星座运势（本地生成 · 仅供娱乐） ---------------- */
  var SIGN_LIST = ['白羊座', '金牛座', '双子座', '巨蟹座', '狮子座', '处女座',
    '天秤座', '天蝎座', '射手座', '摩羯座', '水瓶座', '双鱼座'];
  var LUCKY_COLORS = ['红色', '橙色', '鹅黄色', '草绿色', '青色', '天蓝色', '紫色', '粉色', '金色', '白色', '黑色', '咖啡色'];
  var HORO_TEXTS = {
    open: ['整体节奏平稳，', '状态在线，', '思路清晰，', '气场渐入佳境，', '灵感不断，', '节奏轻快，', '内心笃定，', '活力回升，', '直觉敏锐，', '能量充沛，', '心态放松，', '干劲十足，'],
    body: ['适合推进手头计划', '与人沟通格外顺利', '不妨大胆表达想法', '留意身边的小机会', '把重要事安排在上午', '别被琐事打乱节奏', '多给自己一点耐心', '适当放慢速度反而更稳', '团队协作事半功倍', '独处充电也很重要', '旧问题会迎来转机', '新的开始值得期待'],
    close: ['记得保持好心情。', '顺其自然即可。', '小小坚持会有回报。', '好运正在靠近。', '稳住，别慌。', '今晚早点休息。', '多喝水，多微笑。', '给自己点个赞。', '留一点时间给热爱。', '保持节奏，稳步向前。', '留意身边的温暖。', '机会留给有准备的人。']
  };

  function hashCode(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function mulberry32(seed) {
    return function () {
      seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function starsOf(score) {
    var full = clamp(Math.round(score / 20), 2, 5);
    var out = '';
    for (var i = 0; i < 5; i++) {
      out += i < full ? '★' : '☆';
    }
    return out;
  }

  function getHoroscope(sign, date) {
    var rand = mulberry32(hashCode(dateKey(date) + '|' + sign));
    function roll() {
      return 55 + Math.floor(rand() * 45);
    }
    var overall = roll();
    var love = roll();
    var career = roll();
    var wealth = roll();
    var luckyColor = LUCKY_COLORS[Math.floor(rand() * LUCKY_COLORS.length)];
    var luckyNumber = 1 + Math.floor(rand() * 9);
    var pool = [];
    for (var i = 0; i < SIGN_LIST.length; i++) {
      if (SIGN_LIST[i] !== sign) pool.push(SIGN_LIST[i]);
    }
    var match = pool[Math.floor(rand() * pool.length)];
    var text = HORO_TEXTS.open[Math.floor(rand() * HORO_TEXTS.open.length)] +
      HORO_TEXTS.body[Math.floor(rand() * HORO_TEXTS.body.length)] + '，' +
      HORO_TEXTS.close[Math.floor(rand() * HORO_TEXTS.close.length)];
    return {
      sign: sign,
      overall: overall,
      stars: starsOf(overall),
      love: love,
      career: career,
      wealth: wealth,
      luckyColor: luckyColor,
      luckyNumber: luckyNumber,
      match: match,
      text: text
    };
  }

  function getSelectedSign() {
    try {
      var saved = localStorage.getItem(SIGN_KEY);
      if (saved && SIGN_LIST.indexOf(saved) !== -1) return saved;
    } catch (e) { /* 忽略 */ }
    var info = getDayInfo(today);
    var from = info.solar.getXingZuo() + '座';
    return SIGN_LIST.indexOf(from) !== -1 ? from : SIGN_LIST[0];
  }

  function horoBar(label, value) {
    return '<div class="horo-bar-tile">' +
      '<div class="horo-bar-label"><span>' + escapeHtml(label) + '</span><b>' + value + '%</b></div>' +
      '<div class="horo-bar"><i style="width:' + value + '%"></i></div>' +
      '</div>';
  }

  /* ---------------- iOS 添加到桌面 ---------------- */
  function detectIOSSafari() {
    var ua = navigator.userAgent || '';
    var isIOS = /iPhone|iPad|iPod/i.test(ua) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (!isIOS) return { ios: false, safari: false, ipad: false };
    var isSafari = /Safari/i.test(ua) && !/(CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo|Mercury|GSA|MicroMessenger|QQBrowser|UCBrowser|BaiduBoxApp|HuaweiBrowser|MiuiBrowser|Quark|SogouMobileBrowser|wechat)/i.test(ua);
    var isIPad = /iPad/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    return { ios: true, safari: isSafari, ipad: isIPad };
  }

  function isStandalone() {
    return (window.navigator.standalone === true) ||
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      (window.matchMedia && window.matchMedia('(display-mode: fullscreen)').matches);
  }

  function setCookie(name, value, maxAgeSeconds) {
    var expires = new Date(Date.now() + maxAgeSeconds * 1000).toUTCString();
    document.cookie = name + '=' + encodeURIComponent(value) + '; expires=' + expires +
      '; max-age=' + maxAgeSeconds + '; path=/; SameSite=Lax';
  }

  function getCookie(name) {
    var prefix = name + '=';
    var parts = document.cookie ? document.cookie.split(';') : [];
    for (var i = 0; i < parts.length; i++) {
      var part = parts[i].replace(/^\s+/, '');
      if (part.indexOf(prefix) === 0) {
        try {
          return decodeURIComponent(part.slice(prefix.length));
        } catch (e) {
          return part.slice(prefix.length);
        }
      }
    }
    return '';
  }

  function getSnoozeUntil() {
    var until = 0;
    try {
      var cookie = getCookie(COOKIE_A2HS);
      if (cookie) {
        var parsed = JSON.parse(cookie);
        if (parsed && parsed.until) until = Math.max(until, Number(parsed.until) || 0);
      }
    } catch (e) { /* 忽略 */ }
    try {
      var raw = localStorage.getItem(STORAGE_A2HS);
      if (raw) {
        var local = JSON.parse(raw);
        if (local && local.until) until = Math.max(until, Number(local.until) || 0);
      }
    } catch (e) { /* 忽略 */ }
    return until;
  }

  function shouldShowInstallBanner() {
    var env = detectIOSSafari();
    if (!env.ios || !env.safari) return false;
    if (isStandalone()) return false;
    if (bannerDismissedSession) return false;
    return Date.now() > getSnoozeUntil();
  }

  function initInstallBanner() {
    if (!shouldShowInstallBanner()) {
      el.installBanner.hidden = true;
      return;
    }
    setTimeout(function () {
      if (!shouldShowInstallBanner()) return;
      el.installBanner.hidden = false;
      window.requestAnimationFrame(function () {
        el.installBanner.classList.add('is-visible');
      });
    }, 1200);
  }

  function hideInstallBanner() {
    el.installBanner.classList.remove('is-visible');
    setTimeout(function () {
      el.installBanner.hidden = true;
    }, 340);
  }

  function applySnooze(mode) {
    if (mode === 'session') {
      bannerDismissedSession = true;
      hideInstallBanner();
      closeSheets();
      showToast('已本次关闭，下次打开页面仍会提示');
      return;
    }
    var duration = mode === '6h' ? 6 * 60 * 60 * 1000 : mode === '1d' ? 24 * 60 * 60 * 1000 : 0;
    var until = mode === 'forever' ? 4102444800000 : Date.now() + duration;
    var maxAge = mode === 'forever' ? 10 * 365 * 24 * 60 * 60 : Math.round(duration / 1000);
    var payload = JSON.stringify({ mode: mode, until: until });
    setCookie(COOKIE_A2HS, payload, maxAge);
    try {
      localStorage.setItem(STORAGE_A2HS, payload);
    } catch (e) { /* 忽略 */ }
    hideInstallBanner();
    closeSheets();
    var label = mode === '6h' ? '6 小时内' : mode === '1d' ? '1 天内' : '以后';
    showToast('已设置：' + label + '不再显示添加到桌面提示');
  }

  function copySiteLink() {
    var text = window.location.href;
    function done() {
      showToast('链接已复制，请在 Safari 中打开');
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () {
        fallbackCopy(text, done);
      });
    } else {
      fallbackCopy(text, done);
    }
  }

  function fallbackCopy(text, done) {
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.left = '-9999px';
    document.body.appendChild(area);
    area.select();
    try {
      document.execCommand('copy');
      done();
    } catch (e) {
      showToast('请长按地址栏复制链接');
    }
    document.body.removeChild(area);
  }

  /* ---------------- 弹层 ---------------- */
  function openSheet(sheet) {
    if (!sheet) return;
    if (currentSheet) {
      closeSheets(true);
    }
    lastFocused = document.activeElement;
    currentSheet = sheet;
    el.modalBackdrop.hidden = false;
    sheet.hidden = false;
    document.body.classList.add('has-sheet');
    window.requestAnimationFrame(function () {
      el.modalBackdrop.classList.add('is-open');
      sheet.classList.add('is-open');
      var first = sheet.querySelector('.sheet-btn');
      if (first) first.focus({ preventScroll: true });
    });
  }

  function closeSheets(silent) {
    if (!currentSheet) {
      el.modalBackdrop.classList.remove('is-open');
      el.modalBackdrop.hidden = true;
      document.body.classList.remove('has-sheet');
      return;
    }
    var sheet = currentSheet;
    currentSheet = null;
    el.modalBackdrop.classList.remove('is-open');
    sheet.classList.remove('is-open');
    document.body.classList.remove('has-sheet');
    if (silent) {
      sheet.hidden = true;
      el.modalBackdrop.hidden = true;
    } else {
      setTimeout(function () {
        if (!currentSheet) {
          el.modalBackdrop.hidden = true;
          sheet.hidden = true;
        }
      }, 320);
    }
    if (!silent && lastFocused && typeof lastFocused.focus === 'function') {
      try { lastFocused.focus({ preventScroll: true }); } catch (e) { /* 忽略 */ }
    }
  }

  function trapFocus(event) {
    if (!currentSheet || event.key !== 'Tab') return;
    var focusable = currentSheet.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    if (!focusable.length) return;
    var first = focusable[0];
    var last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  /* ---------------- 轻提示 ---------------- */
  function showToast(message) {
    el.toast.textContent = message;
    el.toast.classList.add('is-visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.toast.classList.remove('is-visible');
    }, 2400);
  }

  /* ---------------- 事件绑定 ---------------- */
  function bindEvents() {
    el.viewTabs.addEventListener('click', function (event) {
      var button = event.target.closest('[data-view]');
      if (button) setView(button.getAttribute('data-view'));
    });

    el.prevBtn.addEventListener('click', function () { navigate(-1); });
    el.nextBtn.addEventListener('click', function () { navigate(1); });
    el.todayBtn.addEventListener('click', goToday);

    el.settingsBtn.addEventListener('click', function () {
      showPage('settings');
    });

    el.backBtn.addEventListener('click', function () {
      showPage('main');
    });

    el.monthGrid.addEventListener('click', function (event) {
      var cell = event.target.closest('.day-cell');
      if (!cell) return;
      var date = parseDateKey(cell.getAttribute('data-date'));
      if (date) selectDate(date, false);
    });

    el.monthGrid.addEventListener('keydown', function (event) {
      var moves = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
      if (moves[event.key]) {
        event.preventDefault();
        moveSelection(moves[event.key]);
      }
    });

    el.weekStrip.addEventListener('click', function (event) {
      var day = event.target.closest('.week-day');
      if (!day) return;
      var date = parseDateKey(day.getAttribute('data-date'));
      if (date) selectDate(date, false);
    });

    el.yearGrid.addEventListener('click', function (event) {
      var title = event.target.closest('.mini-title');
      if (title) {
        var year = parseInt(title.getAttribute('data-year'), 10);
        var month = parseInt(title.getAttribute('data-month'), 10);
        var dim = daysInMonth(year, month);
        state.selected = new Date(year, month, clamp(state.selected.getDate(), 1, dim));
        state.view = 'month';
        state.cursor = new Date(year, month, 1);
        renderAll(true);
        return;
      }
      var day = event.target.closest('.mini-day');
      if (!day || day.classList.contains('is-blank')) return;
      var date = parseDateKey(day.getAttribute('data-date'));
      if (date) selectDate(date, 'day');
    });

    el.settingsList.addEventListener('change', function (event) {
      var input = event.target.closest('input[data-key]');
      if (!input) return;
      var key = input.getAttribute('data-key');
      state.options[key] = input.checked;
      saveOptions();
      renderAll(false);
    });

    el.resetOptions.addEventListener('click', function () {
      state.options = {};
      for (var key in DEFAULT_OPTIONS) {
        if (Object.prototype.hasOwnProperty.call(DEFAULT_OPTIONS, key)) {
          state.options[key] = DEFAULT_OPTIONS[key];
        }
      }
      saveOptions();
      renderSettings();
      renderAll(false);
      showToast('已恢复默认显示设置');
    });

    el.themeSeg.addEventListener('click', function (event) {
      var button = event.target.closest('[data-theme-pref]');
      if (button) setThemePref(button.getAttribute('data-theme-pref'));
    });

    el.horoBody.addEventListener('click', function (event) {
      var sign = event.target.closest('.horo-sign');
      if (!sign) return;
      var name = sign.getAttribute('data-sign');
      try {
        localStorage.setItem(SIGN_KEY, name);
      } catch (e) { /* 忽略 */ }
      renderHoroscope();
    });

    el.installAdd.addEventListener('click', function () {
      openSheet(el.guideSheet);
    });

    el.installClose.addEventListener('click', function () {
      openSheet(el.snoozeSheet);
    });

    el.modalBackdrop.addEventListener('click', function () { closeSheets(); });

    document.addEventListener('click', function (event) {
      if (event.target.closest('[data-close-sheet]')) closeSheets();
      var snooze = event.target.closest('[data-snooze]');
      if (snooze) applySnooze(snooze.getAttribute('data-snooze'));
    });

    el.copyLinkBtn.addEventListener('click', copySiteLink);

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && currentSheet) {
        closeSheets();
        return;
      }
      trapFocus(event);
      if (state.page !== 'main' || currentSheet) return;
      var target = event.target;
      var tag = target && target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (target && target.isContentEditable)) return;
      if (target && target.closest && target.closest('#monthGrid')) return;
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        navigate(-1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        navigate(1);
      }
    });

    window.addEventListener('scroll', function () {
      var topbar = document.querySelector('.topbar');
      if (topbar) topbar.classList.toggle('is-scrolled', window.scrollY > 8);
    }, { passive: true });

    window.addEventListener('popstate', function () {
      try {
        var view = new URLSearchParams(window.location.search).get('view');
        if (view && ['day', 'month', 'year'].indexOf(view) !== -1 && view !== state.view) {
          setView(view);
        }
      } catch (e) { /* 忽略 */ }
    });

    window.addEventListener('hashchange', function () {
      showPage(pageFromHash(), { fromHash: true });
    });
  }

  /* ---------------- PWA ---------------- */
  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    if (!/^https?:$/.test(window.location.protocol)) return;
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () {
        /* 离线能力不可用时不打扰用户 */
      });
    });
  }

  /* ---------------- 启动 ---------------- */
  function init() {
    if (!Solar || !HolidayUtil) {
      var error = document.createElement('div');
      error.className = 'noscript';
      error.textContent = '日历数据加载失败，请刷新页面重试。';
      document.body.appendChild(error);
      return;
    }

    bindEvents();
    enableTouchNav();
    renderSettings();
    applyTheme();
    ensureHolidayCache(today.getFullYear());
    renderAll(false);
    if (pageFromHash() === 'settings') {
      showPage('settings', { fromHash: true, force: true });
    }
    initInstallBanner();
    registerServiceWorker();

    var scheme = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
    if (scheme) {
      var onSchemeChange = function () {
        if (themePref === 'system') applyTheme();
      };
      if (typeof scheme.addEventListener === 'function') {
        scheme.addEventListener('change', onSchemeChange);
      } else if (typeof scheme.addListener === 'function') {
        scheme.addListener(onSchemeChange);
      }
    }

    window.setTimeout(function () {
      syncHolidayYear(today.getFullYear());
    }, 800);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();