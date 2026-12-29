/* 중고짱 실매물 전시장 — 초경량 v2 미리보기 (데이터 분리 + 24대씩 추가 렌더링 + 상세 시트 지연 로딩)
   - 루트(/)의 theme.css · web.css 디자인을 그대로 재사용한다.
   - 데이터: cars.json(요약 목록) + details/dNN.json(상세 시트 HTML shard, 차량 클릭/딥링크 시에만 fetch)
   - 기존 theme.js · web.js 기능(관 전환·필터·검색·정렬·비교·할부계산기·갤러리·라이트박스·성능기록부·딥링크·공유)을 그대로 구현.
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
  var IMP_FRONT_KEYS = ['benz', 'bmw', 'audi', 'tesla', 'vw', 'mini', 'volvo', 'landrover'];
  var IMP_MORE_KEYS = ['nissan', 'lexus', 'lincoln', 'maserati', 'bentley', 'infiniti', 'jaguar', 'jeep', 'cadillac', 'toyota', 'ford', 'porsche', 'polestar', 'peugeot', 'honda', 'byd', 'etc'];
  var CMP_KEY = 'jj_showroom_cmp_v1';
  var VIEW_KEY = 'jj_showroom_view';
  var PAGE = 24;
  var SHARE_URL = 'https://carjjang206.github.io/junggojjang-showroom/v2/';
  var ADDR = '인천광역시 서해구 염곡로52, 206호';
  var TEL = '050-6771-1991';

  /* ══ DOM ══ */
  var gate = doc.getElementById('gate');
  var inside = doc.getElementById('inside');
  var backBtn = doc.getElementById('backGate');
  var titleEl = doc.getElementById('ibarTitle');
  var countEl = doc.getElementById('ibarCount');
  var noteEl = doc.getElementById('ibarNote');
  var baysEl = doc.querySelector('.bays');
  var bodyChips = Array.prototype.slice.call(doc.querySelectorAll('.hchip[data-body-chip]'));
  var brandChips = Array.prototype.slice.call(doc.querySelectorAll('.hchip[data-brand-chip]'));
  var brandMoreBtn = null;
  var impMoreOpen = false;
  var swBox = doc.getElementById('zoneSwitch');
  var sws = swBox ? swBox.querySelectorAll('.zsw') : [];
  var qInput = doc.getElementById('q');
  var qClear = doc.getElementById('qClear');
  var pchips = Array.prototype.slice.call(doc.querySelectorAll('.pchip'));
  var fchips = Array.prototype.slice.call(doc.querySelectorAll('.fchip'));
  var sortSel = doc.getElementById('sortSel');
  var sortCount = doc.getElementById('sortCount');
  var emptyResult = doc.getElementById('emptyResult');
  var resetFilterBtn = doc.getElementById('resetFilter');
  var moreBox = doc.getElementById('v2More');
  var moreBtn = doc.getElementById('v2MoreBtn');
  var moreEnd = doc.getElementById('v2MoreEnd');
  var v2Stat = doc.getElementById('v2Stat');
  var portals = Array.prototype.slice.call(doc.querySelectorAll('.portal'));
  var ccards = Array.prototype.slice.call(doc.querySelectorAll('.ccard'));
  var veil = doc.getElementById('veil');
  var box = doc.getElementById('sheetbox');
  var routeVeil = doc.getElementById('routeVeil');
  var routeBox = doc.getElementById('routeBox');
  var cmpVeil = doc.getElementById('cmpVeil');
  var cmpBox = doc.getElementById('cmpBox');
  var copyAddrBtn = doc.getElementById('copyAddr');
  var cmpBar = doc.getElementById('cmpBar');
  var cmpChips = doc.getElementById('cmpChips');
  var cmpGo = doc.getElementById('cmpGo');
  var cmpBody = doc.getElementById('cmpBody');
  var cmpClearBtn = doc.getElementById('cmpClear');
  var cmpClose2Btn = doc.getElementById('cmpClose2');
  var toastEl = doc.getElementById('toast');
  var inspBox = doc.getElementById('inspBox');
  var inspVeil = doc.getElementById('inspVeil');
  var inspStage = doc.getElementById('inspStage');
  var inspLead = doc.getElementById('inspLead');
  var inspTitle = doc.getElementById('inspTitle');
  var inspZoomBtn = doc.getElementById('inspZoom');
  var lb = doc.getElementById('lightbox');
  var lbImg = doc.getElementById('lbImg');
  var lbStage = doc.getElementById('lbStage');
  var lbCount = doc.getElementById('lbCount');
  var lbStrip = doc.getElementById('lbStrip');
  var lbZoom = doc.getElementById('lbZoom');
  var lbClose = doc.getElementById('lbClose');
  var lbPrev = doc.getElementById('lbPrev');
  var lbNext = doc.getElementById('lbNext');
  var fabTop = doc.getElementById('fabTop');
  var viewBtns = doc.querySelectorAll('.vbtn');

  /* ══ 데이터 상태 ══ */
  var cars = [];            // 요약 레코드 정규화
  var meta = {};
  var byPlate = {};         // normPlate -> car
  var bySlug = {};          // slug -> car
  var bayCat = [];          // 'light' | 'sedan' | 'suvr' | 'truck'
  var bayBrandKr = [];
  var bayBrandImp = [];
  var dataReady = false;

  var state = { in: false, hall: 'kr', tab: 'all', brand: 'all', q: '', price: 'all', sort: 'default', quick: '' };
  var list = [];            // 현재 필터·정렬 결과
  var shown = 0;
  var curShowStrips = true;
  var curCatCount = { light: 0, sedan: 0, suvr: 0, truck: 0 };

  var currentPlate = null;
  var pendingPlate = null;
  var openerEl = null;
  var sheetOpen = false, routeOpen = false, cmpOpen = false;
  var calcUIs = [];
  var calcPrefs = { down: '0', months: 36, rate: 6.9 };
  var cmpSel = [];
  var toastTimer = null;
  var shardCache = {};
  var inspOpen = false;

  /* ══ 유틸 ══ */
  function hasClass(el, c) { return !!(el && el.classList && el.classList.contains(c)); }
  function closestByClass(node, cls, stop) {
    var el = node;
    while (el && el !== stop) { if (hasClass(el, cls)) return el; el = el.parentNode; }
    return null;
  }
  function attr(el, name) {
    var v = el && el.getAttribute ? el.getAttribute(name) : null;
    return v == null ? '' : v;
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      if (c === '&') return '&amp;';
      if (c === '<') return '&lt;';
      if (c === '>') return '&gt;';
      if (c === '"') return '&quot;';
      return '&#39;';
    });
  }
  function addComma(s) {
    var parts = String(s).split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return parts.join('.');
  }
  function fmtMan(x) { var v = Math.round(x * 10) / 10; return addComma(v % 1 === 0 ? String(v) : v.toFixed(1)); }
  function fmtRate(x) { var v = Math.round(x * 10) / 10; return (v % 1 === 0) ? String(v) : v.toFixed(1); }
  function fmtKm(v) { var n = parseInt(v, 10); if (isNaN(n)) return String(v || ''); return addComma(String(n)) + 'km'; }
  function normalizeQ(s) { return String(s || '').toLowerCase().replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, ''); }
  function normPlate(s) { return String(s || '').replace(/\s+/g, '').toUpperCase(); }
  function pad2(n) { return n < 10 ? '0' + n : String(n); }
  function blurActive() {
    try { var a = doc.activeElement; if (a && a !== doc.body && a.blur) a.blur(); } catch (e) {}
  }
  function scrollTop() {
    if (window.requestAnimationFrame) window.requestAnimationFrame(function () { window.scrollTo(0, 0); });
    else window.scrollTo(0, 0);
  }
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toastEl.classList.remove('show'); }, 2600);
  }

  /* ══ 분류 (theme.js 와 동일 규칙) ══ */
  function impBrandOf(nm) {
    var s = String(nm || '').replace(/^\s+/, '');
    var up = s.toUpperCase();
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
  function brandKeyAt(i, hall) { return hall === 'kr' ? bayBrandKr[i] : bayBrandImp[i]; }

  /* ══ 수입차 제조사 칩 재구성 (theme.js 와 동일) ══ */
  (function buildImpBrandChips() {
    var boxEl = doc.getElementById('brandChips');
    if (!boxEl) return;
    if (boxEl.parentNode && boxEl.parentNode.classList) boxEl.parentNode.classList.add('frow-brand');
    var olds = boxEl.querySelectorAll('.hchip[data-brand-hall="imp"]');
    for (var oi = olds.length - 1; oi >= 0; oi--) if (olds[oi].parentNode) olds[oi].parentNode.removeChild(olds[oi]);
    function mkChip(key, label, isMore) {
      var btn = doc.createElement('button');
      btn.className = 'hchip';
      btn.type = 'button';
      btn.setAttribute('data-brand-hall', 'imp');
      btn.setAttribute('data-brand-chip', key);
      btn.setAttribute('aria-pressed', 'false');
      if (isMore) btn.setAttribute('data-brand-more', '1');
      btn.appendChild(doc.createTextNode(label + ' '));
      var n = doc.createElement('span');
      n.className = 'n';
      n.textContent = '0';
      btn.appendChild(n);
      return btn;
    }
    boxEl.appendChild(mkChip('all', BRAND_LABELS.imp.all, false));
    for (var fi = 0; fi < IMP_FRONT_KEYS.length; fi++) boxEl.appendChild(mkChip(IMP_FRONT_KEYS[fi], BRAND_LABELS.imp[IMP_FRONT_KEYS[fi]], false));
    brandMoreBtn = doc.createElement('button');
    brandMoreBtn.className = 'hchip hmore';
    brandMoreBtn.id = 'brandMore';
    brandMoreBtn.type = 'button';
    brandMoreBtn.setAttribute('aria-expanded', 'false');
    brandMoreBtn.setAttribute('data-open', '0');
    brandMoreBtn.innerHTML = '더보기 <span class="caret" aria-hidden="true">▾</span>';
    brandMoreBtn.hidden = true;
    boxEl.appendChild(brandMoreBtn);
    for (var mi2 = 0; mi2 < IMP_MORE_KEYS.length; mi2++) boxEl.appendChild(mkChip(IMP_MORE_KEYS[mi2], BRAND_LABELS.imp[IMP_MORE_KEYS[mi2]], true));
    brandChips = Array.prototype.slice.call(doc.querySelectorAll('.hchip[data-brand-chip]'));
  })();

  function layoutBrandChips() {
    var boxEl2 = brandChips.length ? brandChips[0].parentNode : null;
    if (!boxEl2 || !brandMoreBtn) return;
    var krSeq = [], impByKey = {}, impAll = null;
    for (var li = 0; li < brandChips.length; li++) {
      var lc = brandChips[li];
      if (lc.getAttribute('data-brand-hall') === 'kr') { krSeq.push(lc); continue; }
      var lk = lc.getAttribute('data-brand-chip');
      if (lk === 'all' && !impAll) { impAll = lc; continue; }
      impByKey[lk] = lc;
    }
    var lseq = krSeq.slice();
    if (impAll) lseq.push(impAll);
    for (var lf = 0; lf < IMP_FRONT_KEYS.length; lf++) { var lfc = impByKey[IMP_FRONT_KEYS[lf]]; if (lfc) lseq.push(lfc); }
    var lsel = null;
    if (!impMoreOpen && state.hall === 'imp' && state.brand && IMP_MORE_KEYS.indexOf(state.brand) !== -1) lsel = impByKey[state.brand] || null;
    if (impMoreOpen) {
      for (var lm = 0; lm < IMP_MORE_KEYS.length; lm++) { var lmc = impByKey[IMP_MORE_KEYS[lm]]; if (lmc) lseq.push(lmc); }
      lseq.push(brandMoreBtn);
    } else {
      if (lsel) lseq.push(lsel);
      lseq.push(brandMoreBtn);
      for (var lm2 = 0; lm2 < IMP_MORE_KEYS.length; lm2++) { var lmc2 = impByKey[IMP_MORE_KEYS[lm2]]; if (lmc2 && lmc2 !== lsel) lseq.push(lmc2); }
    }
    var same = (boxEl2.children.length === lseq.length);
    if (same) { for (var si = 0; si < lseq.length; si++) { if (boxEl2.children[si] !== lseq[si]) { same = false; break; } } }
    if (!same) { for (var sj = 0; sj < lseq.length; sj++) boxEl2.appendChild(lseq[sj]); }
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
      var arr = d.cars;
      var kc = 0, ic = 0;
      for (var i = 0; i < arr.length; i++) {
        var a = arr[i];
        var c = {
          p: a[0], s: a[1], h: a[2], b: a[3], n: a[4], y: a[5], ym: a[6], km: a[7], pr: a[8], c: a[9],
          f: a[10], g: a[11], t: a[12], st: a[13], q: a[14], x: a[15], sg: a[16], sp: a[17], ph: a[18], rl: a[19], bd: a[20]
        };
        c.idx = i;
        c.no = c.h === 'kr' ? 'K-' + pad2(++kc) : 'I-' + pad2(++ic);
        c.img = c.sg ? ('../img/showroom_' + pad2(c.sg) + '.jpg') : ((meta.r2 || '') + '/photos/' + c.s + '/R1.jpg');
        c.posStyle = !c.sg ? 'background-size:cover;background-position:center' : ('background-position:' + ((meta.pos && meta.pos[c.sp]) || '0% 0%'));
        cars.push(c);
        byPlate[normPlate(c.p)] = c;
        bySlug[c.s] = c;
        bayCat[i] = catOf(c);
        bayBrandKr[i] = krBrandOf(c.n);
        bayBrandImp[i] = impBrandOf(c.n);
      }
      dataReady = true;
      initCmp();
      render();
      applyCmpUI();
      openFromUrl();
    };
    xhr.onerror = failLoad;
    xhr.send();
  }
  function failLoad() {
    if (!baysEl) return;
    baysEl.innerHTML = '<div class="v2-load-err">차량 목록을 불러오지 못했어요. 잠시 후 새로고침해 주세요.</div>';
    if (v2Stat) v2Stat.textContent = '불러오기 실패';
  }

  /* ══ 필터 매칭 ══ */
  function priceMatch(c, key) {
    if (c.c) return false;
    var p = c.pr;
    if (isNaN(p)) return false;
    if (key === 'p1') return p <= 1000;
    if (key === 'p2') return p > 1000 && p <= 2000;
    if (key === 'p3') return p > 2000 && p <= 3000;
    if (key === 'p4') return p > 3000 && p <= 5000;
    if (key === 'p5') return p > 5000;
    return true;
  }
  function quickMatch(c, key) { var toks = ' ' + c.q + ' '; return toks.indexOf(' ' + key + ' ') !== -1; }
  function quickLabel(key) { var map = { hybrid: '하이브리드', ev: '전기차', gas: '가솔린', diesel: '디젤', awd: '4륜', nofault: '무사고' }; return map[key] || key; }
  function priceLabel(key) {
    if (key === 'p1') return '~1,000만';
    if (key === 'p2') return '1,000~2,000만';
    if (key === 'p3') return '2,000~3,000만';
    if (key === 'p4') return '3,000~5,000만';
    if (key === 'p5') return '5,000만~';
    return '전체';
  }
  function baseMatch(c, cat, br) {
    if (c.h !== state.hall) return false;
    if (cat !== 'all' && bayCat[c.idx] !== cat) return false;
    if (br !== 'all' && brandKeyAt(c.idx, state.hall) !== br) return false;
    if (state.q !== '' && c.x.indexOf(state.q) === -1) return false;
    if (state.price !== 'all' && !priceMatch(c, state.price)) return false;
    if (state.quick !== '' && !quickMatch(c, state.quick)) return false;
    return true;
  }
  function sortList(arr, sort) {
    arr.sort(function (a, b) {
      if (sort === 'price_asc' || sort === 'price_desc') {
        var pa = { contract: !!a.c, v: a.pr || 0 }, pb = { contract: !!b.c, v: b.pr || 0 };
        if (pa.contract !== pb.contract) return pa.contract ? 1 : -1;
        if (sort === 'price_asc') return pa.v - pb.v || a.idx - b.idx;
        return pb.v - pa.v || a.idx - b.idx;
      }
      if (sort === 'year_desc') {
        var ya = a.ym, yb = b.ym;
        if (ya > yb) return -1;
        if (ya < yb) return 1;
        return a.idx - b.idx;
      }
      if (sort === 'km_asc') { return (a.km - b.km) || a.idx - b.idx; }
      return a.idx - b.idx;
    });
    return arr;
  }

  /* ══ 카드 HTML (build_bay 와 동일 마크업) ══ */
  function bayHTML(c) {
    var nm = esc(c.n), pl = esc(c.p);
    var price = c.c ? '<span class="bay-price contract">계약중</span>' : '<span class="bay-price">' + addComma(c.pr) + '만원</span>';
    return '<div class="bay' + (c.c ? ' is-contract' : '') + '" role="button" tabindex="0" data-plate="' + pl + '" data-slug="' + esc(c.s) + '" data-hall="' + c.h + '" data-body="' + c.b + '" data-name="' + nm + '" data-year="' + esc(c.y) + '" data-yymm="' + esc(c.ym) + '" data-km="' + c.km + '" data-price="' + c.pr + '" data-contract="' + (c.c ? 1 : 0) + '" data-fuel="' + esc(c.f) + '" data-gear="' + esc(c.g) + '" data-seat="' + esc(c.st) + '" data-type="' + esc(c.t) + '" data-quick="' + esc(c.q) + '" aria-label="' + pl + ' ' + nm + ' 상세 열기">'
      + '<span class="bay-shot">'
      + '<div class="bay-crop" role="img" aria-label="' + nm + ' 실사 사진" style="background-image:url(\'' + esc(c.img) + '\');' + c.posStyle + '"></div>'
      + '<span class="bay-no">' + c.no + '</span>'
      + (c.c ? '<span class="bay-contract">계약중</span>' : '')
      + '<span class="bay-type">' + esc(c.t) + '</span>'
      + '</span>'
      + '<span class="bay-plate">' + pl + '</span>'
      + '<span class="bay-name">' + nm + '</span>'
      + '<span class="bay-row">' + price
      + '<button class="cmp-btn" type="button" data-cmp="' + pl + '" aria-pressed="false" aria-label="' + pl + ' ' + nm + ' 비교에 담기"><span class="cmp-ico" aria-hidden="true">⇄</span><span class="cmp-tx">비교</span></button>'
      + '</span>'
      + '<span class="bay-sub">' + esc(c.y) + ' · ' + fmtKm(c.km) + '</span>'
      + '</div>';
  }

  /* ══ 목록 렌더 (24대씩) ══ */
  function renderList() {
    if (!baysEl) return;
    var total = list.length;
    var html = '';
    var lastGroup = '';
    for (var i = 0; i < shown && i < total; i++) {
      var c = list[i];
      if (curShowStrips) {
        var g = c.h + '|' + c.b;
        if (g !== lastGroup) {
          lastGroup = g;
          var sc = c.b === 'sedan' ? 'sedan' : (c.b === 'suv' ? 'suvr' : 'truck');
          html += '<div class="group-strip" data-strip data-hall="' + c.h + '" data-strip-cat="' + sc + '">' + BODY_LABELS[sc] + ' · ' + curCatCount[sc] + '대</div>';
        }
      }
      html += bayHTML(c);
    }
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
    if (!state.in || shown >= list.length) return;
    shown = Math.min(shown + PAGE, list.length);
    renderList();
  }

  function render() {
    var inHall = state.in;
    gate.hidden = inHall;
    inside.hidden = !inHall;
    body.setAttribute('data-screen', inHall ? 'inside' : 'gate');
    if (!inHall) {
      body.setAttribute('data-hall', 'kr');
      body.setAttribute('data-tab', 'all');
      return;
    }
    var hall = state.hall, tab = state.tab, brand = state.brand, q = state.q, price = state.price, sort = state.sort, quick = state.quick;

    var catCount = { light: 0, sedan: 0, suvr: 0, truck: 0 };
    for (var i = 0; i < cars.length; i++) {
      if (cars[i].h === hall && catCount[bayCat[i]] != null) catCount[bayCat[i]]++;
    }
    list = [];
    for (var j = 0; j < cars.length; j++) {
      if (baseMatch(cars[j], tab, brand)) list.push(cars[j]);
    }
    if (sort !== 'default') sortList(list, sort);
    var visible = list.length;
    shown = Math.min(PAGE, visible);
    curCatCount = catCount;
    curShowStrips = (tab === 'all' && brand === 'all' && q === '' && price === 'all' && quick === '' && sort === 'default');

    body.setAttribute('data-hall', hall);
    body.setAttribute('data-tab', tab);
    if (titleEl) titleEl.textContent = (hall === 'kr') ? '국산차 관' : '수입차 관';

    /* 1줄 차종 칩 */
    for (var bc = 0; bc < bodyChips.length; bc++) {
      var bcat = bodyChips[bc].getAttribute('data-body-chip');
      var bcnt = 0;
      for (var i2 = 0; i2 < cars.length; i2++) if (baseMatch(cars[i2], bcat, brand)) bcnt++;
      var bn = bodyChips[bc].querySelector('.n');
      if (bn) bn.textContent = String(bcnt);
      var bon = (bcat === tab);
      bodyChips[bc].classList.toggle('on', bon);
      bodyChips[bc].setAttribute('aria-pressed', bon ? 'true' : 'false');
      var bOK = bon || bcnt > 0;
      bodyChips[bc].classList.toggle('zero', !bOK);
      bodyChips[bc].disabled = !bOK;
    }

    /* 2줄 제조사 칩 */
    var hallBrandTotals = {};
    for (var ht = 0; ht < cars.length; ht++) {
      if (cars[ht].h !== hall) continue;
      var hk = brandKeyAt(ht, hall);
      hallBrandTotals[hk] = (hallBrandTotals[hk] || 0) + 1;
    }
    var moreAvailable = 0;
    for (var bri = 0; bri < brandChips.length; bri++) {
      var chip = brandChips[bri];
      var chHall = chip.getAttribute('data-brand-hall');
      if (chHall !== hall) { chip.hidden = true; continue; }
      var bkey = chip.getAttribute('data-brand-chip');
      var isMore = chip.getAttribute('data-brand-more') === '1';
      var bcc = 0;
      for (var i3 = 0; i3 < cars.length; i3++) if (baseMatch(cars[i3], tab, bkey)) bcc++;
      var cn = chip.querySelector('.n');
      if (cn) cn.textContent = String(bcc);
      var con = (bkey === brand);
      chip.classList.toggle('on', con);
      chip.setAttribute('aria-pressed', con ? 'true' : 'false');
      var cOK = con || bcc > 0;
      chip.classList.toggle('zero', !cOK);
      chip.disabled = !cOK;
      var tot = (bkey === 'all') ? 0 : (hallBrandTotals[bkey] || 0);
      var hideZero = (hall === 'imp' && bkey !== 'all' && tot === 0);
      if (isMore && !hideZero) moreAvailable++;
      if (hideZero) { chip.hidden = true; continue; }
      chip.hidden = isMore ? !(impMoreOpen || con) : false;
    }
    if (brandMoreBtn) {
      brandMoreBtn.hidden = !(hall === 'imp' && moreAvailable > 0);
      var mOpen = (hall === 'imp' && impMoreOpen);
      brandMoreBtn.setAttribute('aria-expanded', mOpen ? 'true' : 'false');
      if (brandMoreBtn.getAttribute('data-open') !== (mOpen ? '1' : '0')) {
        brandMoreBtn.setAttribute('data-open', mOpen ? '1' : '0');
        brandMoreBtn.innerHTML = (mOpen ? '접기' : '더보기') + ' <span class="caret" aria-hidden="true">' + (mOpen ? '▴' : '▾') + '</span>';
      }
      var selMore = (hall === 'imp' && brand !== 'all' && IMP_MORE_KEYS.indexOf(brand) !== -1);
      brandMoreBtn.classList.toggle('has-sel', selMore);
    }
    layoutBrandChips();
    countEl.textContent = visible + '대';
    if (sortCount) sortCount.textContent = visible + '대';

    var filtered = (tab !== 'all' || brand !== 'all' || q !== '' || price !== 'all' || quick !== '');
    if (filtered) {
      var parts = [];
      if (tab !== 'all') parts.push('차종 ' + (BODY_LABELS[tab] || tab));
      if (brand !== 'all') parts.push('제조사 ' + ((BRAND_LABELS[hall] && BRAND_LABELS[hall][brand]) || brand));
      if (q !== '') parts.push('“' + (qInput ? qInput.value.replace(/^\s+|\s+$/g, '') : q) + '” 검색');
      if (price !== 'all') parts.push('가격 ' + priceLabel(price));
      if (quick !== '') parts.push(quickLabel(quick));
      if (noteEl) { noteEl.textContent = parts.join(' · '); noteEl.hidden = false; }
    } else if (noteEl) {
      noteEl.textContent = '';
      noteEl.hidden = true;
    }
    for (var p = 0; p < pchips.length; p++) {
      var pon = pchips[p].getAttribute('data-price') === price;
      pchips[p].classList.toggle('on', pon);
      pchips[p].setAttribute('aria-pressed', pon ? 'true' : 'false');
    }
    for (var f = 0; f < fchips.length; f++) {
      var fon = fchips[f].getAttribute('data-quick') === quick;
      fchips[f].classList.toggle('on', fon);
      fchips[f].setAttribute('aria-pressed', fon ? 'true' : 'false');
    }
    if (qClear) qClear.hidden = (q === '');
    if (sortSel && sortSel.value !== sort) sortSel.value = sort;
    if (emptyResult) emptyResult.hidden = !(visible === 0);

    renderList();
  }

  function enterHall(h) {
    impMoreOpen = false;
    state = { in: true, hall: h, tab: 'all', brand: 'all', q: '', price: 'all', sort: 'default', quick: '' };
    if (qInput) qInput.value = '';
    if (sortSel) sortSel.value = 'default';
    render();
    window.scrollTo(0, 0);
    blurActive();
  }
  function setTab(t) {
    if (!state.in || state.tab === t) return;
    state.tab = t;
    render();
    window.scrollTo(0, 0);
  }
  function setBrand(b) {
    if (!state.in || state.brand === b) return;
    state.brand = b;
    render();
    window.scrollTo(0, 0);
  }
  function backToGate() {
    if (!state.in) return;
    state.in = false;
    render();
    window.scrollTo(0, 0);
    blurActive();
  }
  function syncZsw() {
    var hall = body.getAttribute('data-hall') || 'kr';
    var insideNow = body.getAttribute('data-screen') === 'inside';
    for (var i = 0; i < sws.length; i++) {
      var on = insideNow && sws[i].getAttribute('data-enter') === hall;
      sws[i].classList.toggle('on', on);
      sws[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }
  function switchHall(hall) {
    if (hall !== 'kr' && hall !== 'imp') return;
    enterHall(hall);
    try {
      var u = new URL(window.location.href);
      if (u.searchParams.has('car')) {
        u.searchParams.delete('car');
        var q = u.searchParams.toString();
        window.history.replaceState(window.history.state, '', u.pathname + (q ? '?' + q : '') + u.hash);
      }
    } catch (e) {}
    syncZsw();
  }
  function lockIfNeeded() {
    if (sheetOpen || routeOpen || cmpOpen || inspOpen || lbOpen) body.classList.add('locked');
    else body.classList.remove('locked');
  }

  /* ══ 상세 시트 (지연 로딩) ══ */
  function loadShard(suf) {
    if (!shardCache[suf]) {
      shardCache[suf] = fetch('details/d' + suf + '.json', { cache: 'force-cache' }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      });
    }
    return shardCache[suf];
  }
  function findSheetEl(plate) {
    if (!box) return null;
    var els = box.querySelectorAll('article.sheet[data-sheet]');
    for (var i = 0; i < els.length; i++) if (els[i].getAttribute('data-sheet') === plate) return els[i];
    return null;
  }
  function clearSheets() {
    if (!box) return;
    box.innerHTML = '';
    calcUIs = [];
  }
  function syncGallery(sheet) {
    var track = sheet.querySelector('.gal-track');
    if (!track) return;
    var slides = track.querySelectorAll('.gal-slide');
    var n = slides.length;
    if (!n) return;
    var w = track.clientWidth || 1;
    var idx = Math.round(track.scrollLeft / w);
    if (idx < 0) idx = 0;
    if (idx > n - 1) idx = n - 1;
    var cnt = sheet.querySelector('.gal-count');
    if (cnt) cnt.textContent = (idx + 1) + ' / ' + n;
    var dots = sheet.querySelectorAll('.gal-dot');
    for (var i = 0; i < dots.length; i++) dots[i].classList.toggle('on', i === idx);
  }
  function stepGallery(btn) {
    var gal = btn.parentNode;
    var sheet = gal.parentNode;
    var track = gal.querySelector('.gal-track');
    if (!track) return;
    var dir = btn.classList.contains('next') ? 1 : -1;
    var target = track.scrollLeft + dir * track.clientWidth;
    if ('scrollBehavior' in doc.documentElement.style) track.scrollTo({ left: target, behavior: 'smooth' });
    else track.scrollLeft = target;
    window.setTimeout(function () { syncGallery(sheet); }, 360);
  }
  function galleryItemsOf(sheet) {
    var imgs = sheet.querySelectorAll('.gal-img');
    var out = [];
    for (var i = 0; i < imgs.length; i++) out.push({ src: imgs[i].getAttribute('src'), alt: imgs[i].getAttribute('alt') || '' });
    return out;
  }
  function galleryIndex(sheet) {
    var track = sheet.querySelector('.gal-track');
    if (!track) return 0;
    var w = track.clientWidth || 1;
    var i = Math.round(track.scrollLeft / w);
    return i < 0 ? 0 : i;
  }
  function initSheet(sheet) {
    var track = sheet.querySelector('.gal-track');
    var thumbsBox = sheet.querySelector('.gal-thumbs');
    if (track) {
      var n = track.querySelectorAll('.gal-slide').length;
      var dotsBox = sheet.querySelector('.gal-dots');
      if (n < 2) {
        sheet.classList.add('single');
      } else if (dotsBox) {
        for (var i = 0; i < n; i++) {
          var d = doc.createElement('span');
          d.className = 'gal-dot';
          dotsBox.appendChild(d);
        }
        var raf = false;
        track.addEventListener('scroll', function () {
          if (raf) return;
          raf = true;
          window.requestAnimationFrame(function () { raf = false; syncGallery(sheet); });
        }, { passive: true });
      }
      if (thumbsBox) {
        var thumbs = thumbsBox.querySelectorAll('.gal-thumb');
        if (thumbs.length) {
          var raf2 = false;
          var syncThumbs = function () {
            var idx = Math.round(track.scrollLeft / (track.clientWidth || 1));
            if (idx < 0) idx = 0;
            if (idx > thumbs.length - 1) idx = thumbs.length - 1;
            for (var ti = 0; ti < thumbs.length; ti++) thumbs[ti].classList.toggle('is-on', ti === idx);
            var on = thumbs[idx];
            if (on && thumbsBox.scrollWidth > thumbsBox.clientWidth) {
              var target = on.offsetLeft - (thumbsBox.clientWidth - on.offsetWidth) / 2;
              if (target < 0) target = 0;
              if (Math.abs(thumbsBox.scrollLeft - target) > 20) thumbsBox.scrollLeft = target;
            }
          };
          track.addEventListener('scroll', function () {
            if (raf2) return;
            raf2 = true;
            window.requestAnimationFrame(function () { raf2 = false; syncThumbs(); });
          }, { passive: true });
          thumbsBox.addEventListener('click', function (ev) {
            var el = ev.target;
            while (el && el !== thumbsBox) {
              if (el.classList && el.classList.contains('gal-thumb')) {
                var idx = parseInt(el.getAttribute('data-idx'), 10) || 0;
                var left = idx * track.clientWidth;
                if ('scrollBehavior' in doc.documentElement.style) track.scrollTo({ left: left, behavior: 'smooth' });
                else track.scrollLeft = left;
                return;
              }
              el = el.parentNode;
            }
          });
          syncThumbs();
        }
      }
      track.addEventListener('click', function (ev) {
        var el = ev.target;
        if (el && el.classList && el.classList.contains('gal-img')) lbOpenAt(galleryItemsOf(sheet), galleryIndex(sheet));
      });
      var expandBtn = sheet.querySelector('.gal-expand');
      if (expandBtn) {
        expandBtn.addEventListener('click', function (ev) {
          ev.stopPropagation();
          lbOpenAt(galleryItemsOf(sheet), galleryIndex(sheet));
        });
      }
      syncGallery(sheet);
    }
  }
  function showSheet(el, car, plate, opener) {
    if (routeOpen) closeRoute();
    if (cmpOpen) closeCompare();
    ensureCalc(el, car);
    currentPlate = plate;
    openerEl = opener || null;
    var allSheets = box.querySelectorAll('article.sheet');
    for (var k = 0; k < allSheets.length; k++) allSheets[k].classList.remove('active');
    el.classList.add('active');
    el.scrollTop = 0;
    var track = el.querySelector('.gal-track');
    if (track) track.scrollLeft = 0;
    syncGallery(el);
    veil.hidden = false;
    box.hidden = false;
    box.offsetWidth;
    veil.classList.add('show');
    box.classList.add('show');
    sheetOpen = true;
    pendingPlate = null;
    lockIfNeeded();
    applyCmpUI();
    var closeBtn = el.querySelector('.sh-close');
    if (closeBtn && closeBtn.focus) { try { closeBtn.focus({ preventScroll: true }); } catch (e) {} }
    syncUrl(plate);
  }
  function openSheet(plate, opener) {
    var car = byPlate[normPlate(plate)];
    if (!car) return;
    var ready = findSheetEl(car.p);
    if (ready) { showSheet(ready, car, car.p, opener); return; }
    pendingPlate = car.p;
    openerEl = opener || null;
    loadShard(car.s.slice(-2)).then(function (j) {
      if (pendingPlate !== car.p) return;
      var html = j && j.s ? j.s[car.s] : '';
      if (!html) { toast('상세 정보를 불러오지 못했어요 — 잠시 후 다시 시도해 주세요'); return; }
      clearSheets();
      box.insertAdjacentHTML('beforeend', html);
      var el = box.querySelector('article.sheet');
      if (!el) { toast('상세 정보를 불러오지 못했어요'); return; }
      initSheet(el);
      if (pendingPlate !== car.p) return;
      showSheet(el, car, car.p, opener);
    }).catch(function () {
      if (pendingPlate === car.p) { pendingPlate = null; }
      toast('상세 정보를 불러오지 못했어요 — 잠시 후 다시 시도해 주세요');
    });
  }
  function closeSheet() {
    if (!currentPlate && !box.classList.contains('show')) return;
    veil.classList.remove('show');
    box.classList.remove('show');
    sheetOpen = false;
    currentPlate = null;
    pendingPlate = null;
    lockIfNeeded();
    window.setTimeout(function () {
      if (currentPlate) return;
      clearSheets();
      veil.hidden = true;
      box.hidden = true;
    }, 340);
    if (openerEl && openerEl.focus) { try { openerEl.focus({ preventScroll: true }); } catch (e) {} }
    openerEl = null;
  }

  /* ══ 오시는 길 시트 ══ */
  function openRoute() {
    if (sheetOpen) closeSheet();
    if (cmpOpen) closeCompare();
    routeOpen = true;
    routeVeil.hidden = false;
    routeBox.hidden = false;
    routeBox.offsetWidth;
    routeVeil.classList.add('show');
    routeBox.classList.add('show');
    lockIfNeeded();
    var btn = routeBox.querySelector('.sh-close');
    if (btn && btn.focus) { try { btn.focus({ preventScroll: true }); } catch (e) {} }
  }
  function closeRoute() {
    if (!routeOpen) return;
    routeVeil.classList.remove('show');
    routeBox.classList.remove('show');
    routeOpen = false;
    lockIfNeeded();
    window.setTimeout(function () {
      if (routeOpen) return;
      routeVeil.hidden = true;
      routeBox.hidden = true;
    }, 340);
  }

  /* ══ 2대 비교 ══ */
  function initCmp() {
    try {
      var rawCmp = window.sessionStorage.getItem(CMP_KEY);
      if (rawCmp) cmpSel = JSON.parse(rawCmp);
    } catch (e) { cmpSel = []; }
    if (!cmpSel || typeof cmpSel.length !== 'number') cmpSel = [];
    var out = [];
    for (var i = 0; i < cmpSel.length && out.length < 2; i++) {
      var p = String(cmpSel[i]);
      if (byPlate[normPlate(p)] && out.indexOf(p) === -1) out.push(p);
    }
    cmpSel = out;
  }
  function saveCmp() { try { window.sessionStorage.setItem(CMP_KEY, JSON.stringify(cmpSel)); } catch (e) {} }
  function applyCmpUI() {
    var btns = doc.querySelectorAll('.cmp-btn, .cmp-toggle');
    for (var i = 0; i < btns.length; i++) {
      var pl = btns[i].getAttribute('data-cmp');
      var on = cmpSel.indexOf(pl) !== -1;
      btns[i].classList.toggle('on', on);
      btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
      var tx = btns[i].querySelector('.cmp-tx');
      if (tx) tx.textContent = on ? '담김' : '비교';
      btns[i].setAttribute('aria-label', (on ? '비교에서 빼기 ' : '비교에 담기 ') + pl);
    }
    renderCmpBar();
  }
  function renderCmpBar() {
    if (!cmpBar) return;
    if (!cmpSel.length) {
      cmpBar.hidden = true;
      body.classList.remove('has-cmp');
      return;
    }
    cmpBar.hidden = false;
    body.classList.add('has-cmp');
    var html = '';
    for (var i = 0; i < cmpSel.length; i++) {
      html += '<span class="cmp-chip"><b>' + (i + 1) + '</b><span class="cmp-chip-p">' + esc(cmpSel[i]) + '</span>' +
        '<button class="cmp-rm" type="button" data-rm="' + esc(cmpSel[i]) + '" aria-label="' + esc(cmpSel[i]) + ' 비교에서 빼기">✕</button></span>';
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
      cmpSel.splice(idx, 1);
      saveCmp();
      applyCmpUI();
      if (cmpOpen) closeCompare();
      toast('비교에서 뺐어요');
      return;
    }
    if (cmpSel.length >= 2) { toast('비교는 2대까지 담을 수 있어요 — 먼저 담은 차를 빼 주세요'); return; }
    cmpSel.push(plate);
    saveCmp();
    applyCmpUI();
    if (cmpSel.length === 2) {
      if (fromSheet) openCompare();
      else toast('2대를 담았어요 — 아래 “나란히 비교”를 누르세요');
    } else {
      toast('비교에 담았어요 (1/2) — 1대 더 선택하세요');
    }
  }
  function priceText(c) { return c.c ? '계약중' : addComma(c.pr) + '만원'; }
  function zoneLabelOf(c) { return (c.h === 'kr' ? '국산차 관' : '수입차 관') + ' · ' + c.t; }
  function makeCompareHead(c) {
    var th = doc.createElement('th');
    th.setAttribute('scope', 'col');
    var wrap = doc.createElement('div');
    wrap.className = 'cmp-head';
    var thumb = doc.createElement('div');
    thumb.className = 'cmp-thumb';
    var crop = doc.createElement('span');
    crop.style.backgroundImage = "url('" + c.img + "')";
    if (c.sg) crop.style.backgroundPosition = (meta.pos && meta.pos[c.sp]) || '0% 0%';
    else crop.style.backgroundSize = 'cover';
    thumb.appendChild(crop);
    var plate = doc.createElement('span');
    plate.className = 'cmp-plate';
    plate.textContent = c.p;
    var nm = doc.createElement('span');
    nm.className = 'cmp-name';
    nm.textContent = c.n;
    wrap.appendChild(thumb);
    wrap.appendChild(plate);
    wrap.appendChild(nm);
    th.appendChild(wrap);
    return th;
  }
  function buildCompare(a, b) {
    while (cmpBody.firstChild) cmpBody.removeChild(cmpBody.firstChild);
    var rows = [
      ['연식', a.y, b.y],
      ['주행거리', fmtKm(a.km), fmtKm(b.km)],
      ['가격', priceText(a), priceText(b)],
      ['연료', a.f, b.f],
      ['변속', a.g, b.g],
      ['시트색', a.st, b.st],
      ['구역', zoneLabelOf(a), zoneLabelOf(b)]
    ];
    var table = doc.createElement('table');
    table.className = 'cmp-table';
    var thead = doc.createElement('thead');
    var htr = doc.createElement('tr');
    var corner = doc.createElement('th');
    corner.className = 'cmp-corner';
    corner.setAttribute('scope', 'col');
    corner.textContent = '항목';
    htr.appendChild(corner);
    htr.appendChild(makeCompareHead(a));
    htr.appendChild(makeCompareHead(b));
    thead.appendChild(htr);
    table.appendChild(thead);
    var tbody = doc.createElement('tbody');
    for (var i = 0; i < rows.length; i++) {
      var tr = doc.createElement('tr');
      var th = doc.createElement('th');
      th.setAttribute('scope', 'row');
      th.textContent = rows[i][0];
      tr.appendChild(th);
      var diff = rows[i][1] !== rows[i][2];
      var td1 = doc.createElement('td');
      td1.textContent = rows[i][1];
      var td2 = doc.createElement('td');
      td2.textContent = rows[i][2];
      if (diff) { td1.className = 'diff'; td2.className = 'diff'; }
      tr.appendChild(td1);
      tr.appendChild(td2);
      tbody.appendChild(tr);
    }
    table.appendChild(tbody);
    cmpBody.appendChild(table);
    var hint = doc.createElement('p');
    hint.className = 'cmp-hint';
    hint.textContent = '※ 사고·보험·원부 내역은 전화 문의 시 성능기록부 원본으로 투명하게 안내해 드립니다.';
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
    cmpVeil.hidden = false;
    cmpBox.hidden = false;
    cmpBox.offsetWidth;
    cmpVeil.classList.add('show');
    cmpBox.classList.add('show');
    lockIfNeeded();
    var btn = cmpBox.querySelector('.sh-close');
    if (btn && btn.focus) { try { btn.focus({ preventScroll: true }); } catch (e) {} }
  }
  function closeCompare() {
    if (!cmpOpen) return;
    cmpVeil.classList.remove('show');
    cmpBox.classList.remove('show');
    cmpOpen = false;
    lockIfNeeded();
    window.setTimeout(function () {
      if (cmpOpen) return;
      cmpVeil.hidden = true;
      cmpBox.hidden = true;
    }, 340);
  }
  function clearCompare() {
    cmpSel = [];
    saveCmp();
    applyCmpUI();
    if (cmpOpen) closeCompare();
    toast('비교 선택을 비웠어요');
  }

  /* ══ 간이 할부 계산기 (상세 시트 · 계약중 제외) ══ */
  function refreshAllCalcs(skipRateIn) { for (var i = 0; i < calcUIs.length; i++) calcUIs[i](skipRateIn); }
  function buildCalc(slot, priceMan) {
    var plate = attr(slot, 'data-calc');
    var idCustom = 'calcCustom-' + plate;
    var idRate = 'calcRate-' + plate;
    var details = doc.createElement('details');
    details.className = 'calc';
    var summary = doc.createElement('summary');
    summary.className = 'calc-sum';
    summary.innerHTML = '<span class="calc-h"><span class="calc-ico" aria-hidden="true">💳</span>할부 계산기</span><span class="calc-est" aria-live="polite"></span>';
    details.appendChild(summary);
    var cbody = doc.createElement('div');
    cbody.className = 'calc-body';
    cbody.innerHTML =
      '<div class="calc-row">' +
        '<span class="calc-k">선납금</span>' +
        '<div class="calc-chips" role="group" aria-label="선납금">' +
          '<button class="cchip" type="button" data-down="0" aria-pressed="false">0%</button>' +
          '<button class="cchip" type="button" data-down="20" aria-pressed="false">20%</button>' +
          '<button class="cchip" type="button" data-down="30" aria-pressed="false">30%</button>' +
          '<button class="cchip" type="button" data-down="custom" aria-pressed="false">직접입력</button>' +
        '</div>' +
      '</div>' +
      '<div class="calc-cust" hidden>' +
        '<label class="calc-k" for="' + esc(idCustom) + '">선납금 직접입력 (만원)</label>' +
        '<div class="calc-numwrap"><input class="calc-num calc-custin" id="' + esc(idCustom) + '" type="number" inputmode="numeric" min="0" max="' + priceMan + '" step="10" placeholder="0"><span class="calc-unit">만원</span></div>' +
        '<span class="calc-custpct"></span>' +
      '</div>' +
      '<div class="calc-row">' +
        '<span class="calc-k">할부 기간</span>' +
        '<div class="calc-chips" role="group" aria-label="할부 기간">' +
          '<button class="cchip" type="button" data-months="24" aria-pressed="false">24개월</button>' +
          '<button class="cchip" type="button" data-months="36" aria-pressed="false">36개월</button>' +
          '<button class="cchip" type="button" data-months="48" aria-pressed="false">48개월</button>' +
          '<button class="cchip" type="button" data-months="60" aria-pressed="false">60개월</button>' +
        '</div>' +
      '</div>' +
      '<div class="calc-row">' +
        '<label class="calc-k" for="' + esc(idRate) + '">연 이율</label>' +
        '<div class="calc-rate">' +
          '<input class="calc-slider" type="range" min="3" max="15" step="0.1" aria-label="연 이율 슬라이더">' +
          '<div class="calc-numwrap"><input class="calc-ratein" id="' + esc(idRate) + '" type="number" inputmode="decimal" min="0" max="30" step="0.1" aria-label="연 이율 %"><span class="calc-unit">%</span></div>' +
        '</div>' +
      '</div>' +
      '<div class="calc-res">' +
        '<div class="calc-res-k">예상 월 납입금</div>' +
        '<div class="calc-res-v"><strong class="calc-monthly">—</strong><span class="calc-won"></span></div>' +
        '<div class="calc-detail"></div>' +
      '</div>' +
      '<p class="calc-note">※ 참고용 예상 금액이며 실제 금리·취등록세·신용조건에 따라 달라질 수 있습니다.</p>';
    details.appendChild(cbody);
    slot.appendChild(details);

    var downChips = Array.prototype.slice.call(cbody.querySelectorAll('[data-down]'));
    var monthChips = Array.prototype.slice.call(cbody.querySelectorAll('[data-months]'));
    var customWrap = cbody.querySelector('.calc-cust');
    var customIn = cbody.querySelector('.calc-custin');
    var customPct = cbody.querySelector('.calc-custpct');
    var slider = cbody.querySelector('.calc-slider');
    var rateIn = cbody.querySelector('.calc-ratein');
    var monthlyEl = cbody.querySelector('.calc-monthly');
    var wonEl = cbody.querySelector('.calc-won');
    var detailEl = cbody.querySelector('.calc-detail');
    var estEl = summary.querySelector('.calc-est');

    function compute() {
      var downKey = calcPrefs.down;
      var downMan = 0;
      if (downKey === 'custom') {
        var cv = parseFloat(customIn.value);
        if (isNaN(cv) || cv < 0) cv = 0;
        if (cv > priceMan) cv = priceMan;
        downMan = cv;
        customPct.textContent = '차값의 ' + fmtRate(downMan / priceMan * 100) + '%';
      } else {
        downMan = priceMan * parseFloat(downKey) / 100;
        customPct.textContent = '';
      }
      var principal = priceMan - downMan;
      if (principal < 0) principal = 0;
      var n = calcPrefs.months;
      var rate = calcPrefs.rate;
      var r = rate / 100 / 12;
      var monthly;
      if (principal <= 0) monthly = 0;
      else if (r <= 0) monthly = principal * 10000 / n;
      else monthly = principal * 10000 * r / (1 - Math.pow(1 + r, -n));
      var man = monthly / 10000;
      monthlyEl.textContent = '월 ' + fmtMan(man) + '만원';
      wonEl.textContent = '(' + addComma(String(Math.round(monthly))) + '원)';
      detailEl.textContent = '차량가 ' + fmtMan(priceMan) + '만원 · 선납금 ' + fmtMan(downMan) + '만원 · 할부원금 ' + fmtMan(principal) + '만원 · ' + n + '개월 · 연 ' + fmtRate(rate) + '%';
      estEl.textContent = n + '개월 · 월 ' + fmtMan(man) + '만원';
    }
    function refresh(skipRateIn) {
      for (var i = 0; i < downChips.length; i++) {
        var dOn = downChips[i].getAttribute('data-down') === calcPrefs.down;
        downChips[i].classList.toggle('on', dOn);
        downChips[i].setAttribute('aria-pressed', dOn ? 'true' : 'false');
      }
      for (var j = 0; j < monthChips.length; j++) {
        var mOn = parseInt(monthChips[j].getAttribute('data-months'), 10) === calcPrefs.months;
        monthChips[j].classList.toggle('on', mOn);
        monthChips[j].setAttribute('aria-pressed', mOn ? 'true' : 'false');
      }
      customWrap.hidden = calcPrefs.down !== 'custom';
      slider.value = String(calcPrefs.rate);
      if (!skipRateIn) rateIn.value = fmtRate(calcPrefs.rate);
      compute();
    }
    for (var dc = 0; dc < downChips.length; dc++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          calcPrefs.down = btn.getAttribute('data-down');
          refreshAllCalcs(false);
          if (calcPrefs.down === 'custom' && customIn.focus) {
            try { customIn.focus({ preventScroll: true }); } catch (e) { customIn.focus(); }
          }
        });
      })(downChips[dc]);
    }
    for (var mc = 0; mc < monthChips.length; mc++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          calcPrefs.months = parseInt(btn.getAttribute('data-months'), 10);
          refreshAllCalcs(false);
        });
      })(monthChips[mc]);
    }
    customIn.addEventListener('input', function () { calcPrefs.down = 'custom'; refreshAllCalcs(false); });
    slider.addEventListener('input', function () {
      var v = parseFloat(slider.value);
      if (!isNaN(v)) { calcPrefs.rate = Math.round(v * 10) / 10; refreshAllCalcs(false); }
    });
    rateIn.addEventListener('input', function () {
      var v = parseFloat(rateIn.value);
      if (!isNaN(v) && v >= 0 && v <= 30) { calcPrefs.rate = Math.round(v * 10) / 10; refreshAllCalcs(true); }
    });
    calcUIs.push(refresh);
    refresh(false);
  }
  function ensureCalc(sheet, car) {
    var slot = sheet.querySelector('.calc-slot');
    if (!slot) return;
    if (slot.getAttribute('data-built') === '1') return;
    if (!car || car.c) return;
    if (isNaN(car.pr) || car.pr <= 0) return;
    slot.setAttribute('data-built', '1');
    buildCalc(slot, car.pr);
  }

  /* ══ 라이트박스 (사진 크게 보기) ══ */
  var lbItems = [], lbIdx = 0, lbOpen = false;
  function lbSetZoom(on) {
    if (!lbImg) return;
    lbImg.classList.toggle('zoomed', !!on);
    if (lbZoom) lbZoom.setAttribute('aria-pressed', on ? 'true' : 'false');
    if (lbZoom) lbZoom.textContent = on ? '－ 원래대로' : '＋ 확대';
    if (!on && lbStage) { lbStage.scrollLeft = 0; lbStage.scrollTop = 0; }
  }
  function lbShow(idx) {
    if (!lbItems.length) return;
    var n = lbItems.length;
    idx = ((idx % n) + n) % n;
    lbIdx = idx;
    lbSetZoom(false);
    lbImg.src = lbItems[idx].src;
    lbImg.alt = lbItems[idx].alt || '';
    if (lbCount) lbCount.textContent = (idx + 1) + ' / ' + n;
    if (lbStrip) {
      var ths = lbStrip.querySelectorAll('.lb-thumb');
      for (var i = 0; i < ths.length; i++) ths[i].classList.toggle('is-on', i === idx);
      if (ths[idx] && ths[idx].scrollIntoView) {
        try { ths[idx].scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); } catch (e) {}
      }
    }
    if (lbPrev) lbPrev.hidden = n < 2;
    if (lbNext) lbNext.hidden = n < 2;
  }
  function lbOpenAt(items, idx) {
    if (!lb || !lbImg || !items.length) return;
    lbItems = items;
    lbIdx = idx;
    if (lbStrip) {
      var html = '';
      for (var i = 0; i < items.length; i++) {
        html += '<button class="lb-thumb" type="button" data-idx="' + i + '" aria-label="사진 ' + (i + 1) + ' 보기"><img src="' + items[i].src + '" alt="" loading="lazy"></button>';
      }
      lbStrip.innerHTML = html;
    }
    lb.hidden = false;
    lbOpen = true;
    doc.body.classList.add('locked');
    lbShow(idx);
    if (lbClose && lbClose.focus) { try { lbClose.focus({ preventScroll: true }); } catch (e) {} }
  }
  function lbCloseFn() {
    if (!lbOpen) return;
    lbOpen = false;
    if (lb) lb.hidden = true;
    lbSetZoom(false);
    lbItems = [];
    if (lbStrip) lbStrip.innerHTML = '';
    if (!doc.querySelector('.sheetbox.show') && !inspOpen) doc.body.classList.remove('locked');
  }
  if (lb) {
    if (lbClose) lbClose.addEventListener('click', lbCloseFn);
    if (lbZoom) lbZoom.addEventListener('click', function () { lbSetZoom(!lbImg.classList.contains('zoomed')); });
    if (lbPrev) lbPrev.addEventListener('click', function () { lbShow(lbIdx - 1); });
    if (lbNext) lbNext.addEventListener('click', function () { lbShow(lbIdx + 1); });
    if (lbStrip) {
      lbStrip.addEventListener('click', function (ev) {
        var el = ev.target;
        while (el && el !== lbStrip) {
          if (el.classList && el.classList.contains('lb-thumb')) { lbShow(parseInt(el.getAttribute('data-idx'), 10) || 0); return; }
          el = el.parentNode;
        }
      });
    }
    if (lbImg) lbImg.addEventListener('click', function () { lbSetZoom(!lbImg.classList.contains('zoomed')); });
    if (lbStage) {
      var tsX = 0, tsY = 0, tsT = 0;
      lbStage.addEventListener('touchstart', function (ev) {
        if (ev.touches.length !== 1) return;
        tsX = ev.touches[0].clientX; tsY = ev.touches[0].clientY; tsT = Date.now();
      }, { passive: true });
      lbStage.addEventListener('touchend', function (ev) {
        if (lbImg.classList.contains('zoomed')) return;
        if (ev.changedTouches.length !== 1) return;
        var dx = ev.changedTouches[0].clientX - tsX;
        var dy = ev.changedTouches[0].clientY - tsY;
        if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) * 1.4 && Date.now() - tsT < 600) {
          lbShow(lbIdx + (dx < 0 ? 1 : -1));
        }
      }, { passive: true });
    }
  }

  /* ══ 성능기록부 원본 뷰어 ══ */
  function inspApplyZoom(on) {
    if (!inspStage) return;
    var pages = inspStage.querySelectorAll('.insp-page');
    for (var i = 0; i < pages.length; i++) pages[i].classList.toggle('zoomed', !!on);
    if (inspZoomBtn) {
      inspZoomBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      inspZoomBtn.textContent = on ? '－ 원래대로' : '＋ 확대';
    }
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
    if (inspLead) {
      inspLead.textContent = plate + ' · ' + name + (date ? ' — ' + date + ' 점검 기준' : '') + ' (' + pages + '쪽). 이미지를 누르면 확대됩니다.';
    }
    inspApplyZoom(false);
    inspVeil.hidden = false;
    inspBox.hidden = false;
    inspBox.offsetWidth;
    inspVeil.classList.add('show');
    inspBox.classList.add('show');
    inspOpen = true;
    doc.body.classList.add('locked');
    var cb = inspBox.querySelector('.sh-close');
    if (cb && cb.focus) { try { cb.focus({ preventScroll: true }); } catch (e) {} }
  }
  function closeInsp() {
    if (!inspOpen) return;
    inspOpen = false;
    inspVeil.classList.remove('show');
    inspBox.classList.remove('show');
    window.setTimeout(function () {
      if (inspOpen) return;
      inspVeil.hidden = true;
      inspBox.hidden = true;
      inspStage.innerHTML = '';
      if (!doc.querySelector('.sheetbox.show') && !lbOpen) doc.body.classList.remove('locked');
    }, 340);
  }
  if (inspVeil) inspVeil.addEventListener('click', closeInsp);
  if (inspZoomBtn) inspZoomBtn.addEventListener('click', function () {
    var first = inspStage ? inspStage.querySelector('.insp-page') : null;
    inspApplyZoom(!(first && first.classList.contains('zoomed')));
  });

  /* ══ 안내 토스트 · 주소 복사 ══ */
  function legacyCopy(text) {
    try {
      var ta = doc.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      doc.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      var ok = false;
      try { ok = doc.execCommand('copy'); } catch (e2) { ok = false; }
      doc.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function copyAddress() {
    var addrEl = doc.getElementById('routeAddr');
    var text = addrEl ? addrEl.textContent.replace(/^\s+|\s+$/g, '') : '';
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
  function shareCar(btn) {
    var plate = btn.getAttribute('data-copy-link') || '';
    if (!plate) return;
    var carName = btn.getAttribute('data-car-name') || '';
    var url = SHARE_URL + '?car=' + encodeURIComponent(plate);
    var who = carName ? (carName + ' ' + plate) : '차량';
    var title = who + ' | 중고짱 실매물 전시장';
    var text = '중고짱 실매물 전시장 — ' + who + ' 실사 사진·가격·성능기록부';
    if (navigator.share) {
      try {
        navigator.share({ title: title, text: text, url: url }).catch(function (err) {
          if (err && err.name === 'AbortError') return;
          copyText(url).then(function (ok) { toast(ok ? '🔗 이 차 링크를 복사했어요' : '주소창의 주소를 복사해 주세요'); });
        });
        return;
      } catch (e) {}
    }
    copyText(url).then(function (ok) { toast(ok ? '🔗 이 차 링크를 복사했어요' : '주소창의 주소를 복사해 주세요'); });
  }

  /* ══ 차량 딥링크(?car=) · 주소창 동기화 ══ */
  var canon = doc.querySelector('link[rel="canonical"]');
  var ogUrl = doc.querySelector('meta[property="og:url"]');
  var BASE_CANON = canon ? canon.getAttribute('href') : '';
  var BASE_OGURL = ogUrl ? ogUrl.getAttribute('content') : '';
  function activePlate() {
    if (!box) return '';
    var s = box.querySelector('.sheet.active[data-sheet]');
    return s ? s.getAttribute('data-sheet') : '';
  }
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
  function onBoxChange() {
    if (!box) return;
    var open = box.classList.contains('show');
    var plate = open ? activePlate() : '';
    if (open && !plate) return;
    syncUrl(plate);
  }
  if (box && window.MutationObserver) new MutationObserver(onBoxChange).observe(box, { attributes: true, attributeFilter: ['class'] });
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
    if (!car) {
      syncUrl('');
      toast('🔗 해당 차량을 찾을 수 없어요 — 판매 완료되었을 수 있어요');
      return;
    }
    enterHall(car.h);
    openSheet(car.p, null);
    syncUrl(car.p);
  }

  /* ══ 보기 전환 (⊞ 카드 / ☰ 리스트) ══ */
  var mq = window.matchMedia ? window.matchMedia('(max-width: 640px)') : null;
  function defaultView() { return (mq && mq.matches) ? 'list' : 'card'; }
  function readView() {
    try { var v = localStorage.getItem(VIEW_KEY); if (v === 'list' || v === 'card') return v; } catch (e) {}
    return defaultView();
  }
  function applyView(v, save) {
    if (v !== 'list' && v !== 'card') v = defaultView();
    body.setAttribute('data-view', v);
    for (var i = 0; i < viewBtns.length; i++) {
      var on = viewBtns[i].getAttribute('data-view') === v;
      viewBtns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
      viewBtns[i].classList.toggle('on', on);
    }
    if (save) { try { localStorage.setItem(VIEW_KEY, v); } catch (e) {} }
  }
  applyView(readView(), false);
  if (mq && mq.addEventListener) {
    mq.addEventListener('change', function () {
      if (!doc.body.getAttribute('data-view') || !(function () { try { return localStorage.getItem(VIEW_KEY); } catch (e) { return null; } })()) applyView(defaultView(), false);
    });
  }

  /* ══ ↑ 맨 위로 ══ */
  if (fabTop) {
    var onScroll = function () {
      var y = window.pageYOffset || doc.documentElement.scrollTop || 0;
      fabTop.classList.toggle('show', y > 380);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    fabTop.addEventListener('click', function () {
      try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, 0); }
    });
    onScroll();
  }

  /* ══ 이벤트: 시트 박스 내부 (닫기 · 비교 · 갤러리 화살표) ══ */
  if (box) {
    box.addEventListener('click', function (ev) {
      var el = ev.target;
      while (el && el !== box) {
        if (el.classList) {
          if (el.classList.contains('sh-close')) { closeSheet(); return; }
          if (el.classList.contains('cmp-toggle')) { toggleCmp(el, true); return; }
          if (el.classList.contains('gal-btn')) { stepGallery(el); return; }
        }
        el = el.parentNode;
      }
    });
  }
  if (veil) veil.addEventListener('click', closeSheet);
  if (routeVeil) routeVeil.addEventListener('click', closeRoute);
  if (cmpVeil) cmpVeil.addEventListener('click', closeCompare);

  /* ══ 이벤트: 문서 위임 ══ */
  doc.addEventListener('click', function (ev) {
    var el = ev.target;
    var guard = 0;
    while (el && el !== doc && guard < 14) {
      if (el.classList) {
        if (el.classList.contains('insp-open')) {
          openInsp(el.getAttribute('data-insp-open'), el.getAttribute('data-insp-plate') || '',
            el.getAttribute('data-insp-name') || '', el.getAttribute('data-insp-date') || '',
            parseInt(el.getAttribute('data-insp-pages'), 10) || 2);
          return;
        }
        if (el.classList.contains('insp-page')) {
          inspApplyZoom(!el.classList.contains('zoomed'));
          return;
        }
        if (inspBox && inspBox.contains(el) && el.classList.contains('sh-close')) { closeInsp(); return; }
      }
      if (el === inspVeil) { closeInsp(); return; }

      if (el.getAttribute) {
        if (el.hasAttribute('data-share-showroom')) { shareShowroom(); return; }
        if (el.hasAttribute('data-copy-addr')) { copyShowroomAddr(); return; }
        if (el.hasAttribute('data-copy-link')) { shareCar(el); return; }
        if (el.hasAttribute('data-open-route')) { openRoute(); return; }
        if (el.hasAttribute('data-close-route')) { closeRoute(); return; }
      }
      if (el.id === 'copyAddr') { copyAddress(); return; }
      if (el.id === 'cmpClear') { clearCompare(); return; }
      if (el.id === 'cmpClose2') { closeCompare(); return; }
      if (el.id === 'cmpGo') { openCompare(); return; }
      if (el.id === 'resetFilter') {
        if (qInput) qInput.value = '';
        state.q = ''; state.tab = 'all'; state.brand = 'all'; state.price = 'all'; state.quick = ''; state.sort = 'default';
        if (sortSel) sortSel.value = 'default';
        render();
        toast('필터를 초기화했어요');
        return;
      }
      if (el.id === 'brandMore') {
        impMoreOpen = !impMoreOpen;
        render();
        if (ev.detail > 0) blurActive();
        return;
      }
      if (el.id === 'v2MoreBtn') { loadMore(); return; }
      if (el.classList) {
        if (el.classList.contains('portal')) { enterHall(el.getAttribute('data-enter')); return; }
        if (el.classList.contains('zsw')) {
          var hall = el.getAttribute('data-enter');
          if (body.getAttribute('data-screen') === 'inside' && body.getAttribute('data-hall') === hall) return;
          switchHall(hall);
          return;
        }
        if (el.classList.contains('hchip')) {
          if (el.hasAttribute('data-body-chip')) { setTab(el.getAttribute('data-body-chip')); if (ev.detail > 0) blurActive(); return; }
          if (el.hasAttribute('data-brand-chip')) { setBrand(el.getAttribute('data-brand-chip')); if (ev.detail > 0) blurActive(); return; }
        }
        if (el.classList.contains('pchip')) { state.price = el.getAttribute('data-price'); render(); scrollTop(); return; }
        if (el.classList.contains('fchip')) {
          var key = el.getAttribute('data-quick');
          state.quick = (state.quick === key) ? '' : key;
          render();
          scrollTop();
          return;
        }
        if (el.classList.contains('vbtn')) { applyView(el.getAttribute('data-view'), true); scrollTop(); return; }
        if (el.classList.contains('cmp-btn')) { toggleCmp(el, false); return; }
        if (el.classList.contains('ccard')) { openSheet(el.getAttribute('data-plate'), el); return; }
        if (el.classList.contains('bay')) { openSheet(el.getAttribute('data-plate'), el); return; }
        if (el.classList.contains('cmp-rm')) {
          var pl = el.getAttribute('data-rm');
          var idx = cmpSel.indexOf(pl);
          if (idx !== -1) { cmpSel.splice(idx, 1); saveCmp(); applyCmpUI(); if (cmpOpen) closeCompare(); }
          return;
        }
      }
      el = el.parentNode;
      guard++;
    }
  });

  /* 카드 키보드(Enter/Space) */
  baysEl.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Enter' && ev.key !== ' ' && ev.key !== 'Spacebar') return;
    var bay = closestByClass(ev.target, 'bay', baysEl);
    if (!bay || ev.target !== bay) return;
    ev.preventDefault();
    openSheet(attr(bay, 'data-plate'), bay);
  });

  /* ══ 이벤트: 검색 · 정렬 · 뒤로 · 비교바 ══ */
  if (qInput) {
    qInput.addEventListener('input', function () { state.q = normalizeQ(qInput.value); render(); });
    qInput.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); blurActive(); } });
  }
  if (qClear) {
    qClear.addEventListener('click', function () {
      if (qInput) qInput.value = '';
      state.q = '';
      render();
      if (qInput && qInput.focus) qInput.focus();
    });
  }
  if (sortSel) {
    sortSel.addEventListener('change', function () { state.sort = sortSel.value; render(); scrollTop(); });
  }
  if (backBtn) backBtn.addEventListener('click', backToGate);
  if (cmpBar) {
    cmpBar.addEventListener('click', function (ev) {
      var rm = closestByClass(ev.target, 'cmp-rm', cmpBar);
      if (rm) {
        var plate = rm.getAttribute('data-rm');
        var idx = cmpSel.indexOf(plate);
        if (idx !== -1) { cmpSel.splice(idx, 1); saveCmp(); applyCmpUI(); if (cmpOpen) closeCompare(); }
      }
    });
  }

  /* 무한 스크롤: 더보기 버튼이 화면 근처에 오면 자동으로 +24대 */
  if (window.IntersectionObserver && moreBox) {
    try {
      new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) if (entries[i].isIntersecting) loadMore();
      }, { rootMargin: '500px 0px' }).observe(moreBox);
    } catch (e) {}
  }

  /* Esc · 라이트박스 키보드 */
  window.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' || ev.key === 'Esc') {
      if (lbOpen) { ev.preventDefault(); ev.stopPropagation(); lbCloseFn(); return; }
      if (inspOpen) { ev.preventDefault(); ev.stopPropagation(); closeInsp(); return; }
      if (cmpOpen) closeCompare();
      else if (routeOpen) closeRoute();
      else if (sheetOpen) closeSheet();
    }
    if (lbOpen) {
      if (ev.key === 'ArrowLeft') { ev.preventDefault(); ev.stopPropagation(); lbShow(lbIdx - 1); }
      else if (ev.key === 'ArrowRight') { ev.preventDefault(); ev.stopPropagation(); lbShow(lbIdx + 1); }
      else if (ev.key === '+' || ev.key === '=') { ev.preventDefault(); ev.stopPropagation(); lbSetZoom(true); }
      else if (ev.key === '-') { ev.preventDefault(); ev.stopPropagation(); lbSetZoom(false); }
    }
  }, true);

  window.addEventListener('resize', function () {
    if (currentPlate) { var sh = findSheetEl(currentPlate); if (sh) syncGallery(sh); }
  });

  /* ══ 시작 ══ */
  syncZsw();
  if (window.MutationObserver) new MutationObserver(syncZsw).observe(body, { attributes: true, attributeFilter: ['data-hall', 'data-screen'] });
  render();
  loadData();
})();
