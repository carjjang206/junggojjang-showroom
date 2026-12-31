/* 중고짱 실매물 전시장 v6 — C안 하이브리드
   · 데이터: cars.json(요약 21필드) + details/dNN.json(상세 시트 shard, 클릭/딥링크 시에만 1개 fetch) + reels_links.json(쇼츠 링크)
   · 상세 시트 HTML(자동갱신이 계속 같은 형식으로 생성)을 파싱해 v6 상세 화면으로 재구성한다.
     (3초 안심 체크 4종만 표시 — 검사만료·리콜 항목은 화면에서 제외)
*/
(function () {
  'use strict';
  var doc = document;
  var body = doc.body;

  /* ══ 상수 ══ */
  var BODY_LABELS = { all: '전체', light: '경·소형', sedan: '세단', suvr: 'SUV·RV', truck: '화물·승합' };
  var BRAND_LABELS = {
    kr: { all: '전체', hyundai: '현대', kia: '기아', genesis: '제네시스', chevrolet: '쉐보레', renault: '르노', kgm: 'KGM' },
    imp: {
      all: '전체', benz: '벤츠', bmw: 'BMW', audi: '아우디', tesla: '테슬라', vw: '폭스바겐', mini: '미니', volvo: '볼보', landrover: '랜드로버',
      nissan: '닛산', lexus: '렉서스', lincoln: '링컨', maserati: '마세라티', bentley: '벤틀리', infiniti: '인피니티', jaguar: '재규어', jeep: '지프',
      cadillac: '캐딜락', toyota: '토요타', ford: '포드', porsche: '포르쉐', polestar: '폴스타', peugeot: '푸조', honda: '혼다', byd: 'BYD', etc: '기타'
    }
  };
  var KR_BRANDS = ['hyundai', 'kia', 'genesis', 'chevrolet', 'renault', 'kgm'];
  var IMP_BRANDS = ['benz', 'bmw', 'audi', 'tesla', 'vw', 'mini', 'volvo', 'landrover', 'nissan', 'lexus', 'lincoln', 'maserati', 'bentley', 'infiniti', 'jaguar', 'jeep', 'cadillac', 'toyota', 'ford', 'porsche', 'polestar', 'peugeot', 'honda', 'byd', 'etc'];
  var QUICK_LABELS = {
    p1: '1,000만 이하', p2: '1,000~2,000만', p3: '2,000~3,000만', p4: '3,000~5,000만', p5: '5,000만 이상',
    suv: 'SUV', hybrid: '하이브리드', ev: '전기차', gas: '가솔린', diesel: '디젤', lpg: 'LPG', awd: '4륜', shorts: '쇼츠 있음', nofault: '무사고'
  };
  var SORT_LABELS = { rec: '추천순', price_asc: '가격순 ↑', price_desc: '가격순 ↓', km_asc: '주행순 ↑', km_desc: '주행순 ↓', new: '신규입고' };
  var SORT_BASE = { rec: 'rec', price: 'price', km: 'km', 'new': 'new' };
  var K_FAV = 'jj_fav_v1', K_RECENT = 'jj_recent_v1', K_VIEW = 'jj_view_v6', K_CMP = 'jj_cmp_v6';
  var PAGE = 24;
  var SHARE_URL = 'https://junggojjang.pages.dev/';
  var ADDR = '인천광역시 서해구 염곡로52, 206호';
  var TEL = '050-6771-1991';
  var KAKAO = 'https://open.kakao.com/o/s5chj22i';
  var SAFE_KEYS = ['사고이력', '단순수리', '용도변경', '침수·화재'];

  /* ══ DOM ══ */
  function $(id) { return doc.getElementById(id); }
  var scrHome = $('scrHome'), scrList = $('scrList'), scrFav = $('scrFav'), scrSell = $('scrSell');
  var tabBar = $('tabBar');
  var heroTotal = $('heroTotal');
  var heroQ = $('heroQ'), heroSearchForm = $('heroSearchForm');
  var homeQuick = $('homeQuick');
  var contractStrip = $('contractStrip'), contractRow = $('contractRow'), contractCount = $('contractCount');
  var homeRecent = $('homeRecent'), homeRecentRow = $('homeRecentRow');
  var listRecent = $('listRecent'), listRecentRow = $('listRecentRow');
  var listBack = $('listBack'), ibarTitle = $('ibarTitle'), ibarCount = $('ibarCount'), ibarNote = $('ibarNote');
  var listSearchFocus = $('listSearchFocus');
  var qInput = $('q'), qClear = $('qClear');
  var hallSeg = $('hallSeg');
  var bodyChipsBox = $('bodyChips'), brandChipsBox = $('brandChips');
  var quickChipsBox = $('quickChips');
  var sortTabs = $('sortTabs');
  var viewToggle = $('viewToggle');
  var baysEl = $('bays');
  var v2Stat = $('v2Stat'), moreBox = $('v2More'), moreBtn = $('v2MoreBtn'), moreEnd = $('v2MoreEnd'), emptyResult = $('emptyResult'), resetFilterBtn = $('resetFilter');
  var favList = $('favList'), favEmpty = $('favEmpty'), favCount = $('favCount'), favBadge = $('favBadge');
  var veil = $('veil'), box = $('sheetbox');
  var routeVeil = $('routeVeil'), routeBox = $('routeBox'), copyAddrBtn = $('copyAddr');
  var cmpVeil = $('cmpVeil'), cmpBox = $('cmpBox'), cmpBar = $('cmpBar'), cmpChips = $('cmpChips'), cmpGo = $('cmpGo'), cmpBody = $('cmpBody'), cmpClearBtn = $('cmpClear'), cmpClose2Btn = $('cmpClose2');
  var toastEl = $('toast');
  var inspBox = $('inspBox'), inspVeil = $('inspVeil'), inspStage = $('inspStage'), inspLead = $('inspLead'), inspTitle = $('inspTitle'), inspZoomBtn = $('inspZoom');
  var lb = $('lightbox'), lbImg = $('lbImg'), lbStage = $('lbStage'), lbCount = $('lbCount'), lbStrip = $('lbStrip'), lbZoom = $('lbZoom'), lbClose = $('lbClose'), lbPrev = $('lbPrev'), lbNext = $('lbNext');

  /* ══ 상태 ══ */
  var cars = [], meta = {}, byPlate = {}, bySlug = {}, bayCat = [], bayBrand = [], reelsMap = {};
  var dataReady = false;
  // 쇼츠 링크(작은 파일) — 상세 영상 카드 보강용 (시트에 sh-videos가 없는 일부 차량)
  var reelsReady = fetch('reels_links.json', { cache: 'force-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
    if (j && j.cars) reelsMap = j.cars;
  }).catch(function () {});
  var state = { screen: 'home', hall: 'all', tab: 'all', brand: 'all', q: '', quick: '', sort: 'rec' };
  var list = [], shown = 0;
  var favs = [], recent = [];
  var currentPlate = null, pendingPlate = null, openerEl = null;
  var sheetOpen = false, routeOpen = false, cmpOpen = false, inspOpen = false, lbOpen = false;
  var cmpSel = [];
  var shardCache = {};
  var toastTimer = null, scrollRaf = false;

  /* ══ 유틸 ══ */
  function attr(el, n) { var v = el && el.getAttribute ? el.getAttribute(n) : null; return v == null ? '' : v; }
  function hasClass(el, c) { return !!(el && el.classList && el.classList.contains(c)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      if (c === '&') return '&amp;'; if (c === '<') return '&lt;'; if (c === '>') return '&gt;'; if (c === '"') return '&quot;'; return '&#39;';
    });
  }
  function addComma(s) { var p = String(s).split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ','); return p.join('.'); }
  function fmtMan(x) { var v = Math.round(x * 10) / 10; return addComma(v % 1 === 0 ? String(v) : v.toFixed(1)); }
  function fmtRate(x) { var v = Math.round(x * 10) / 10; return v % 1 === 0 ? String(v) : v.toFixed(1); }
  function fmtKm(v) { var n = parseInt(v, 10); return isNaN(n) ? String(v || '') : addComma(n) + 'km'; }
  function normalizeQ(s) { return String(s || '').toLowerCase().replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, ''); }
  function normPlate(s) { return String(s || '').replace(/\s+/g, '').toUpperCase(); }
  function pad2(n) { return n < 10 ? '0' + n : String(n); }
  function blurActive() { try { var a = doc.activeElement; if (a && a !== doc.body && a.blur) a.blur(); } catch (e) {} }
  function scrollTop() { window.scrollTo(0, 0); }
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg; toastEl.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toastEl.classList.remove('show'); }, 2600);
  }
  function loadArr(key) { try { var v = JSON.parse(localStorage.getItem(key) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  function saveArr(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }

  /* ══ 분류 ══ */
  function impBrandOf(nm) {
    var s = String(nm || '').replace(/^\s+/, ''), up = s.toUpperCase();
    if (s.indexOf('벤츠') === 0 || s.indexOf('메르세데스') === 0 || s.indexOf('마이바흐') === 0) return 'benz';
    if (up.indexOf('BMW') === 0) return 'bmw';
    if (s.indexOf('아우디') === 0) return 'audi';
    if (s.indexOf('테슬라') === 0) return 'tesla';
    if (s.indexOf('폭스바겐') === 0) return 'vw';
    if (up.indexOf('MINI') === 0 || s.indexOf('미니') === 0) return 'mini';
    if (s.indexOf('볼보') === 0) return 'volvo';
    if (s.indexOf('랜드로버') === 0) return 'landrover';
    if (s.indexOf('닛산') === 0) return 'nissan';
    if (s.indexOf('렉서스') === 0) return 'lexus';
    if (s.indexOf('링컨') === 0) return 'lincoln';
    if (s.indexOf('마세라티') === 0) return 'maserati';
    if (s.indexOf('벤틀리') === 0) return 'bentley';
    if (s.indexOf('인피니티') === 0) return 'infiniti';
    if (s.indexOf('재규어') === 0) return 'jaguar';
    if (s.indexOf('지프') === 0) return 'jeep';
    if (s.indexOf('캐딜락') === 0) return 'cadillac';
    if (s.indexOf('토요타') === 0 || s.indexOf('도요타') === 0) return 'toyota';
    if (s.indexOf('포드') === 0) return 'ford';
    if (s.indexOf('포르쉐') === 0) return 'porsche';
    if (s.indexOf('폴스타') === 0) return 'polestar';
    if (s.indexOf('푸조') === 0) return 'peugeot';
    if (s.indexOf('혼다') === 0) return 'honda';
    if (up.indexOf('BYD') === 0 || s.indexOf('비야디') === 0) return 'byd';
    return 'etc';
  }
  function krBrandOf(nm) {
    if (nm.indexOf('현대') === 0) return 'hyundai';
    if (nm.indexOf('기아') === 0) return 'kia';
    if (nm.indexOf('제네시스') === 0) return 'genesis';
    if (nm.indexOf('쉐보레') === 0) return 'chevrolet';
    if (nm.indexOf('르노') === 0) return 'renault';
    if (nm.indexOf('KG') === 0) return 'kgm';
    return 'etc';
  }
  function catOf(c) {
    if (c.t === '경차') return 'light';
    if (c.b === 'sedan') return 'sedan';
    if (c.b === 'suv') return 'suvr';
    if (c.b === 'truck') return 'truck';
    return 'etc';
  }
  function brandLabel(key) {
    if (BRAND_LABELS.kr[key]) return BRAND_LABELS.kr[key];
    return BRAND_LABELS.imp[key] || key;
  }

  /* ══ 데이터 로드 ══ */
  function loadData() {
    var xhr = new XMLHttpRequest();
    xhr.open('GET', 'cars.json', true);
    xhr.onload = function () {
      var d = null;
      try { d = JSON.parse(xhr.responseText); } catch (e) { d = null; }
      if ((xhr.status && xhr.status !== 200) || !d || !d.cars) { failLoad(); return; }
      meta = d.meta || {};
      var arr = d.cars, kc = 0, ic = 0;
      for (var i = 0; i < arr.length; i++) {
        var a = arr[i];
        var c = {
          p: a[0], s: a[1], h: a[2], b: a[3], n: a[4], y: a[5], ym: a[6], km: a[7], pr: a[8], c: a[9],
          f: a[10], g: a[11], t: a[12], st: a[13], q: a[14] || '', x: a[15] || '', sg: a[16], sp: a[17], ph: a[18], rl: a[19], bd: a[20]
        };
        c.idx = i;
        c.no = c.h === 'kr' ? 'K-' + pad2(++kc) : 'I-' + pad2(++ic);
        c.img = c.sg ? ('img/showroom_' + pad2(c.sg) + '.jpg') : ((meta.r2 || '') + '/photos/' + c.s + '/R1.jpg');
        c.pos = !c.sg ? 'center' : ((meta.pos && meta.pos[c.sp]) || '0% 0%');
        // 스프라이트(4열×4행 600×450)는 400% 400% + 칸 위치로 잘라서 쓴다. R2 사진은 cover.
        c.imgSize = c.sg ? '400% 400%' : 'cover';
        c.imgStyle = "background-image:url('" + c.img.replace(/'/g, '%27') + "');background-size:" + c.imgSize + ';background-position:' + c.pos + ';';
        cars.push(c);
        byPlate[normPlate(c.p)] = c;
        bySlug[c.s] = c;
        bayCat[i] = catOf(c);
        bayBrand[i] = c.h === 'kr' ? krBrandOf(c.n) : impBrandOf(c.n);
      }
      dataReady = true;
      syncStaticCounts();
      initCmp();
      renderAll();
      openFromUrl();
    };
    xhr.onerror = failLoad;
    xhr.send();
  }
  function failLoad() {
    if (baysEl) baysEl.innerHTML = '<div class="v2-load-err">차량 목록을 불러오지 못했어요. 잠시 후 새로고침해 주세요.</div>';
    if (v2Stat) v2Stat.textContent = '불러오기 실패';
  }
  function syncStaticCounts() {
    if (!meta || !meta.total) return;
    var total = meta.total, kr = meta.kr, imp = meta.imp;
    var els = doc.querySelectorAll('[data-count]');
    for (var i = 0; i < els.length; i++) {
      var k = els[i].getAttribute('data-count');
      if (k === 'total') els[i].textContent = addComma(total);
      else if (k === 'kr') els[i].textContent = addComma(kr);
      else if (k === 'imp') els[i].textContent = addComma(imp);
    }
    if (heroTotal) heroTotal.textContent = addComma(total);
    var bc = { kr: { sedan: 0, suv: 0, truck: 0 }, imp: { sedan: 0, suv: 0, truck: 0 } };
    for (var j = 0; j < cars.length; j++) { var c = cars[j]; if (bc[c.h]) bc[c.h][c.b]++; }
    var subs = doc.querySelectorAll('[data-body-sub]');
    for (var s = 0; s < subs.length; s++) {
      var h = subs[s].getAttribute('data-body-sub');
      if (bc[h]) subs[s].textContent = '세단 ' + addComma(bc[h].sedan) + '대 · SUV ' + addComma(bc[h].suv) + '대 · 화물·승합 ' + addComma(bc[h].truck) + '대';
    }
  }

  /* ══ 필터 ══ */
  function quickMatch(c, key) {
    if (!key) return true;
    if (key === 'p1') return !c.c && c.pr <= 1000;
    if (key === 'p2') return !c.c && c.pr > 1000 && c.pr <= 2000;
    if (key === 'p3') return !c.c && c.pr > 2000 && c.pr <= 3000;
    if (key === 'p4') return !c.c && c.pr > 3000 && c.pr <= 5000;
    if (key === 'p5') return !c.c && c.pr > 5000;
    if (key === 'suv') return bayCat[c.idx] === 'suvr';
    if (key === 'shorts') return c.rl === 1;
    if (key === 'lpg') return c.f === 'LPG';
    var toks = ' ' + c.q + ' ';
    return toks.indexOf(' ' + key + ' ') !== -1;
  }
  function baseMatch(c, cat, brand, q, quick) {
    if (state.hall !== 'all' && c.h !== state.hall) return false;
    if (cat !== 'all' && bayCat[c.idx] !== cat) return false;
    if (brand !== 'all' && bayBrand[c.idx] !== brand) return false;
    if (q && c.x.indexOf(q) === -1) return false;
    if (quick && !quickMatch(c, quick)) return false;
    return true;
  }
  function sortList(arr, sort) {
    function ymVal(c) { return String(c.ym || ''); }
    arr.sort(function (a, b) {
      var ca = a.c ? 1 : 0, cb = b.c ? 1 : 0;
      if (ca !== cb) return ca - cb;
      if (sort === 'price_asc') return (a.pr - b.pr) || (a.idx - b.idx);
      if (sort === 'price_desc') return (b.pr - a.pr) || (a.idx - b.idx);
      if (sort === 'km_asc') return (a.km - b.km) || (a.idx - b.idx);
      if (sort === 'km_desc') return (b.km - a.km) || (a.idx - b.idx);
      if (sort === 'new') {
        var ya = ymVal(a), yb = ymVal(b);
        if (ya !== yb) return ya < yb ? 1 : -1;
        return a.idx - b.idx;
      }
      // 추천순: 쇼츠(영상) 연결 매물 우선 → 최신 연식(신규 입고) 우선
      var ra = a.rl ? 1 : 0, rb = b.rl ? 1 : 0;
      if (ra !== rb) return rb - ra;
      var ma = ymVal(a), mb = ymVal(b);
      if (ma !== mb) return ma < mb ? 1 : -1;
      return a.idx - b.idx;
    });
    return arr;
  }

  /* ══ 카드 HTML ══ */
  function isFav(plate) { return favs.indexOf(plate) !== -1; }
  function heartSvg() { return '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 20.3l-1.2-1.1C6.1 15.1 3 12.3 3 8.9 3 6.2 5.1 4 7.8 4c1.5 0 3 .7 4.2 2 1.2-1.3 2.7-2 4.2-2C18.9 4 21 6.2 21 8.9c0 3.4-3.1 6.2-7.8 10.3z" fill="' + (arguments[0] ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/></svg>'; }
  function badgesHTML(c) {
    var out = '';
    if (c.q.indexOf('nofault') !== -1) out += '<span class="bdg ok">무사고</span>';
    if (c.q.indexOf('awd') !== -1) out += '<span class="bdg blue">4륜</span>';
    if (c.bd & 1) out += '<span class="bdg bad">사고이력</span>';
    if (c.bd & 2) out += '<span class="bdg warn">단순수리</span>';
    if (c.bd & 4) out += '<span class="bdg warn">용도변경</span>';
    return out;
  }
  function priceHTML(c) { return c.c ? '<span class="bay-price contract">계약중</span>' : '<span class="bay-price">' + addComma(c.pr) + '만원</span>'; }
  function bayHTML(c) {
    var nm = esc(c.n), pl = esc(c.p), on = isFav(c.p);
    return '<div class="bay' + (c.c ? ' is-contract' : '') + '" role="button" tabindex="0" data-plate="' + pl + '" data-slug="' + esc(c.s) + '" aria-label="' + pl + ' ' + nm + ' 상세 열기">'
      + '<span class="bay-shot">'
      + '<span class="bay-crop" role="img" aria-label="' + nm + ' 실사 사진" style="' + esc(c.imgStyle) + '"></span>'
      + (c.rl ? '<span class="bc-shorts">쇼츠</span>' : '')
      + '<button class="fav-btn' + (on ? ' on' : '') + '" type="button" data-fav="' + pl + '" aria-pressed="' + (on ? 'true' : 'false') + '" aria-label="' + pl + ' 찜하기">' + heartSvg(on) + '</button>'
      + (c.c ? '<span class="bay-contract">계약중</span>' : '')
      + '<span class="bay-type">' + esc(c.t) + '</span>'
      + '</span>'
      + '<span class="bay-in">'
      + '<span class="bay-name">' + nm + '</span>'
      + '<span class="bay-sub">' + esc(c.y) + ' · ' + fmtKm(c.km) + ' · ' + esc(c.f) + '</span>'
      + '<span class="bay-row">' + priceHTML(c) + '</span>'
      + '<span class="bay-badges">' + badgesHTML(c) + '</span>'
      + '</span>'
      + '</div>';
  }

  /* ══ 목록 렌더 ══ */
  function computeList() {
    var out = [];
    for (var i = 0; i < cars.length; i++) {
      if (baseMatch(cars[i], state.tab, state.brand, state.q, state.quick)) out.push(cars[i]);
    }
    sortList(out, state.sort);
    return out;
  }
  function renderList() {
    if (!baysEl) return;
    var total = list.length;
    var html = '';
    for (var i = 0; i < shown && i < total; i++) html += bayHTML(list[i]);
    baysEl.innerHTML = html;
    if (moreBox) moreBox.hidden = !(total > PAGE);
    if (moreBtn) {
      var remain = Math.max(0, total - shown);
      moreBtn.hidden = !(remain > 0);
      if (remain > 0) moreBtn.innerHTML = '더 보기 <b>' + Math.min(PAGE, remain) + '</b>대';
    }
    if (moreEnd) moreEnd.hidden = !(total > PAGE && shown >= total);
    if (v2Stat) {
      if (total === 0) v2Stat.textContent = '조건에 맞는 차량 없음';
      else v2Stat.textContent = addComma(shown) + ' / ' + addComma(total) + '대 표시' + (shown < total ? ' · 스크롤하면 더 불러와요' : ' · 전체 표시');
    }
    applyCmpUI();
  }
  function loadMore() {
    if (state.screen !== 'list' || shown >= list.length) return;
    shown = Math.min(shown + PAGE, list.length);
    renderList();
  }

  function renderHallSeg() {
    if (!hallSeg) return;
    var btns = hallSeg.querySelectorAll('.hseg');
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].getAttribute('data-hall-sw') === state.hall;
      btns[i].classList.toggle('on', on);
      btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }
  function renderBodyChips(catCounts) {
    if (!bodyChipsBox) return;
    var chips = bodyChipsBox.querySelectorAll('.hchip[data-body-chip]');
    for (var i = 0; i < chips.length; i++) {
      var key = chips[i].getAttribute('data-body-chip');
      var n = key === 'all' ? (state.hall === 'all' ? cars.length : (state.hall === 'kr' ? meta.kr : meta.imp)) : (catCounts[key] || 0);
      var c2 = 0;
      for (var j = 0; j < cars.length; j++) {
        var c = cars[j];
        if (state.hall !== 'all' && c.h !== state.hall) continue;
        if (state.brand !== 'all' && bayBrand[j] !== state.brand) continue;
        if (key === 'all') c2++; else if (bayCat[j] === key) c2++;
      }
      var nEl = chips[i].querySelector('.n');
      if (nEl) nEl.textContent = String(c2);
      var on = key === state.tab;
      chips[i].classList.toggle('on', on);
      chips[i].setAttribute('aria-pressed', on ? 'true' : 'false');
      var ok = on || c2 > 0;
      chips[i].classList.toggle('zero', !ok);
      chips[i].disabled = !ok;
    }
  }
  function renderBrandChips() {
    if (!brandChipsBox) return;
    var counts = {};
    for (var i = 0; i < cars.length; i++) {
      var c = cars[i];
      if (state.hall !== 'all' && c.h !== state.hall) continue;
      if (state.tab !== 'all' && bayCat[i] !== state.tab) continue;
      var k = bayBrand[i];
      counts[k] = (counts[k] || 0) + 1;
    }
    var seq = [];
    var showKr = state.hall === 'all' || state.hall === 'kr';
    var showImp = state.hall === 'all' || state.hall === 'imp';
    var totalInHall = state.hall === 'all' ? cars.length : (state.hall === 'kr' ? meta.kr : meta.imp);
    seq.push({ key: 'all', label: '전체', n: state.tab === 'all' ? totalInHall : Object.keys(counts).reduce(function (a, k2) { return a + counts[k2]; }, 0) });
    if (showKr) for (var ji = 0; ji < KR_BRANDS.length; ji++) { var kk = KR_BRANDS[ji]; seq.push({ key: kk, label: BRAND_LABELS.kr[kk], n: counts[kk] || 0, hall: 'kr' }); }
    if (showImp) for (var mi = 0; mi < IMP_BRANDS.length; mi++) { var ki = IMP_BRANDS[mi]; seq.push({ key: ki, label: BRAND_LABELS.imp[ki], n: counts[ki] || 0, hall: 'imp' }); }
    var html = '';
    for (var s = 0; s < seq.length; s++) {
      var it = seq[s];
      var hide = (state.hall === 'all' && it.key !== 'all' && it.n === 0) || (state.hall === 'imp' && it.key !== 'all' && it.n === 0);
      if (hide) continue;
      var on = it.key === state.brand;
      html += '<button class="hchip' + (on ? ' on' : '') + (it.n === 0 && !on ? ' zero' : '') + '" type="button" data-brand-chip="' + it.key + '" aria-pressed="' + (on ? 'true' : 'false') + '"' + (it.n === 0 && !on ? ' disabled' : '') + '>' + esc(it.label) + ' <span class="n">' + it.n + '</span></button>';
    }
    brandChipsBox.innerHTML = html;
  }
  function renderQuickChips() {
    if (!quickChipsBox) return;
    var chips = quickChipsBox.querySelectorAll('.fchip');
    var rlCount = 0;
    for (var c = 0; c < cars.length; c++) {
      if ((state.hall === 'all' || cars[c].h === state.hall) && cars[c].rl) rlCount++;
    }
    for (var i = 0; i < chips.length; i++) {
      var key = chips[i].getAttribute('data-quick');
      var on = key === state.quick;
      chips[i].classList.toggle('on', on);
      chips[i].setAttribute('aria-pressed', on ? 'true' : 'false');
      if (key === 'shorts') chips[i].innerHTML = '쇼츠 있음 <span class="qn">' + rlCount + '</span>';
    }
  }
  // 정렬 상태 → 버튼 종류(rec·price·km·new)와 라벨
  function sortBaseOf(sort) {
    if (sort === 'price_asc' || sort === 'price_desc') return 'price';
    if (sort === 'km_asc' || sort === 'km_desc') return 'km';
    return SORT_BASE[sort] || 'rec';
  }
  function sortBtnLabel(base, sort) {
    if (base === 'price') return '가격순' + (sort === 'price_asc' ? ' ↑' : sort === 'price_desc' ? ' ↓' : '');
    if (base === 'km') return '주행순' + (sort === 'km_asc' ? ' ↑' : sort === 'km_desc' ? ' ↓' : '');
    if (base === 'new') return '신규입고';
    return '추천순';
  }
  function sortBtnAria(base, sort) {
    if (base === 'price') return '가격순 ' + (sort === 'price_desc' ? '내림차순(높은 가격 먼저)' : sort === 'price_asc' ? '오름차순(낮은 가격 먼저)' : '— 누르면 낮은 가격순');
    if (base === 'km') return '주행순 ' + (sort === 'km_desc' ? '내림차순(긴 주행 먼저)' : sort === 'km_asc' ? '오름차순(짧은 주행 먼저)' : '— 누르면 짧은 주행순');
    if (base === 'new') return '신규입고순(등록연월 최신 먼저)';
    return '추천순(쇼츠 연결·최신 연식 우선)';
  }
  function renderSortTabs() {
    if (!sortTabs) return;
    var bs = sortTabs.querySelectorAll('.stab');
    var curBase = sortBaseOf(state.sort);
    for (var i = 0; i < bs.length; i++) {
      var base = bs[i].getAttribute('data-sort');
      var on = base === curBase;
      bs[i].classList.toggle('on', on);
      bs[i].setAttribute('aria-pressed', on ? 'true' : 'false');
      bs[i].textContent = sortBtnLabel(base, on ? state.sort : '');
      bs[i].setAttribute('aria-label', sortBtnAria(base, on ? state.sort : ''));
    }
  }
  function renderListScreen() {
    renderHallSeg();
    var catCounts = { light: 0, sedan: 0, suvr: 0, truck: 0 };
    renderBodyChips(catCounts);
    renderBrandChips();
    renderQuickChips();
    renderSortTabs();
    list = computeList();
    shown = Math.min(PAGE, list.length);
    var titles = { kr: '국산차 관', imp: '수입차 관', all: '전체 매물' };
    if (ibarTitle) ibarTitle.textContent = titles[state.hall] || '전체 매물';
    if (ibarCount) ibarCount.textContent = addComma(list.length) + '대';
    var parts = [];
    if (state.tab !== 'all') parts.push('차종 ' + (BODY_LABELS[state.tab] || state.tab));
    if (state.brand !== 'all') parts.push('브랜드 ' + brandLabel(state.brand));
    if (state.q !== '') parts.push('“' + (qInput ? qInput.value.replace(/^\s+|\s+$/g, '') : state.q) + '” 검색');
    if (state.quick !== '') parts.push(QUICK_LABELS[state.quick] || state.quick);
    if (ibarNote) { ibarNote.textContent = parts.join(' · '); ibarNote.hidden = parts.length === 0; }
    if (qClear) qClear.hidden = state.q === '';
    if (emptyResult) emptyResult.hidden = list.length !== 0;
    renderList();
    renderRecentTrays();
    syncTabbar();
  }
  function renderAll() {
    if (!dataReady) return;
    renderContractStrip();
    renderRecentTrays();
    renderFavBadge();
    if (state.screen === 'list') renderListScreen();
    else if (state.screen === 'fav') renderFavScreen();
    syncTabbar();
  }

  /* ══ 홈: 지금 계약중 · 최근 본 차량 ══ */
  function renderContractStrip() {
    if (!contractStrip || !contractRow) return;
    var cs = [];
    for (var i = 0; i < cars.length; i++) if (cars[i].c) cs.push(cars[i]);
    if (!cs.length) { contractStrip.hidden = true; return; }
    contractStrip.hidden = false;
    if (contractCount) contractCount.textContent = String(cs.length);
    var html = '';
    for (var j = 0; j < cs.length; j++) {
      var c = cs[j];
      html += '<button class="ccard" type="button" data-plate="' + esc(c.p) + '" aria-label="' + esc(c.p + ' ' + c.n + ' 계약중 — 상세 열기') + '">'
        + '<span class="ccard-shot"><span class="ccard-crop" style="' + esc(c.imgStyle) + '"></span><span class="ccard-medal">계약중</span></span>'
        + '<span class="ccard-in"><span class="ccard-plate">' + esc(c.p) + '</span><span class="ccard-name">' + esc(c.n) + '</span><span class="ccard-sub">' + esc(c.y) + ' · ' + fmtKm(c.km) + '</span></span>'
        + '</button>';
    }
    contractRow.innerHTML = html;
  }
  function recentHTML() {
    var html = '';
    for (var i = 0; i < recent.length; i++) {
      var c = byPlate[normPlate(recent[i])];
      if (!c) continue;
      html += '<div class="rcard">'
        + '<button class="rcard-open" type="button" data-plate="' + esc(c.p) + '" aria-label="' + esc(c.p + ' ' + c.n) + ' 다시 보기">'
        + '<span class="rcard-img" style="' + esc(c.imgStyle) + '"></span>'
        + '<span class="rcard-nm">' + esc(c.n) + '</span>'
        + '<span class="rcard-pr">' + (c.c ? '계약중' : addComma(c.pr) + '만원') + '</span>'
        + '</button>'
        + '<button class="rcard-x" type="button" data-recent-x="' + esc(c.p) + '" aria-label="최근 본 차량에서 빼기">✕</button>'
        + '</div>';
    }
    return html;
  }
  function renderRecentTrays() {
    if (!dataReady) return;
    var valid = [];
    for (var i = 0; i < recent.length; i++) if (byPlate[normPlate(recent[i])]) valid.push(recent[i]);
    if (valid.length !== recent.length) { recent = valid; saveArr(K_RECENT, recent); }
    var html = recentHTML();
    var pairs = [[homeRecent, homeRecentRow], [listRecent, listRecentRow]];
    for (var p = 0; p < pairs.length; p++) {
      if (!pairs[p][0] || !pairs[p][1]) continue;
      pairs[p][0].hidden = recent.length === 0;
      pairs[p][1].innerHTML = html;
    }
  }
  function pushRecent(plate) {
    recent = recent.filter(function (x) { return normPlate(x) !== normPlate(plate); });
    recent.unshift(plate);
    if (recent.length > 12) recent = recent.slice(0, 12);
    saveArr(K_RECENT, recent);
    renderRecentTrays();
  }
  function removeRecent(plate) {
    recent = recent.filter(function (x) { return normPlate(x) !== normPlate(plate); });
    saveArr(K_RECENT, recent);
    renderRecentTrays();
  }
  function clearRecent() {
    recent = []; saveArr(K_RECENT, recent); renderRecentTrays(); toast('최근 본 차량을 지웠어요');
  }

  /* ══ 찜 ══ */
  function renderFavBadge() {
    if (!favBadge) return;
    favBadge.hidden = favs.length === 0;
    favBadge.textContent = favs.length ? String(favs.length) : '';
  }
  function renderFavScreen() {
    if (!favList) return;
    var arr = [];
    for (var i = 0; i < favs.length; i++) { var c = byPlate[normPlate(favs[i])]; if (c) arr.push(c); }
    if (favCount) favCount.textContent = arr.length ? arr.length + '대' : '';
    if (favEmpty) favEmpty.hidden = arr.length !== 0;
    var html = '';
    for (var j = 0; j < arr.length; j++) html += bayHTML(arr[j]);
    favList.innerHTML = html;
    applyCmpUI();
  }
  function toggleFav(plate) {
    var idx = favs.indexOf(plate);
    if (idx === -1) { favs.unshift(plate); toast('찜한 차량에 담았어요'); }
    else { favs.splice(idx, 1); toast('찜에서 뺐어요'); }
    saveArr(K_FAV, favs);
    renderFavBadge();
    var btns = doc.querySelectorAll('.fav-btn[data-fav]');
    for (var i = 0; i < btns.length; i++) {
      if (btns[i].getAttribute('data-fav') === plate) {
        var on = isFav(plate);
        btns[i].classList.toggle('on', on);
        btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
        btns[i].innerHTML = heartSvg(on);
      }
    }
    if (state.screen === 'fav') renderFavScreen();
  }

  /* ══ 화면 전환 ══ */
  function syncTabbar() {
    if (!tabBar) return;
    var tabName = state.screen === 'home' ? 'home' : (state.screen === 'list' ? 'search' : (state.screen === 'fav' ? 'fav' : 'sell'));
    body.setAttribute('data-screen', state.screen);
    body.setAttribute('data-tab', tabName);
    var bs = tabBar.querySelectorAll('.tab');
    for (var i = 0; i < bs.length; i++) {
      var on = bs[i].getAttribute('data-tab-go') === tabName;
      if (on) bs[i].setAttribute('aria-current', 'page'); else bs[i].removeAttribute('aria-current');
    }
  }
  function showScreen(name) {
    state.screen = name;
    scrHome.hidden = name !== 'home';
    scrList.hidden = name !== 'list';
    scrFav.hidden = name !== 'fav';
    scrSell.hidden = name !== 'sell';
    syncTabbar();
    scrollTop();
  }
  function enterHall(h, reset) {
    if (reset !== false) { state.tab = 'all'; state.brand = 'all'; state.quick = ''; state.sort = 'rec'; clearSearch(); }
    state.hall = h === 'kr' || h === 'imp' ? h : 'all';
    showScreen('list');
    renderListScreen();
    blurActive();
  }
  // 검색어 비우기 — 다른 탭·관·카테고리·브랜드로 넘어갈 때 이전 검색문구가 남지 않게
  function clearSearch() {
    state.q = '';
    if (qInput) qInput.value = '';
    if (qClear) qClear.hidden = true;
  }
  function openSearch(q, quick) {
    state.tab = 'all'; state.brand = 'all'; state.sort = 'rec';
    // 홈 'SUV' 칩은 차종 탭(SUV·RV)으로 들어가게 매핑 — 숨은 quick('suv') 필터로 남아 차종 '전체'가 안 풀리던 문제 방지
    if (quick === 'suv') { state.tab = 'suvr'; quick = ''; }
    state.q = q || ''; state.quick = quick || '';
    state.hall = 'all';
    if (qInput) qInput.value = q || '';
    showScreen('list');
    renderListScreen();
    blurActive();
  }
  function switchTab(name) {
    if (name === 'home') { if (state.screen !== 'home') clearSearch(); showScreen('home'); renderRecentTrays(); return; }
    if (name === 'search') {
      if (state.screen !== 'list') { state.hall = 'all'; clearSearch(); renderListScreen(); showScreen('list'); }
      else scrollTop();
      return;
    }
    if (name === 'fav') { if (state.screen !== 'fav') clearSearch(); showScreen('fav'); renderFavScreen(); return; }
    if (name === 'sell') { if (state.screen !== 'sell') clearSearch(); showScreen('sell'); return; }
  }

  /* ══ 상세 시트 ══ */
  function loadShard(suf) {
    if (!shardCache[suf]) {
      shardCache[suf] = fetch('details/d' + suf + '.json', { cache: 'force-cache' }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      });
    }
    return shardCache[suf];
  }
  function parseSheet(html) {
    var d = new DOMParser().parseFromString(html, 'text/html');
    var art = d.querySelector('article.sheet');
    if (!art) return null;
    var out = { imgs: [], yt: null, ig: null, insp: {}, opts: [], extras: [], facts: [] };
    var h3 = art.querySelector('.sh-body h3'); out.name = h3 ? h3.textContent.trim() : '';
    var md = art.querySelector('.sh-model'); out.model = md ? md.textContent.trim() : '';
    var pr = art.querySelector('.sh-price strong');
    out.priceText = pr ? pr.textContent.trim() : '';
    out.contract = pr ? pr.classList.contains('contract') : false;
    var ps = art.querySelector('.sh-price span'); out.priceSub = ps ? ps.textContent.trim() : '';
    function parseAmt(s2) {
      var v = 0, a = String(s2 || '').match(/([\d,]+)\s*억/), b = String(s2 || '').match(/([\d,]+)\s*만원/);
      if (a) v += parseFloat(a[1].replace(/,/g, '')) * 10000;
      if (b) v += parseFloat(b[1].replace(/,/g, ''));
      return v;
    }
    var m = out.priceSub.match(/신차\s*((?:[\d,]+\s*억\s*)?[\d,]+\s*만원)\s*대비\s*약\s*(\d+)%\s*저렴(?:\s*·\s*((?:[\d,]+\s*억\s*)?[\d,]+\s*만원)\s*절감)?/);
    if (m) out.save = { newPrice: m[1].replace(/\s+/g, ' ').trim(), pct: m[2], cut: (m[3] || '').trim() };
    else {
      var m2 = out.priceSub.match(/신차\s*((?:[\d,]+\s*억\s*)?[\d,]+\s*만원)\s*(?:→|->)\s*([\d,]+\s*만원)/);
      if (m2) {
        var np = parseAmt(m2[1]), cp = parseAmt(m2[2]);
        if (np > 0 && cp > 0 && np > cp) out.save = { newPrice: m2[1].trim(), pct: String(Math.round((np - cp) / np * 100)), cut: addComma(Math.round(np - cp)) + '만원' };
      }
    }
    var gim = art.querySelectorAll('.gal-img');
    for (var i = 0; i < gim.length; i++) { var src = gim[i].getAttribute('src'); if (src) out.imgs.push(src); }
    var vids = art.querySelectorAll('.sh-videos a');
    for (var v = 0; v < vids.length; v++) {
      var href = vids[v].getAttribute('href') || '';
      if (href.indexOf('youtube') !== -1 || href.indexOf('youtu.be') !== -1) out.yt = href;
      else if (href.indexOf('instagram') !== -1) out.ig = href;
    }
    var bodyDiv = art.querySelector('.sh-body');
    if (bodyDiv) {
      var directChips = bodyDiv.querySelectorAll(':scope > ul.chips > li');
      for (var ch = 0; ch < directChips.length; ch++) out.chips = (out.chips || []).concat(directChips[ch].textContent.trim());
    }
    var facts = art.querySelectorAll('.sh-facts .fact');
    for (var f = 0; f < facts.length; f++) {
      var dt = facts[f].querySelector('dt'), dd = facts[f].querySelector('dd');
      if (dt && dd) out.facts.push({ k: dt.textContent.trim(), v: dd.textContent.trim() });
    }
    var inspBoxEl = art.querySelector('.sh-insp');
    if (inspBoxEl) {
      var idt = inspBoxEl.querySelector('.insp-date'); out.inspDate = idt ? idt.textContent.trim() : '';
      var iis = inspBoxEl.querySelectorAll('.insp-i');
      for (var ii = 0; ii < iis.length; ii++) {
        var k = iis[ii].querySelector('dt'), vv = iis[ii].querySelector('dd');
        if (k && vv) out.insp[k.textContent.trim()] = { v: vv.textContent.trim(), warn: iis[ii].classList.contains('warn') };
      }
      var nt = inspBoxEl.querySelector('.insp-note'); out.inspNote = nt ? nt.textContent.trim() : '';
    }
    // 3초 안심 체크 보강 — 일부 시트(sh-insp 블록이 없는 레거시 13대)는 sh-status 배지와 sh-facts(확인된 사실)에만 값이 있다.
    // 실제로 값이 있는 항목만 채우고, 어디에도 없으면 비워 둔다(화면에서 회색 '확인 필요'로 표시).
    function putInsp(key, isNone, detail) {
      if (out.insp[key] && out.insp[key].v) return;
      var val = isNone ? '없음' : '있음';
      if (!isNone && detail) {
        detail = String(detail).replace(/^[\s—\-–·:]+/, '').replace(/[\s·]+$/, '').trim();
        if (detail) val += ' · ' + detail;
      }
      out.insp[key] = { v: val, warn: !isNone };
    }
    if (!out.inspDate) {
      var dEl = art.querySelector('.sh-inspview [data-insp-date], .sh-inspview .inspview-note');
      var dm = dEl ? (dEl.getAttribute('data-insp-date') || '') : '';
      if (dm) out.inspDate = dm;
    }
    var stTags = art.querySelectorAll('.sh-status .sb');
    for (var st = 0; st < stTags.length; st++) {
      var stTitle = stTags[st].getAttribute('title') || '';
      var stTxt = stTags[st].textContent.trim();
      if (/사고이력 없음/.test(stTitle) || stTxt === '사고없음') putInsp('사고이력', true);
      else if (/사고이력 있음/.test(stTitle)) putInsp('사고이력', false, stTitle.replace(/^.*사고이력 있음\s*[—\-–]?\s*/, ''));
      if (/단순수리 없음/.test(stTitle) || stTxt === '단순수리 없음') putInsp('단순수리', true);
      else if (/단순수리 있음/.test(stTitle)) putInsp('단순수리', false, stTitle.replace(/^.*단순수리 있음\s*[—\-–]?\s*/, ''));
      if (/용도변경 있음/.test(stTitle)) putInsp('용도변경', false, stTitle.replace(/^.*용도변경 있음\s*[—\-–]?\s*/, ''));
      else if (/용도변경 없음/.test(stTitle) || stTxt === '용도변경 없음') putInsp('용도변경', true);
    }
    for (var ff = 0; ff < out.facts.length; ff++) {
      var fk = out.facts[ff].k, fv = out.facts[ff].v;
      if (fk === '성능기록부') {
        if (/(?:사고이력\s*[·,]?\s*)?단순수리\s*없음/.test(fv)) putInsp('단순수리', true);
        else if (/단순수리\s*있음/.test(fv)) putInsp('단순수리', false);
        if (/사고이력\s*[·,]?\s*(?:단순수리\s*)?없음/.test(fv)) putInsp('사고이력', true);
        else if (/사고이력\s*있음/.test(fv)) putInsp('사고이력', false);
        if (/용도변경\s*없음/.test(fv)) putInsp('용도변경', true);
        else if (/용도변경\s*있음/.test(fv)) putInsp('용도변경', false);
        if (/침수[\s·]*화재\s*없음/.test(fv) || /침수\s*없음/.test(fv)) putInsp('침수·화재', true);
        else if (/침수|화재/.test(fv) && /있음/.test(fv)) putInsp('침수·화재', false);
      } else if (fk === '이력' || fk === '용도변경') {
        if (/용도변경/.test(fv)) {
          if (/없음/.test(fv)) putInsp('용도변경', true);
          else if (/있음/.test(fv)) {
            var ud = fv.replace(/^.*용도변경[:\s]*/, '').replace(/\s*이력\s*있음.*$/, '').replace(/\s*있음.*$/, '').trim();
            putInsp('용도변경', false, ud);
          }
        }
      } else if (fk === '침수·화재' || fk === '침수') {
        if (/없음/.test(fv)) putInsp('침수·화재', true);
        else if (/있음/.test(fv)) putInsp('침수·화재', false);
      }
    }
    var ib = art.querySelector('.insp-open');
    if (ib) out.inspOpen = { demo: ib.getAttribute('data-insp-open') || '', plate: ib.getAttribute('data-insp-plate') || '', name: ib.getAttribute('data-insp-name') || '', date: ib.getAttribute('data-insp-date') || '', pages: parseInt(ib.getAttribute('data-insp-pages'), 10) || 2 };
    var blocks = art.querySelectorAll('.sh-body .sh-block');
    for (var b = 0; b < blocks.length; b++) {
      var bl = blocks[b], h4 = bl.querySelector('h4');
      if (bl.classList.contains('sh-facts') || bl.classList.contains('sh-insp') || bl.classList.contains('sh-inspview')) continue;
      var title = h4 ? h4.textContent.trim() : '';
      if (title.indexOf('옵션') !== -1) {
        var lis = bl.querySelectorAll('li');
        for (var o = 0; o < lis.length; o++) out.opts.push(lis[o].textContent.trim());
      } else if (title) {
        // 보험이력·원부·특기 등 추가 정보 블록 (일부 차량)
        var extra = [];
        var dlEls = bl.querySelectorAll('.insp-i, .fact');
        for (var e = 0; e < dlEls.length; e++) {
          var ek = dlEls[e].querySelector('dt'), ev = dlEls[e].querySelector('dd');
          if (ek && ev) extra.push({ k: ek.textContent.trim(), v: ev.textContent.trim() });
        }
        var ps2 = bl.querySelectorAll('p');
        for (var p2 = 0; p2 < ps2.length; p2++) { var tv = ps2[p2].textContent.trim(); if (tv) extra.push({ k: '', v: tv }); }
        if (extra.length) out.extras.push({ title: title, items: extra });
      }
    }
    return out;
  }

  function ytIdOf(url) {
    if (!url) return '';
    var m = url.match(/(?:shorts\/|watch\?v=|youtu\.be\/|embed\/)([A-Za-z0-9_-]{6,})/);
    return m ? m[1] : '';
  }
  function extColorOf(sheet, car) {
    // 실제 데이터에 외장 색상 정보가 있는 차량만 표시 (시트의 색상 칩 / '외장' 옵션 칩)
    var chips = sheet.chips || [];
    var stn = String(car.st || '').replace(/\s+/g, '');
    var colorWords = /^(흰색|검정|회색|청색|쥐색|은색|청옥|노란|갈색|화이트|블랙|실버|그레이|진회색|남색|주황|빨강|초록|분홍|보라|베이지|카키|청록|금색|갈대색|연두|자주)$/;
    for (var i = 0; i < chips.length; i++) {
      var t = chips[i].replace(/\s+/g, '');
      if (t === stn || t === stn + '시트' || (stn && stn.indexOf(t) === 0)) continue;
      if (colorWords.test(t)) return t;
    }
    for (var o = 0; o < (sheet.opts || []).length; o++) {
      var mm = sheet.opts[o].match(/([가-힣A-Za-z0-9\s]+)\s*외장/);
      if (mm) return mm[1].replace(/\(.*\)/, '').trim();
    }
    return '';
  }

  function buildDetailHTML(car, sheet) {
    var pl = esc(car.p), nm = esc(car.n);
    var price = car.c ? '계약중' : addComma(car.pr) + '만원';
    var ym = String(car.ym || '');
    var y = ym.slice(0, 4), mo = parseInt(ym.slice(5, 7), 10) || 0;
    var hallName = car.h === 'kr' ? '국산차' : '수입차';
    var tag = hallName + ' · ' + car.t;
    var subParts = [car.y, fmtKm(car.km), car.f];
    if (car.q.indexOf('nofault') !== -1) subParts.push('무사고');
    var sub = subParts.join(' · ');
    var imgs = sheet.imgs && sheet.imgs.length ? sheet.imgs : [car.img];

    // 갤러리
    var gal = '';
    for (var gi = 0; gi < imgs.length; gi++) {
      gal += '<figure class="v6d-slide"><img class="v6d-img" src="' + esc(imgs[gi]) + '" alt="' + nm + ' 실사 사진 ' + (gi + 1) + '/' + imgs.length + '" loading="' + (gi === 0 ? 'eager' : 'lazy') + '" decoding="async" width="900" height="675"></figure>';
    }
    var thumbs = '';
    for (var ti = 0; ti < imgs.length; ti++) {
      thumbs += '<button class="d-thumb' + (ti === 0 ? ' is-on' : '') + '" type="button" data-idx="' + ti + '" aria-label="사진 ' + (ti + 1) + ' 보기"><img src="' + esc(imgs[ti]) + '" alt="" loading="lazy" decoding="async"></button>';
    }

    var favOn = isFav(car.p);
    // 상단 고정 바(스크롤해도 상단 고정): 뒤로 · 차량번호 · 공유 · 찜
    var topBar = '<div class="v6d-top">'
      + '<button class="d-circ sh-close" type="button" aria-label="상세 닫기"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M15 4l-8 8 8 8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>'
      + '<strong class="d-plate" aria-label="차량번호 ' + pl + '">' + pl + '</strong>'
      + '<span class="d-side">'
      + '<button class="d-circ" type="button" data-share-car="' + pl + '" data-car-name="' + nm + '" aria-label="이 차 링크 공유"><svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true"><circle cx="18" cy="5" r="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="6" cy="12" r="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="18" cy="19" r="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4" stroke="currentColor" stroke-width="1.8"/></svg></button>'
      + '<button class="d-circ fav-btn' + (favOn ? ' on' : '') + '" type="button" data-fav="' + pl + '" aria-pressed="' + (favOn ? 'true' : 'false') + '" aria-label="' + pl + ' 찜하기">' + heartSvg(favOn) + '</button>'
      + '</span></div>';

    var saveBadge = sheet.save ? '<span class="d-save">신차 대비 ' + esc(sheet.save.pct) + '% ↓</span>' : '';
    var reg = (y && mo) ? '<span class="d-reg">' + y + '년 ' + mo + '월 등록</span>' : '';
    var saveDetail = sheet.save ? '<p class="d-sub">신차 ' + esc(sheet.save.newPrice) + ' 대비 약 ' + esc(sheet.save.pct) + '% 저렴' + (sheet.save.cut ? ' · ' + esc(sheet.save.cut) + ' 절감' : '') + '</p>' : '';

    // 쇼츠 영상 (실제 연결된 차량만) — 시트 sh-videos 우선, 없으면 reels_links.json
    var yt = sheet.yt, ig = sheet.ig;
    var rl = reelsMap[car.p];
    if (!yt && rl && rl.youtube) yt = rl.youtube;
    if (!ig && rl && rl.instagram) ig = rl.instagram;
    var videoHtml = '';
    if (yt) {
      var vid = ytIdOf(yt);
      var thumb = vid ? ('https://i.ytimg.com/vi/' + vid + '/oar2.jpg') : '';
      videoHtml += '<a class="d-video" href="' + esc(yt) + '" target="_blank" rel="noopener" aria-label="' + nm + ' 유튜브 쇼츠 영상 보기 (새 창)">'
        + '<span class="d-video-thumb">'
        + (thumb ? '<img src="' + esc(thumb) + '" alt="" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=\'https://i.ytimg.com/vi/' + esc(vid) + '/hq720.jpg\'">' : '')
        + '<span class="play-ico" aria-hidden="true"><span>▶</span></span>'
        + '</span>'
        + '<span class="d-video-info"><span class="d-video-tag">▶ 유튜브 쇼츠</span><strong>이 차 쇼츠 영상 보기</strong><span class="d-video-sub">실제 업로드된 영상 · 새 창에서 열기</span></span>'
        + '<span class="d-video-arrow" aria-hidden="true">›</span></a>';
    }
    if (ig) videoHtml += '<a class="d-ig" href="' + esc(ig) + '" target="_blank" rel="noopener"><span aria-hidden="true">◎</span> 인스타그램 릴스 보기</a>';

    // 3초 안심 체크 (확정 4종만) — 시트에 없으면 cars.json 플래그(q·bd)로 보강, 근거가 없으면 회색 중립 '확인 필요'
    if (!sheet.insp) sheet.insp = {};
    var qf = (' ' + String(car.q || '').replace(/\s+/g, ' ') + ' ').indexOf(' nofault ') !== -1;
    var bd = parseInt(car.bd, 10) || 0;
    if (!sheet.insp['사고이력'] || !sheet.insp['사고이력'].v) {
      if (qf) sheet.insp['사고이력'] = { v: '없음' };
      else if (bd & 1) sheet.insp['사고이력'] = { v: '있음', warn: true };
    }
    if ((!sheet.insp['단순수리'] || !sheet.insp['단순수리'].v) && (bd & 2)) sheet.insp['단순수리'] = { v: '있음', warn: true };
    if ((!sheet.insp['용도변경'] || !sheet.insp['용도변경'].v) && (bd & 4)) sheet.insp['용도변경'] = { v: '있음', warn: true };
    var safeHtml = '';
    for (var sk = 0; sk < SAFE_KEYS.length; sk++) {
      var key = SAFE_KEYS[sk];
      var it = sheet.insp ? sheet.insp[key] : null;
      var val = it && it.v ? it.v : '';
      var cls = '';
      if (!val || val === '확인 필요') { val = '확인 필요'; cls = ' na'; }
      else {
        var bad = val !== '없음' && val !== '해당없음' && val !== '';
        if (bad) cls = (key === '사고이력' || key === '침수·화재') ? ' bad' : ' warn';
      }
      safeHtml += '<div class="safe-i' + cls + '"><span class="safe-dot" aria-hidden="true"></span><span class="safe-tx"><span class="safe-k">' + esc(key) + '</span><span class="safe-v">' + esc(val) + '</span></span></div>';
    }
    var inspDate = sheet.inspDate ? '<span class="insp-date">' + esc(sheet.inspDate) + '</span>' : '';
    var noteHtml = sheet.inspNote ? '<p class="safe-note">' + esc(sheet.inspNote) + '</p>' : '';
    var inspBtn = '';
    if (sheet.inspOpen) {
      inspBtn = '<button class="insp-btn insp-open" type="button" data-insp-open="' + esc(sheet.inspOpen.demo) + '" data-insp-plate="' + esc(sheet.inspOpen.plate || car.p) + '" data-insp-name="' + esc(sheet.inspOpen.name || car.n) + '" data-insp-date="' + esc(sheet.inspOpen.date || '') + '" data-insp-pages="' + (sheet.inspOpen.pages || 2) + '">📄 성능기록부 원본 PDF 보기 <span aria-hidden="true">›</span></button>';
    }
    var safeCard = '<div class="d-card"><h3 class="d-card-h">3초 안심 체크 <span class="info" title="성능기록부 기준">i</span>' + inspDate + '</h3>'
      + '<div class="safe-grid">' + safeHtml + '</div>' + noteHtml + inspBtn + '</div>';

    // 차량 정보 + 옵션 배지
    var extColor = extColorOf(sheet, car);
    var seatTxt = car.st || '';
    if (seatTxt && !/시트$|시트\s/.test(seatTxt) && seatTxt.length <= 6) seatTxt = seatTxt + ' 시트';
    var infoRows = '';
    infoRows += '<div><dt>차량번호</dt><dd>' + pl + '</dd></div>';
    infoRows += '<div><dt>연식</dt><dd>' + esc(car.y) + (y && mo ? ' · ' + y + '.' + pad2(mo) : '') + '</dd></div>';
    infoRows += '<div><dt>주행거리</dt><dd>' + fmtKm(car.km) + '</dd></div>';
    infoRows += '<div><dt>연료</dt><dd>' + esc(car.f) + '</dd></div>';
    infoRows += '<div><dt>변속기</dt><dd>' + esc(car.g) + '</dd></div>';
    infoRows += '<div><dt>차종</dt><dd>' + esc(car.t) + '</dd></div>';
    if (extColor) infoRows += '<div><dt>외장 색상</dt><dd>' + esc(extColor) + '</dd></div>';
    if (seatTxt) infoRows += '<div><dt>시트 색상</dt><dd>' + esc(seatTxt) + '</dd></div>';

    var awd = (car.q.indexOf('awd') !== -1) || (sheet.chips && sheet.chips.some(function (x) { return /^(AWD|4WD)$/i.test(x.replace(/\s+/g, '')); }));
    var optsHtml = '';
    var seenOpt = {};
    if (awd) { optsHtml += '<span class="d-opt hi">4륜 (AWD/4WD)</span>'; }
    var opts = sheet.opts || [];
    for (var oi = 0; oi < opts.length; oi++) {
      var ot = opts[oi].replace(/\s*\(₩[^)]*\)\s*/g, '').trim();
      if (!ot || seenOpt[ot]) continue;
      seenOpt[ot] = 1;
      var hi = /선루프|썬루프|통풍/.test(ot);
      optsHtml += '<span class="d-opt' + (hi ? ' hi' : ' plain') + '">' + esc(ot) + '</span>';
    }
    var extraHtml = '';
    for (var xi = 0; xi < (sheet.extras || []).length; xi++) {
      var ex = sheet.extras[xi];
      extraHtml += '<div class="d-extra"><div class="d-extra-t" style="font-weight:800;font-size:12.5px;margin-top:8px">' + esc(ex.title) + '</div>';
      for (var xj = 0; xj < ex.items.length; xj++) {
        extraHtml += '<div>' + (ex.items[xj].k ? '<dt>' + esc(ex.items[xj].k) + '</dt><dd>' + esc(ex.items[xj].v) + '</dd>' : '<dd>' + esc(ex.items[xj].v) + '</dd>') + '</div>';
      }
      extraHtml += '</div>';
    }
    var infoCard = '<div class="d-card"><h3 class="d-card-h">차량 정보</h3><dl class="d-info">' + infoRows + '</dl>'
      + (optsHtml ? '<div class="d-opts">' + optsHtml + '</div>' : '')
      + extraHtml + '</div>';

    // 월 할부 예상 계산기
    var calcCard = '';
    if (!car.c && !isNaN(car.pr) && car.pr > 0) {
      calcCard = '<div class="d-card" id="calcCard"><h3 class="d-card-h">월 할부 예상 계산기</h3>'
        + '<div class="calc-row"><span class="calc-k">개월수</span><div class="calc-months" role="group" aria-label="할부 개월수">'
        + [24, 36, 48, 60].map(function (mo2) { return '<button class="cmchip' + (mo2 === 60 ? ' on' : '') + '" type="button" data-months="' + mo2 + '" aria-pressed="' + (mo2 === 60 ? 'true' : 'false') + '">' + mo2 + '개월</button>'; }).join('')
        + '</div></div>'
        + '<div class="calc-row"><label class="calc-k" for="calcDown">선수금</label><input class="calc-slider" id="calcDown" type="range" min="0" max="' + Math.max(0, Math.floor(car.pr * 0.5)) + '" step="10" value="0" aria-label="선수금"><span class="calc-val" id="calcDownV">0원</span></div>'
        + '<div class="calc-row"><label class="calc-k" for="calcRate">연 이율</label><input class="calc-slider" id="calcRate" type="range" min="3" max="15" step="0.1" value="6.9" aria-label="연 이율"><span class="calc-val" id="calcRateV">6.9%</span></div>'
        + '<div class="calc-res"><div class="calc-res-k">예상 월 납입금</div><div class="calc-res-v"><strong class="calc-monthly" id="calcMonthly">—</strong><span class="calc-won" id="calcWon"></span></div><div class="calc-detail" id="calcDetail"></div></div>'
        + '<p class="calc-note">※ 참고용 예상 금액이며 실제 금리·취득세·신용조건에 따라 달라질 수 있습니다.</p></div>';
    }

    // 하단 고정 CTA
    var inquiry = car.p + ' ' + car.n + '(' + price + ') 문의드립니다';
    var inspQ = encodeURIComponent(inquiry);
    var cta = '<div class="d-cta" role="group" aria-label="문의하기">'
      + '<a class="cta tel" href="tel:' + TEL + '" aria-label="전화 문의 ' + TEL + '">📞 ' + TEL + '</a>'
      + '<a class="cta sms" href="sms:' + TEL + '?body=' + inspQ + '" data-sms-body="' + esc(inquiry) + '" aria-label="문자 문의 ' + TEL + '">💬 문자</a>'
      + '<a class="cta kakao" href="' + KAKAO + '" target="_blank" rel="noopener" data-kakao-body="' + esc(inquiry) + '" aria-label="카카오톡 1:1 문의 (새 창)">💬 카톡</a>'
      + '</div>';

    return '<article class="sheet v6d active" data-sheet="' + pl + '" aria-label="' + nm + ' 상세">'
      + topBar
      + '<div class="v6d-gal">'
      + '<div class="v6d-track" tabindex="0" aria-label="' + nm + ' 실사 사진 ' + imgs.length + '장">' + gal + '</div>'
      + '<div class="d-count" aria-hidden="true">1 / ' + imgs.length + '</div>'
      + '</div>'
      + (imgs.length > 1 ? '<div class="d-thumbs" aria-label="' + nm + ' 사진 목록">' + thumbs + '</div>' : '')
      + '<div class="v6d-body">'
      + '<span class="d-tag">' + esc(tag) + '</span>'
      + '<h2 class="d-name">' + esc(sheet.name || car.n) + '</h2>'
      + (sheet.model && sheet.model !== (sheet.name || car.n) ? '<p class="d-model">' + esc(sheet.model) + '</p>' : '')
      + '<p class="d-sub">' + esc(sub) + '</p>'
      + '<div class="d-price-row"><span class="d-price' + (car.c ? ' contract' : '') + '">' + price + '</span>' + saveBadge + (saveBadge ? '' : reg) + '</div>'
      + saveDetail
      + videoHtml
      + safeCard
      + infoCard
      + calcCard
      + '<div class="d-cmp"><button class="cmp-toggle" type="button" data-cmp="' + pl + '" aria-pressed="false">⇄ 나란히 비교 담기</button></div>'
      + '<p class="d-trust">※ 사고·보험·원부 내역은 전화 문의 시 성능기록부 원본으로 투명하게 안내해 드립니다.</p>'
      + '</div>'
      + cta
      + '</article>';
  }

  function initDetail(el, car) {
    var track = el.querySelector('.v6d-track');
    if (!track) return;
    var imgs = el.querySelectorAll('.v6d-img');
    var n = imgs.length;
    var cnt = el.querySelector('.d-count');
    var thumbsBox = el.querySelector('.d-thumbs');
    var thumbs = thumbsBox ? thumbsBox.querySelectorAll('.d-thumb') : [];
    function curIdx() { var i = Math.round(track.scrollLeft / (track.clientWidth || 1)); return Math.max(0, Math.min(n - 1, i)); }
    function sync() {
      var idx = curIdx();
      if (cnt) cnt.textContent = (idx + 1) + ' / ' + n;
      for (var i = 0; i < thumbs.length; i++) thumbs[i].classList.toggle('is-on', i === idx);
      if (thumbs[idx] && thumbsBox && thumbsBox.scrollWidth > thumbsBox.clientWidth) {
        var t = thumbs[idx].offsetLeft - (thumbsBox.clientWidth - thumbs[idx].offsetWidth) / 2;
        if (t < 0) t = 0;
        if (Math.abs(thumbsBox.scrollLeft - t) > 24) thumbsBox.scrollLeft = t;
      }
    }
    track.addEventListener('scroll', function () {
      if (scrollRaf) return; scrollRaf = true;
      window.requestAnimationFrame(function () { scrollRaf = false; sync(); });
    }, { passive: true });
    if (thumbsBox) {
      thumbsBox.addEventListener('click', function (ev) {
        var t = ev.target;
        while (t && t !== thumbsBox) {
          if (hasClass(t, 'd-thumb')) {
            var idx = parseInt(t.getAttribute('data-idx'), 10) || 0;
            var left = idx * track.clientWidth;
            if ('scrollBehavior' in doc.documentElement.style) track.scrollTo({ left: left, behavior: 'smooth' }); else track.scrollLeft = left;
            return;
          }
          t = t.parentNode;
        }
      });
    }
    track.addEventListener('click', function (ev) {
      if (hasClass(ev.target, 'v6d-img')) {
        var items = [];
        for (var i = 0; i < n; i++) items.push({ src: imgs[i].getAttribute('src'), alt: imgs[i].getAttribute('alt') || '' });
        lbOpenAt(items, curIdx());
      }
    });
    if (thumbsBox) thumbsBox.style.display = n > 1 ? '' : 'none';
    sync();

    // 할부 계산기
    var calcMouse = false;
    if (el.querySelector('#calcCard')) initCalc(el, car);

    // 비교 버튼 초기 상태
    applyCmpUI();
  }
  function initCalc(el, car) {
    var priceMan = car.pr;
    var down = el.querySelector('#calcDown');
    var rate = el.querySelector('#calcRate');
    var downV = el.querySelector('#calcDownV');
    var rateV = el.querySelector('#calcRateV');
    var monthly = el.querySelector('#calcMonthly');
    var won = el.querySelector('#calcWon');
    var detail = el.querySelector('#calcDetail');
    var months = 60;
    var req = window.requestAnimationFrame || function (f) { return setTimeout(f, 16); };
    function compute() {
      var dm = down ? parseFloat(down.value) : 0;
      if (isNaN(dm) || dm < 0) dm = 0;
      if (dm > priceMan) dm = priceMan;
      var rt = rate ? parseFloat(rate.value) : 6.9;
      if (isNaN(rt) || rt < 0) rt = 0;
      var principal = Math.max(0, priceMan - dm);
      var r = rt / 100 / 12;
      var m;
      if (principal <= 0) m = 0;
      else if (r <= 0) m = principal * 10000 / months;
      else m = principal * 10000 * r / (1 - Math.pow(1 + r, -months));
      var man = m / 10000;
      if (downV) downV.textContent = dm <= 0 ? '0원' : (fmtMan(dm) + '만원');
      if (rateV) rateV.textContent = fmtRate(rt) + '%';
      if (monthly) monthly.textContent = '월 ' + fmtMan(man) + '만원';
      if (won) won.textContent = '(' + addComma(String(Math.round(m))) + '원)';
      if (detail) detail.textContent = '차량가 ' + fmtMan(priceMan) + '만원 · 선수금 ' + fmtMan(dm) + '만원 · 할부원금 ' + fmtMan(principal) + '만원 · ' + months + '개월 · 연 ' + fmtRate(rt) + '%';
    }
    var mchips = el.querySelectorAll('.cmchip[data-months]');
    for (var i = 0; i < mchips.length; i++) {
      (function (b) {
        b.addEventListener('click', function () {
          months = parseInt(b.getAttribute('data-months'), 10) || 60;
          for (var j = 0; j < mchips.length; j++) {
            var on = mchips[j] === b;
            mchips[j].classList.toggle('on', on);
            mchips[j].setAttribute('aria-pressed', on ? 'true' : 'false');
          }
          compute();
        });
      })(mchips[i]);
    }
    if (down) down.addEventListener('input', compute);
    if (rate) rate.addEventListener('input', compute);
    compute();
  }

  function showSheetEl(el, plate, opener) {
    if (routeOpen) closeRoute();
    if (cmpOpen) closeCompare();
    currentPlate = plate;
    openerEl = opener || null;
    veil.hidden = false; box.hidden = false; box.offsetWidth;
    veil.classList.add('show'); box.classList.add('show');
    sheetOpen = true; pendingPlate = null;
    lockIfNeeded();
    box.scrollTop = 0;
    var closeBtn = el.querySelector('.sh-close');
    if (closeBtn && closeBtn.focus) { try { closeBtn.focus({ preventScroll: true }); } catch (e) {} }
    syncUrl(plate);
    pushRecent(plate);
    applyCmpUI();
  }
  function openSheet(plate, opener) {
    var car = byPlate[normPlate(plate)];
    if (!car) return;
    if (currentPlate === car.p && box.classList.contains('show')) return;
    pendingPlate = car.p; openerEl = opener || null;
    Promise.all([loadShard(car.s.slice(-2)), reelsReady]).then(function (rr) {
      var j = rr[0];
      if (pendingPlate !== car.p) return;
      var html = j && j.s ? j.s[car.s] : '';
      if (!html) { toast('상세 정보를 불러오지 못했어요 — 잠시 후 다시 시도해 주세요'); return; }
      var sheet = parseSheet(html);
      if (!sheet) { toast('상세 정보를 불러오지 못했어요'); return; }
      if (pendingPlate !== car.p) return;
      box.innerHTML = buildDetailHTML(car, sheet);
      var el = box.querySelector('article.v6d');
      if (!el) { toast('상세 정보를 불러오지 못했어요'); return; }
      initDetail(el, car);
      showSheetEl(el, car.p, opener);
    }).catch(function () {
      if (pendingPlate === car.p) pendingPlate = null;
      toast('상세 정보를 불러오지 못했어요 — 잠시 후 다시 시도해 주세요');
    });
  }
  function closeSheet() {
    if (!sheetOpen) return;
    if (lbOpen) lbCloseFn();
    veil.classList.remove('show'); box.classList.remove('show');
    sheetOpen = false; currentPlate = null; pendingPlate = null;
    lockIfNeeded();
    window.setTimeout(function () {
      if (sheetOpen) return;
      box.innerHTML = '';
      veil.hidden = true; box.hidden = true;
    }, 320);
    if (openerEl && openerEl.focus) { try { openerEl.focus({ preventScroll: true }); } catch (e) {} }
    openerEl = null;
    syncUrl('');
  }
  function lockIfNeeded() {
    if (sheetOpen || routeOpen || cmpOpen || inspOpen || lbOpen) body.classList.add('locked');
    else body.classList.remove('locked');
  }

  /* ══ 오시는 길 ══ */
  function openRoute() {
    if (sheetOpen) closeSheet();
    if (cmpOpen) closeCompare();
    routeOpen = true;
    routeVeil.hidden = false; routeBox.hidden = false; routeBox.offsetWidth;
    routeVeil.classList.add('show'); routeBox.classList.add('show');
    lockIfNeeded();
    var btn = routeBox.querySelector('.sh-close');
    if (btn && btn.focus) { try { btn.focus({ preventScroll: true }); } catch (e) {} }
  }
  function closeRoute() {
    if (!routeOpen) return;
    routeVeil.classList.remove('show'); routeBox.classList.remove('show');
    routeOpen = false; lockIfNeeded();
    window.setTimeout(function () { if (routeOpen) return; routeVeil.hidden = true; routeBox.hidden = true; }, 320);
  }

  /* ══ 2대 비교 ══ */
  function initCmp() {
    try { var raw = window.sessionStorage.getItem(K_CMP); if (raw) cmpSel = JSON.parse(raw); } catch (e) { cmpSel = []; }
    if (!cmpSel || typeof cmpSel.length !== 'number') cmpSel = [];
    var out = [];
    for (var i = 0; i < cmpSel.length && out.length < 2; i++) {
      var p = String(cmpSel[i]);
      if (byPlate[normPlate(p)] && out.indexOf(p) === -1) out.push(p);
    }
    cmpSel = out;
    applyCmpUI();
  }
  function saveCmp() { try { window.sessionStorage.setItem(K_CMP, JSON.stringify(cmpSel)); } catch (e) {} }
  function applyCmpUI() {
    var btns = doc.querySelectorAll('.cmp-toggle');
    for (var i = 0; i < btns.length; i++) {
      var pl = btns[i].getAttribute('data-cmp');
      var on = cmpSel.indexOf(pl) !== -1;
      btns[i].classList.toggle('on', on);
      btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
      btns[i].textContent = on ? '⇄ 비교에 담김 — 빼기' : '⇄ 나란히 비교 담기';
    }
    renderCmpBar();
  }
  function renderCmpBar() {
    if (!cmpBar) return;
    if (!cmpSel.length) { cmpBar.hidden = true; body.classList.remove('has-cmp'); return; }
    cmpBar.hidden = false; body.classList.add('has-cmp');
    var html = '';
    for (var i = 0; i < cmpSel.length; i++) {
      html += '<span class="cmp-chip"><b>' + (i + 1) + '</b> ' + esc(cmpSel[i]) + '<button class="cmp-rm" type="button" data-rm="' + esc(cmpSel[i]) + '" aria-label="' + esc(cmpSel[i]) + ' 비교에서 빼기">✕</button></span>';
    }
    if (cmpSel.length === 1) html += '<span class="cmp-chip hint">1대 더 선택하세요</span>';
    cmpChips.innerHTML = html;
    cmpGo.disabled = cmpSel.length !== 2;
  }
  function toggleCmp(btn, fromSheet) {
    var plate = btn.getAttribute('data-cmp');
    if (!byPlate[normPlate(plate)]) return;
    var idx = cmpSel.indexOf(plate);
    if (idx !== -1) {
      cmpSel.splice(idx, 1); saveCmp(); applyCmpUI();
      if (cmpOpen) closeCompare();
      toast('비교에서 뺐어요'); return;
    }
    if (cmpSel.length >= 2) { toast('비교는 2대까지 담을 수 있어요 — 먼저 담은 차를 빼 주세요'); return; }
    cmpSel.push(plate); saveCmp(); applyCmpUI();
    if (cmpSel.length === 2) { if (fromSheet) openCompare(); else toast('2대를 담았어요 — 아래 “나란히 비교”를 누르세요'); }
    else toast('비교에 담았어요 (1/2) — 1대 더 선택하세요');
  }
  function priceText(c) { return c.c ? '계약중' : addComma(c.pr) + '만원'; }
  function zoneLabelOf(c) { return (c.h === 'kr' ? '국산차 관' : '수입차 관') + ' · ' + c.t; }
  function makeCompareHead(c) {
    var th = doc.createElement('th'); th.setAttribute('scope', 'col');
    var wrap = doc.createElement('div'); wrap.className = 'cmp-head';
    var thumb = doc.createElement('div'); thumb.className = 'cmp-thumb';
    var crop = doc.createElement('span'); crop.style.backgroundImage = "url('" + c.img + "')"; crop.style.backgroundPosition = c.pos; crop.style.backgroundSize = c.imgSize || 'cover';
    thumb.appendChild(crop);
    var plate = doc.createElement('span'); plate.className = 'cmp-plate'; plate.textContent = c.p;
    var nm = doc.createElement('span'); nm.className = 'cmp-name'; nm.textContent = c.n;
    wrap.appendChild(thumb); wrap.appendChild(plate); wrap.appendChild(nm);
    th.appendChild(wrap);
    return th;
  }
  function buildCompare(a, b) {
    while (cmpBody.firstChild) cmpBody.removeChild(cmpBody.firstChild);
    var rows = [
      ['연식', a.y, b.y], ['주행거리', fmtKm(a.km), fmtKm(b.km)], ['가격', priceText(a), priceText(b)],
      ['연료', a.f, b.f], ['변속', a.g, b.g], ['시트색', a.st, b.st], ['구역', zoneLabelOf(a), zoneLabelOf(b)]
    ];
    var table = doc.createElement('table'); table.className = 'cmp-table';
    var thead = doc.createElement('thead'); var htr = doc.createElement('tr');
    var corner = doc.createElement('th'); corner.className = 'cmp-corner'; corner.textContent = '항목';
    htr.appendChild(corner); htr.appendChild(makeCompareHead(a)); htr.appendChild(makeCompareHead(b));
    thead.appendChild(htr); table.appendChild(thead);
    var tbody = doc.createElement('tbody');
    for (var i = 0; i < rows.length; i++) {
      var tr = doc.createElement('tr'); var th = doc.createElement('th'); th.setAttribute('scope', 'row'); th.textContent = rows[i][0];
      tr.appendChild(th);
      var diff = rows[i][1] !== rows[i][2];
      var td1 = doc.createElement('td'); td1.textContent = rows[i][1];
      var td2 = doc.createElement('td'); td2.textContent = rows[i][2];
      if (diff) { td1.className = 'diff'; td2.className = 'diff'; }
      tr.appendChild(td1); tr.appendChild(td2); tbody.appendChild(tr);
    }
    table.appendChild(tbody); cmpBody.appendChild(table);
    var hint = doc.createElement('p'); hint.className = 'cmp-hint'; hint.textContent = '※ 사고·보험·원부 내역은 전화 문의 시 성능기록부 원본으로 투명하게 안내해 드립니다.';
    cmpBody.appendChild(hint);
  }
  function openCompare() {
    if (cmpSel.length !== 2) return;
    var a = byPlate[normPlate(cmpSel[0])], b = byPlate[normPlate(cmpSel[1])];
    if (!a || !b) return;
    if (sheetOpen) closeSheet();
    if (routeOpen) closeRoute();
    buildCompare(a, b);
    cmpOpen = true;
    cmpVeil.hidden = false; cmpBox.hidden = false; cmpBox.offsetWidth;
    cmpVeil.classList.add('show'); cmpBox.classList.add('show');
    lockIfNeeded();
    var btn = cmpBox.querySelector('.sh-close');
    if (btn && btn.focus) { try { btn.focus({ preventScroll: true }); } catch (e) {} }
  }
  function closeCompare() {
    if (!cmpOpen) return;
    cmpVeil.classList.remove('show'); cmpBox.classList.remove('show');
    cmpOpen = false; lockIfNeeded();
    window.setTimeout(function () { if (cmpOpen) return; cmpVeil.hidden = true; cmpBox.hidden = true; }, 320);
  }
  function clearCompare() {
    cmpSel = []; saveCmp(); applyCmpUI();
    if (cmpOpen) closeCompare();
    toast('비교 선택을 비웠어요');
  }

  /* ══ 라이트박스 ══ */
  var lbItems = [], lbIdx = 0;
  function lbSetZoom(on) {
    if (!lbImg) return;
    lbImg.classList.toggle('zoomed', !!on);
    if (lbZoom) { lbZoom.setAttribute('aria-pressed', on ? 'true' : 'false'); lbZoom.textContent = on ? '－ 원래대로' : '＋ 확대'; }
    if (!on && lbStage) { lbStage.scrollLeft = 0; lbStage.scrollTop = 0; }
  }
  function lbShow(idx) {
    if (!lbItems.length) return;
    var n = lbItems.length;
    idx = ((idx % n) + n) % n;
    lbIdx = idx; lbSetZoom(false);
    lbImg.src = lbItems[idx].src; lbImg.alt = lbItems[idx].alt || '';
    if (lbCount) lbCount.textContent = (idx + 1) + ' / ' + n;
    if (lbStrip) {
      var ths = lbStrip.querySelectorAll('.lb-thumb');
      for (var i = 0; i < ths.length; i++) ths[i].classList.toggle('is-on', i === idx);
      if (ths[idx] && ths[idx].scrollIntoView) { try { ths[idx].scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); } catch (e) {} }
    }
    if (lbPrev) lbPrev.hidden = n < 2;
    if (lbNext) lbNext.hidden = n < 2;
  }
  function lbOpenAt(items, idx) {
    if (!lb || !lbImg || !items.length) return;
    lbItems = items; lbIdx = idx;
    if (lbStrip) {
      var html = '';
      for (var i = 0; i < items.length; i++) html += '<button class="lb-thumb" type="button" data-idx="' + i + '" aria-label="사진 ' + (i + 1) + ' 보기"><img src="' + items[i].src + '" alt="" loading="lazy"></button>';
      lbStrip.innerHTML = html;
    }
    lb.hidden = false; lbOpen = true;
    doc.body.classList.add('locked');
    lbShow(idx);
    if (lbClose && lbClose.focus) { try { lbClose.focus({ preventScroll: true }); } catch (e) {} }
  }
  function lbCloseFn() {
    if (!lbOpen) return;
    lbOpen = false;
    if (lb) lb.hidden = true;
    lbSetZoom(false); lbItems = [];
    if (lbStrip) lbStrip.innerHTML = '';
    if (!doc.querySelector('.sheetbox.show') && !inspOpen) doc.body.classList.remove('locked');
  }

  /* ══ 성능기록부 원본 뷰어 ══ */
  function inspApplyZoom(on) {
    if (!inspStage) return;
    var pages = inspStage.querySelectorAll('.insp-page');
    for (var i = 0; i < pages.length; i++) pages[i].classList.toggle('zoomed', !!on);
    if (inspZoomBtn) { inspZoomBtn.setAttribute('aria-pressed', on ? 'true' : 'false'); inspZoomBtn.textContent = on ? '－ 원래대로' : '＋ 확대'; }
    if (!on) { inspStage.scrollLeft = 0; inspStage.scrollTop = 0; }
  }
  function openInsp(demo, plate, name, date, pages) {
    if (!inspBox || !inspStage) return;
    var raw = String(demo || '');
    var inspBase = (raw.indexOf('://') > 0 || raw.indexOf('..') === 0 || raw.charAt(0) === '/') ? raw : 'insp/' + raw;
    var html = '';
    for (var i = 1; i <= pages; i++) {
      html += '<img class="insp-page" src="' + inspBase + '/p' + i + '.jpg" alt="' + plate + ' ' + name + ' 성능기록부 원본 ' + i + '쪽" loading="eager" decoding="async">';
    }
    inspStage.innerHTML = html;
    if (inspTitle) inspTitle.textContent = '성능기록부 원본';
    if (inspLead) inspLead.textContent = plate + ' · ' + name + (date ? ' — ' + date + ' 점검 기준' : '') + ' (' + pages + '쪽). 이미지를 누르면 확대됩니다.';
    inspApplyZoom(false);
    inspVeil.hidden = false; inspBox.hidden = false; inspBox.offsetWidth;
    inspVeil.classList.add('show'); inspBox.classList.add('show');
    inspOpen = true; doc.body.classList.add('locked');
    var cb = inspBox.querySelector('.sh-close');
    if (cb && cb.focus) { try { cb.focus({ preventScroll: true }); } catch (e) {} }
  }
  function closeInsp() {
    if (!inspOpen) return;
    inspOpen = false;
    inspVeil.classList.remove('show'); inspBox.classList.remove('show');
    window.setTimeout(function () {
      if (inspOpen) return;
      inspVeil.hidden = true; inspBox.hidden = true; inspStage.innerHTML = '';
      if (!doc.querySelector('.sheetbox.show') && !lbOpen) doc.body.classList.remove('locked');
    }, 320);
  }

  /* ══ 공유 · 복사 ══ */
  function legacyCopy(text) {
    try {
      var ta = doc.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.top = '-1000px'; ta.style.opacity = '0';
      doc.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length);
      var ok = false; try { ok = doc.execCommand('copy'); } catch (e2) { ok = false; }
      doc.body.removeChild(ta); return ok;
    } catch (e) { return false; }
  }
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function copyAddress() {
    var el = doc.getElementById('routeAddr');
    var text = el ? el.textContent.replace(/^\s+|\s+$/g, '') : '';
    if (!text) return;
    if (legacyCopy(text)) { toast('📋 주소를 복사했어요'); return; }
    toast('주소를 길게 눌러 복사해 주세요');
  }
  function shareShowroom() {
    if (navigator.share) {
      try {
        navigator.share({ title: '중고짱 실매물 전시장', text: '중고짱 실매물 전시장 — 실사 사진·가격·성능기록부를 한눈에', url: SHARE_URL }).catch(function (err) {
          if (err && err.name === 'AbortError') return;
          copyText(SHARE_URL).then(function (ok) { toast(ok ? '🔗 전시장 링크를 복사했어요' : '주소창의 주소를 복사해 주세요'); });
        });
        return;
      } catch (e) {}
    }
    copyText(SHARE_URL).then(function (ok) { toast(ok ? '🔗 전시장 링크를 복사했어요' : '주소창의 주소를 복사해 주세요'); });
  }
  function copyShowroomAddr() { copyText(ADDR).then(function (ok) { toast(ok ? '📍 주소를 복사했어요' : '주소를 길게 눌러 복사해 주세요'); }); }
  function shareCar(plate, carName) {
    var url = SHARE_URL + '?car=' + encodeURIComponent(plate);
    var who = carName ? (carName + ' ' + plate) : plate;
    if (navigator.share) {
      try {
        navigator.share({ title: who + ' | 중고짱 실매물 전시장', text: '중고짱 실매물 전시장 — ' + who + ' 실사 사진·가격·성능기록부', url: url }).catch(function (err) {
          if (err && err.name === 'AbortError') return;
          copyText(url).then(function (ok) { toast(ok ? '🔗 이 차 링크를 복사했어요' : '주소창의 주소를 복사해 주세요'); });
        });
        return;
      } catch (e) {}
    }
    copyText(url).then(function (ok) { toast(ok ? '🔗 이 차 링크를 복사했어요' : '주소창의 주소를 복사해 주세요'); });
  }

  /* ══ 딥링크(?car=) · 주소창 동기화 ══ */
  var canon = doc.querySelector('link[rel="canonical"]');
  var ogUrl = doc.querySelector('meta[property="og:url"]');
  var BASE_CANON = canon ? canon.getAttribute('href') : '';
  var BASE_OGURL = ogUrl ? ogUrl.getAttribute('content') : '';
  function syncUrl(plate) {
    try {
      var u = new URL(window.location.href);
      if (plate) {
        if (u.searchParams.get('car') !== plate) {
          u.searchParams.set('car', plate);
          window.history.replaceState(window.history.state, '', u.pathname + '?' + u.searchParams.toString() + u.hash);
        }
      } else if (u.searchParams.has('car')) {
        u.searchParams.delete('car');
        var q = u.searchParams.toString();
        window.history.replaceState(window.history.state, '', u.pathname + (q ? '?' + q : '') + u.hash);
      }
      var carUrl = BASE_CANON + '?car=' + encodeURIComponent(plate);
      if (canon) canon.setAttribute('href', plate ? carUrl : BASE_CANON);
      if (ogUrl) ogUrl.setAttribute('content', plate ? carUrl : BASE_OGURL);
    } catch (e) {}
  }
  function readCarParam() {
    try { return (new URLSearchParams(window.location.search)).get('car') || ''; }
    catch (e) {
      var m = /[?&]car=([^&#]*)/.exec(window.location.search || '');
      if (!m) return '';
      try { return decodeURIComponent(m[1].replace(/\+/g, ' ')); } catch (e2) { return m[1]; }
    }
  }
  function openFromUrl() {
    var raw = readCarParam();
    if (!raw) return;
    var car = byPlate[normPlate(raw)] || bySlug[String(raw).replace(/\s+/g, '')];
    if (!car) { syncUrl(''); toast('🔗 해당 차량을 찾을 수 없어요 — 판매 완료되었을 수 있어요'); return; }
    enterHall(car.h);
    openSheet(car.p, null);
    syncUrl(car.p);
  }

  /* ══ 보기 방식 (1열 ↔ 2열) ══ */
  function readView() { try { var v = localStorage.getItem(K_VIEW); if (v === 'list' || v === 'card') return v; } catch (e) {} return 'card'; }
  function applyView(v, save) {
    if (v !== 'list' && v !== 'card') v = 'card';
    body.setAttribute('data-view', v);
    if (!viewToggle) return;
    var bs = viewToggle.querySelectorAll('.vbtn');
    for (var i = 0; i < bs.length; i++) {
      var on = bs[i].getAttribute('data-view') === v;
      bs[i].classList.toggle('on', on);
      bs[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    if (save) { try { localStorage.setItem(K_VIEW, v); } catch (e) {} }
  }
  applyView(readView(), false);

  /* ══ 이벤트 ══ */
  // 상세 시트 내부 위임
  if (box) {
    box.addEventListener('click', function (ev) {
      var el = ev.target;
      var guard = 0;
      while (el && el !== box && guard < 16) {
        if (el.classList) {
          if (el.classList.contains('sh-close')) { closeSheet(); return; }
          if (el.classList.contains('cmp-toggle')) { toggleCmp(el, true); return; }
          if (el.classList.contains('fav-btn')) { ev.stopPropagation(); toggleFav(el.getAttribute('data-fav')); return; }
          if (el.hasAttribute && el.hasAttribute('data-share-car')) { shareCar(el.getAttribute('data-share-car'), el.getAttribute('data-car-name')); return; }
          if (el.classList.contains('insp-open')) {
            openInsp(el.getAttribute('data-insp-open'), el.getAttribute('data-insp-plate') || '', el.getAttribute('data-insp-name') || '', el.getAttribute('data-insp-date') || '', parseInt(el.getAttribute('data-insp-pages'), 10) || 2);
            return;
          }
          if (el.classList.contains('cta') && el.classList.contains('kakao')) {
            var kb = el.getAttribute('data-kakao-body') || '';
            if (kb) copyText(kb).then(function (ok) { toast(ok ? '💬 문의 문구를 복사했어요 — 카톡 채팅에 붙여넣기' : '카톡 채팅에 차량번호를 남겨 주세요'); });
            return; // 기본 링크 이동은 그대로 진행
          }
        }
        el = el.parentNode; guard++;
      }
    });
    box.addEventListener('input', function () {});
  }
  if (veil) veil.addEventListener('click', closeSheet);
  if (routeVeil) routeVeil.addEventListener('click', closeRoute);
  if (cmpVeil) cmpVeil.addEventListener('click', closeCompare);
  if (inspVeil) inspVeil.addEventListener('click', closeInsp);
  if (inspZoomBtn) inspZoomBtn.addEventListener('click', function () {
    var first = inspStage ? inspStage.querySelector('.insp-page') : null;
    inspApplyZoom(!(first && first.classList.contains('zoomed')));
  });

  // 문서 위임
  doc.addEventListener('click', function (ev) {
    var el = ev.target, guard = 0;
    while (el && el !== doc && guard < 16) {
      if (el.classList) {
        if (el.classList.contains('fav-btn')) { ev.preventDefault(); ev.stopPropagation(); toggleFav(el.getAttribute('data-fav')); return; }
        if (el.classList.contains('insp-page')) { inspApplyZoom(!el.classList.contains('zoomed')); return; }
        if (inspBox && inspBox.contains(el) && el.classList.contains('sh-close')) { closeInsp(); return; }
        if (el.classList.contains('tab')) { switchTab(el.getAttribute('data-tab-go')); return; }
        if (el.classList.contains('hallcard')) { enterHall(el.getAttribute('data-enter')); return; }
        if (el.classList.contains('hseg')) {
          var nh = el.getAttribute('data-hall-sw');
          if (state.hall === nh) return;
          state.hall = nh; state.brand = 'all'; state.tab = 'all'; clearSearch(); renderListScreen(); scrollTop(); return;
        }
        if (el.classList.contains('hchip')) {
          if (el.hasAttribute('data-body-chip')) { state.tab = el.getAttribute('data-body-chip'); clearSearch(); renderListScreen(); scrollTop(); return; }
          if (el.hasAttribute('data-brand-chip')) { state.brand = el.getAttribute('data-brand-chip'); clearSearch(); renderListScreen(); scrollTop(); return; }
        }
        if (el.classList.contains('fchip')) {
          var qk = el.getAttribute('data-quick');
          state.quick = (state.quick === qk) ? '' : qk;
          renderListScreen(); scrollTop(); return;
        }
        if (el.classList.contains('stab')) {
          var sk = el.getAttribute('data-sort');
          if (sk === 'price') state.sort = (state.sort === 'price_asc') ? 'price_desc' : 'price_asc';
          else if (sk === 'km') state.sort = (state.sort === 'km_asc') ? 'km_desc' : 'km_asc';
          else state.sort = sk;
          renderListScreen(); scrollTop(); return;
        }
        if (el.classList.contains('vbtn')) { applyView(el.getAttribute('data-view'), true); return; }
        if (el.classList.contains('qchip') && el.hasAttribute('data-home-quick')) { openSearch('', el.getAttribute('data-home-quick')); return; }
        if (el.classList.contains('ccard')) { openSheet(el.getAttribute('data-plate'), el); return; }
        if (el.classList.contains('bay')) { openSheet(el.getAttribute('data-plate'), el); return; }
        if (el.classList.contains('rcard-open')) { openSheet(el.getAttribute('data-plate'), el); return; }
        if (el.classList.contains('rcard-x')) { removeRecent(el.getAttribute('data-recent-x')); return; }
        if (el.classList.contains('cmp-rm')) {
          var pl = el.getAttribute('data-rm');
          var idx = cmpSel.indexOf(pl);
          if (idx !== -1) { cmpSel.splice(idx, 1); saveCmp(); applyCmpUI(); if (cmpOpen) closeCompare(); }
          return;
        }
        if (el.classList.contains('d-thumb')) return; // initDetail에서 처리
      }
      if (el.getAttribute) {
        if (el.hasAttribute('data-share-showroom')) { shareShowroom(); return; }
        if (el.hasAttribute('data-copy-addr')) { copyShowroomAddr(); return; }
        if (el.hasAttribute('data-open-route')) { openRoute(); return; }
        if (el.hasAttribute('data-close-route')) { closeRoute(); return; }
        if (el.hasAttribute('data-close-cmp')) { closeCompare(); return; }
        if (el.hasAttribute('data-clear-recent')) { clearRecent(); return; }
        if (el.hasAttribute('data-go')) {
          ev.preventDefault();
          var g = el.getAttribute('data-go');
          if (g === 'home') switchTab('home');
          else if (g === 'search') { state.hall = 'all'; clearSearch(); showScreen('list'); renderListScreen(); }
          return;
        }
      }
      if (el.id === 'copyAddr') { copyAddress(); return; }
      if (el.id === 'cmpClear') { clearCompare(); return; }
      if (el.id === 'cmpClose2') { closeCompare(); return; }
      if (el.id === 'cmpGo') { openCompare(); return; }
      if (el.id === 'resetFilter') {
        state.tab = 'all'; state.brand = 'all'; state.q = ''; state.quick = ''; state.sort = 'rec';
        if (qInput) qInput.value = '';
        renderListScreen(); toast('필터를 초기화했어요'); return;
      }
      if (el.id === 'v2MoreBtn') { loadMore(); return; }
      if (el.classList && el.classList.contains('act') && el.getAttribute('data-go')) return;
      el = el.parentNode; guard++;
    }
  });

  // 이전 화면 이동 버튼(찜 빈 화면 '차량 보러 가기' 등은 button[data-go])
  doc.addEventListener('click', function (ev) {
    var t = ev.target;
    if (t && t.matches && t.matches('button[data-go], a[data-go]')) {
      ev.preventDefault();
      var g = t.getAttribute('data-go');
      if (g === 'home') switchTab('home');
      else if (g === 'search') { state.hall = 'all'; clearSearch(); showScreen('list'); renderListScreen(); }
    }
  });

  // 카드 키보드
  if (baysEl) baysEl.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Enter' && ev.key !== ' ' && ev.key !== 'Spacebar') return;
    var bay = ev.target;
    while (bay && bay !== baysEl && !hasClass(bay, 'bay')) bay = bay.parentNode;
    if (!bay || bay === baysEl || ev.target !== bay) return;
    ev.preventDefault(); openSheet(bay.getAttribute('data-plate'), bay);
  });

  if (qInput) {
    qInput.addEventListener('input', function () { state.q = normalizeQ(qInput.value); if (state.screen === 'list') renderListScreen(); });
    qInput.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); blurActive(); } });
  }
  if (qClear) qClear.addEventListener('click', function () {
    if (qInput) qInput.value = '';
    state.q = ''; if (state.screen === 'list') renderListScreen();
    if (qInput && qInput.focus) qInput.focus();
  });
  if (listBack) listBack.addEventListener('click', function () { clearSearch(); showScreen('home'); renderRecentTrays(); });
  if (listSearchFocus) listSearchFocus.addEventListener('click', function () { if (qInput) { qInput.focus(); qInput.select && qInput.select(); } });
  if (heroSearchForm) heroSearchForm.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var q = heroQ ? heroQ.value : '';
    openSearch(q, '');
  });
  if (cmpBar) cmpBar.addEventListener('click', function (ev) {
    var rm = ev.target;
    while (rm && rm !== cmpBar && !hasClass(rm, 'cmp-rm')) rm = rm.parentNode;
    if (rm && rm !== cmpBar) {
      var pl = rm.getAttribute('data-rm'); var idx = cmpSel.indexOf(pl);
      if (idx !== -1) { cmpSel.splice(idx, 1); saveCmp(); applyCmpUI(); if (cmpOpen) closeCompare(); }
    }
  });

  if (lb) {
    if (lbClose) lbClose.addEventListener('click', lbCloseFn);
    if (lbZoom) lbZoom.addEventListener('click', function () { lbSetZoom(!lbImg.classList.contains('zoomed')); });
    if (lbPrev) lbPrev.addEventListener('click', function () { lbShow(lbIdx - 1); });
    if (lbNext) lbNext.addEventListener('click', function () { lbShow(lbIdx + 1); });
    if (lbStrip) lbStrip.addEventListener('click', function (ev) {
      var el = ev.target;
      while (el && el !== lbStrip) {
        if (hasClass(el, 'lb-thumb')) { lbShow(parseInt(el.getAttribute('data-idx'), 10) || 0); return; }
        el = el.parentNode;
      }
    });
    if (lbImg) lbImg.addEventListener('click', function () { lbSetZoom(!lbImg.classList.contains('zoomed')); });
    if (lbStage) {
      var tsX = 0, tsY = 0, tsT = 0, pinch0 = 0;
      lbStage.addEventListener('touchstart', function (ev) {
        if (ev.touches.length === 2) { pinch0 = Math.hypot(ev.touches[0].clientX - ev.touches[1].clientX, ev.touches[0].clientY - ev.touches[1].clientY); return; }
        if (ev.touches.length !== 1) return;
        tsX = ev.touches[0].clientX; tsY = ev.touches[0].clientY; tsT = Date.now();
      }, { passive: true });
      lbStage.addEventListener('touchmove', function (ev) {
        if (ev.touches.length === 2 && pinch0) {
          var d = Math.hypot(ev.touches[0].clientX - ev.touches[1].clientX, ev.touches[0].clientY - ev.touches[1].clientY);
          if (d > pinch0 * 1.25) { lbSetZoom(true); pinch0 = 0; }
          else if (d < pinch0 * 0.8) { lbSetZoom(false); pinch0 = 0; }
        }
      }, { passive: true });
      lbStage.addEventListener('touchend', function (ev) {
        if (lbImg.classList.contains('zoomed')) return;
        if (ev.changedTouches.length !== 1) return;
        var dx = ev.changedTouches[0].clientX - tsX, dy = ev.changedTouches[0].clientY - tsY;
        if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) * 1.4 && Date.now() - tsT < 600) lbShow(lbIdx + (dx < 0 ? 1 : -1));
      }, { passive: true });
    }
  }

  // 무한 스크롤(더 보기 자동)
  if (window.IntersectionObserver && moreBox) {
    try {
      new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) if (entries[i].isIntersecting) loadMore();
      }, { rootMargin: '600px 0px' }).observe(moreBox);
    } catch (e) {}
  }

  // Esc · 라이트박스 키보드
  window.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' || ev.key === 'Esc') {
      if (lbOpen) { ev.preventDefault(); ev.stopPropagation(); lbCloseFn(); return; }
      if (inspOpen) { ev.preventDefault(); ev.stopPropagation(); closeInsp(); return; }
      if (cmpOpen) closeCompare();
      else if (routeOpen) closeRoute();
      else if (sheetOpen) closeSheet();
      return;
    }
    if (lbOpen) {
      if (ev.key === 'ArrowLeft') { ev.preventDefault(); lbShow(lbIdx - 1); }
      else if (ev.key === 'ArrowRight') { ev.preventDefault(); lbShow(lbIdx + 1); }
      else if (ev.key === '+' || ev.key === '=') { ev.preventDefault(); lbSetZoom(true); }
      else if (ev.key === '-') { ev.preventDefault(); lbSetZoom(false); }
    }
  }, true);

  /* ══ 시작 ══ */
  favs = loadArr(K_FAV);
  recent = loadArr(K_RECENT);
  applyView(readView(), false);
  syncTabbar();
  renderFavBadge();
  loadData();
})();
