
(function(){
  /* 2026-12-28 차종(경·소형/세단/SUV·RV/화물·승합) + 제조사 2줄 필터 — 대수·선택 상태는 DOM(.bay)에서 실시간 계산 */
  var BODY_LABELS = { all: '전체', light: '경·소형', sedan: '세단', suvr: 'SUV·RV', truck: '화물·승합' };
  var BRAND_LABELS = {
    kr: { all: '전체', hyundai: '현대', kia: '기아', genesis: '제네시스', chevrolet: '쉐보레', renault: '르노', kgm: 'KGM' },
    imp: { all: '전체', benz: '벤츠', bmw: 'BMW', audi: '아우디', vw: '폭스바겐', porsche: '포르쉐', tesla: '테슬라', etc: '기타' }
  };
  var CMP_KEY = 'jj_showroom_cmp_v1';
  var body = document.body;
  var gate = document.getElementById('gate');
  var inside = document.getElementById('inside');
  var backBtn = document.getElementById('backGate');
  var titleEl = document.getElementById('ibarTitle');
  var countEl = document.getElementById('ibarCount');
  var bodyChips = Array.prototype.slice.call(document.querySelectorAll('.hchip[data-body-chip]'));
  var brandChips = Array.prototype.slice.call(document.querySelectorAll('.hchip[data-brand-chip]'));
  var noteEl = document.getElementById('ibarNote');
  var bays = Array.prototype.slice.call(document.querySelectorAll('.bay'));
  /* 차종·제조사 분류 캐시 — .bay 의 data-type/data-body/data-name 에서 1회 계산 */
  var bayCat = [], bayBrandKr = [], bayBrandImp = [];
  (function(){
    for (var mi = 0; mi < bays.length; mi++) {
      var ty = bays[mi].getAttribute('data-type') || '';
      var bdy = bays[mi].getAttribute('data-body') || '';
      var cat = 'etc';
      if (ty === '경차') cat = 'light';
      else if (bdy === 'sedan') cat = 'sedan';
      else if (bdy === 'suv') cat = 'suvr';
      else if (bdy === 'truck') cat = 'truck';
      bayCat[mi] = cat;
      var nm = bays[mi].getAttribute('data-name') || '';
      var krb = 'etc';
      if (nm.indexOf('현대') === 0) krb = 'hyundai';
      else if (nm.indexOf('기아') === 0) krb = 'kia';
      else if (nm.indexOf('제네시스') === 0) krb = 'genesis';
      else if (nm.indexOf('쉐보레') === 0) krb = 'chevrolet';
      else if (nm.indexOf('르노') === 0) krb = 'renault';
      else if (nm.indexOf('KG') === 0) krb = 'kgm';
      bayBrandKr[mi] = krb;
      var impb = 'etc';
      if (nm.indexOf('벤츠') === 0 || nm.indexOf('메르세데스') === 0) impb = 'benz';
      else if (nm.indexOf('BMW') === 0) impb = 'bmw';
      else if (nm.indexOf('아우디') === 0) impb = 'audi';
      else if (nm.indexOf('폭스바겐') === 0) impb = 'vw';
      else if (nm.indexOf('포르쉐') === 0) impb = 'porsche';
      else if (nm.indexOf('테슬라') === 0) impb = 'tesla';
      bayBrandImp[mi] = impb;
    }
  })();
  function brandKeyAt(i, hall){ return hall === 'kr' ? bayBrandKr[i] : bayBrandImp[i]; }
  var bayMap = {};
  for (var bi = 0; bi < bays.length; bi++) {
    bayMap[bays[bi].getAttribute('data-plate')] = bays[bi];
  }
  var strips = Array.prototype.slice.call(document.querySelectorAll('[data-strip]'));
  var emptyResult = document.getElementById('emptyResult');
  var resetFilterBtn = document.getElementById('resetFilter');
  var portals = Array.prototype.slice.call(document.querySelectorAll('.portal'));
  var sheets = Array.prototype.slice.call(document.querySelectorAll('.sheet[data-sheet]'));
  var ccards = Array.prototype.slice.call(document.querySelectorAll('.ccard'));
  var routeBtns = Array.prototype.slice.call(document.querySelectorAll('[data-open-route]'));
  var routeCloseBtns = Array.prototype.slice.call(document.querySelectorAll('[data-close-route]'));
  var cmpCloseBtns = Array.prototype.slice.call(document.querySelectorAll('[data-close-cmp]'));
  var veil = document.getElementById('veil');
  var box = document.getElementById('sheetbox');
  var routeVeil = document.getElementById('routeVeil');
  var routeBox = document.getElementById('routeBox');
  var cmpVeil = document.getElementById('cmpVeil');
  var cmpBox = document.getElementById('cmpBox');
  var copyAddrBtn = document.getElementById('copyAddr');
  var cmpBar = document.getElementById('cmpBar');
  var cmpChips = document.getElementById('cmpChips');
  var cmpGo = document.getElementById('cmpGo');
  var cmpBody = document.getElementById('cmpBody');
  var cmpClearBtn = document.getElementById('cmpClear');
  var cmpClose2Btn = document.getElementById('cmpClose2');
  var toastEl = document.getElementById('toast');
  var qInput = document.getElementById('q');
  var qClear = document.getElementById('qClear');
  var pchips = Array.prototype.slice.call(document.querySelectorAll('.pchip'));
  var fchips = Array.prototype.slice.call(document.querySelectorAll('.fchip'));
  var sortSel = document.getElementById('sortSel');
  var sortCount = document.getElementById('sortCount');
  var currentPlate = null;
  var openerEl = null;
  var toastTimer = null;
  var sheetOpen = false, routeOpen = false, cmpOpen = false;
  var calcUIs = [];

  /* 화면 상태: 입구(gate) / 관 안(inside) + 검색·가격대·정렬 */
  var state = { in: false, hall: 'kr', tab: 'all', brand: 'all', q: '', price: 'all', sort: 'default', quick: '' };

  /* 비교 담기 — 이 기기 세션(sessionStorage)에만 저장. 보기 전용 링크에서도 동작 */
  var cmpSel = [];
  try {
    var rawCmp = window.sessionStorage.getItem(CMP_KEY);
    if (rawCmp) cmpSel = JSON.parse(rawCmp);
  } catch (e) { cmpSel = []; }
  if (!cmpSel || typeof cmpSel.length !== 'number') cmpSel = [];
  (function(){
    var out = [];
    for (var i = 0; i < cmpSel.length && out.length < 2; i++) {
      var p = String(cmpSel[i]);
      if (bayMap[p] && out.indexOf(p) === -1) out.push(p);
    }
    cmpSel = out;
  })();

  function saveCmp(){
    try { window.sessionStorage.setItem(CMP_KEY, JSON.stringify(cmpSel)); } catch (e) {}
  }

  function toast(msg){
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function(){ toastEl.classList.remove('show'); }, 2600);
  }

  function blurActive(){
    try {
      var a = document.activeElement;
      if (a && a !== document.body && a.blur) a.blur();
    } catch (e) {}
  }

  function hasClass(el, c){ return !!(el && el.classList && el.classList.contains(c)); }

  function closestByClass(node, cls, stop){
    var el = node;
    while (el && el !== stop) {
      if (hasClass(el, cls)) return el;
      el = el.parentNode;
    }
    return null;
  }

  function attr(el, name){
    var v = el && el.getAttribute ? el.getAttribute(name) : null;
    return v == null ? '' : v;
  }

  function esc(s){
    return String(s).replace(/[&<>"']/g, function(c){
      if (c === '&') return '&amp;';
      if (c === '<') return '&lt;';
      if (c === '>') return '&gt;';
      if (c === '"') return '&quot;';
      return '&#39;';
    });
  }

  function addComma(s){
    var parts = String(s).split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return parts.join('.');
  }

  function fmtMan(x){
    var v = Math.round(x * 10) / 10;
    return addComma(v % 1 === 0 ? String(v) : v.toFixed(1));
  }

  function fmtRate(x){
    var v = Math.round(x * 10) / 10;
    return (v % 1 === 0) ? String(v) : v.toFixed(1);
  }

  function fmtKm(v){
    var n = parseInt(v, 10);
    if (isNaN(n)) return String(v || '');
    return addComma(String(n)) + 'km';
  }

  function normalizeQ(s){
    return String(s || '').toLowerCase().replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '');
  }

  function priceMatch(b, key){
    if (attr(b, 'data-contract') === '1') return false;
    var p = parseInt(attr(b, 'data-price'), 10);
    if (isNaN(p)) return false;
    if (key === 'p1') return p <= 1000;
    if (key === 'p2') return p > 1000 && p <= 2000;
    if (key === 'p3') return p > 2000 && p <= 3000;
    if (key === 'p4') return p > 3000 && p <= 5000;
    if (key === 'p5') return p > 5000;
    return true;
  }

  function quickMatch(b, key){
    var toks = ' ' + attr(b, 'data-quick') + ' ';
    return toks.indexOf(' ' + key + ' ') !== -1;
  }

  function quickLabel(key){
    var map = { hybrid: '하이브리드', ev: '전기차', gas: '가솔린', diesel: '디젤', awd: '4륜', nofault: '무사고' };
    return map[key] || key;
  }

  function priceLabel(key){
    if (key === 'p1') return '~1,000만';
    if (key === 'p2') return '1,000~2,000만';
    if (key === 'p3') return '2,000~3,000만';
    if (key === 'p4') return '3,000~5,000만';
    if (key === 'p5') return '5,000만~';
    return '전체';
  }

  function cmpValue(item, kind){
    var el = item.el;
    if (kind === 'price') {
      var c = attr(el, 'data-contract') === '1';
      var p = parseFloat(attr(el, 'data-price'));
      return { contract: c, v: isNaN(p) ? 0 : p };
    }
    if (kind === 'yymm') return attr(el, 'data-yymm');
    var n = parseFloat(attr(el, kind));
    return isNaN(n) ? 0 : n;
  }

  function sortList(list, sort){
    list.sort(function(a, b){
      if (sort === 'price_asc' || sort === 'price_desc') {
        var pa = cmpValue(a, 'price'), pb = cmpValue(b, 'price');
        if (pa.contract !== pb.contract) return pa.contract ? 1 : -1;
        if (sort === 'price_asc') return pa.v - pb.v || a.idx - b.idx;
        return pb.v - pa.v || a.idx - b.idx;
      }
      if (sort === 'year_desc') {
        var ya = cmpValue(a, 'yymm'), yb = cmpValue(b, 'yymm');
        if (ya > yb) return -1;
        if (ya < yb) return 1;
        return a.idx - b.idx;
      }
      if (sort === 'km_asc') {
        var akm = cmpValue(a, 'data-km'), bkm = cmpValue(b, 'data-km');
        return akm - bkm || a.idx - b.idx;
      }
      return a.idx - b.idx;
    });
    return list;
  }

  function render(){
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

    /* 현재 관 + 차종·제조사 + 검색·가격대·퀵 필터 전부 만족하는지 */
    function baseMatch(i, cat, br){
      var b = bays[i];
      if (attr(b, 'data-hall') !== hall) return false;
      if (cat !== 'all' && bayCat[i] !== cat) return false;
      if (br !== 'all' && brandKeyAt(i, hall) !== br) return false;
      if (q !== '' && attr(b, 'data-search').indexOf(q) === -1) return false;
      if (price !== 'all' && !priceMatch(b, price)) return false;
      if (quick !== '' && !quickMatch(b, quick)) return false;
      return true;
    }

    var visible = 0;
    var list = [];
    var catCount = { light: 0, sedan: 0, suvr: 0, truck: 0 };
    for (var i = 0; i < bays.length; i++) {
      var b = bays[i];
      var show = baseMatch(i, tab, brand);
      b.hidden = !show;
      if (show) { visible++; list.push({ el: b, idx: i }); }
      if (attr(b, 'data-hall') === hall && catCount[bayCat[i]] != null) catCount[bayCat[i]]++;
    }
    var filtered = (tab !== 'all' || brand !== 'all' || q !== '' || price !== 'all' || quick !== '');
    var showStrips = (tab === 'all' && brand === 'all' && q === '' && price === 'all' && quick === '' && sort === 'default');
    for (var s = 0; s < strips.length; s++) {
      var sc = attr(strips[s], 'data-strip-cat');
      strips[s].hidden = !(showStrips && attr(strips[s], 'data-hall') === hall);
      if (sc && catCount[sc] != null) strips[s].textContent = BODY_LABELS[sc] + ' · ' + catCount[sc] + '대';
    }
    if (sort !== 'default') {
      sortList(list, sort);
      for (var k = 0; k < list.length; k++) list[k].el.style.order = String(k);
    } else {
      for (var k2 = 0; k2 < bays.length; k2++) bays[k2].style.order = '';
    }

    body.setAttribute('data-hall', hall);
    body.setAttribute('data-tab', tab);
    titleEl.textContent = (hall === 'kr') ? '국산차 관' : '수입차 관';

    /* 1줄 차종 칩: 대수 = 지금 선택된 제조사 + 검색·가격·퀵 필터를 만족하는 실제 카드 수 */
    for (var bc = 0; bc < bodyChips.length; bc++) {
      var bcat = bodyChips[bc].getAttribute('data-body-chip');
      var bcnt = 0;
      for (var i2 = 0; i2 < bays.length; i2++) if (baseMatch(i2, bcat, brand)) bcnt++;
      var bn = bodyChips[bc].querySelector('.n');
      if (bn) bn.textContent = String(bcnt);
      var bon = (bcat === tab);
      bodyChips[bc].classList.toggle('on', bon);
      bodyChips[bc].setAttribute('aria-pressed', bon ? 'true' : 'false');
      var bOK = bon || bcnt > 0;
      bodyChips[bc].classList.toggle('zero', !bOK);
      bodyChips[bc].disabled = !bOK;
    }
    /* 2줄 제조사 칩: 현재 관의 줄만 표시 · 대수 = 지금 선택된 차종 + 검색·가격·퀵 필터를 만족하는 실제 카드 수 */
    for (var bri = 0; bri < brandChips.length; bri++) {
      var chip = brandChips[bri];
      var chHall = chip.getAttribute('data-brand-hall');
      chip.hidden = (chHall !== hall);
      if (chHall !== hall) continue;
      var bkey = chip.getAttribute('data-brand-chip');
      var bcc = 0;
      for (var i3 = 0; i3 < bays.length; i3++) if (baseMatch(i3, tab, bkey)) bcc++;
      var cn = chip.querySelector('.n');
      if (cn) cn.textContent = String(bcc);
      var con = (bkey === brand);
      chip.classList.toggle('on', con);
      chip.setAttribute('aria-pressed', con ? 'true' : 'false');
      var cOK = con || bcc > 0;
      chip.classList.toggle('zero', !cOK);
      chip.disabled = !cOK;
    }
    countEl.textContent = visible + '대';
    if (sortCount) sortCount.textContent = visible + '대';

    if (filtered) {
      var parts = [];
      if (tab !== 'all') parts.push('차종 ' + (BODY_LABELS[tab] || tab));
      if (brand !== 'all') parts.push('제조사 ' + ((BRAND_LABELS[hall] && BRAND_LABELS[hall][brand]) || brand));
      if (q !== '') parts.push('“' + (qInput ? qInput.value.replace(/^\s+|\s+$/g, '') : q) + '” 검색');
      if (price !== 'all') parts.push('가격 ' + priceLabel(price));
      if (quick !== '') parts.push(quickLabel(quick));
      noteEl.textContent = parts.join(' · ');
      noteEl.hidden = false;
    } else {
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
    emptyResult.hidden = !(visible === 0);
  }

  function enterHall(h){
    state = { in: true, hall: h, tab: 'all', brand: 'all', q: '', price: 'all', sort: 'default', quick: '' };
    if (qInput) qInput.value = '';
    if (sortSel) sortSel.value = 'default';
    render();
    window.scrollTo(0, 0);
    blurActive();
  }

  function setTab(t){
    if (!state.in || state.tab === t) return;
    state.tab = t;
    render();
    window.scrollTo(0, 0);
  }

  function setBrand(b){
    if (!state.in || state.brand === b) return;
    state.brand = b;
    render();
    window.scrollTo(0, 0);
  }

  function backToGate(){
    if (!state.in) return;
    state.in = false;
    render();
    window.scrollTo(0, 0);
    blurActive();
  }

  function lockIfNeeded(){
    if (sheetOpen || routeOpen || cmpOpen) body.classList.add('locked');
    else body.classList.remove('locked');
  }

  /* ── 상세 시트 ── */
  function syncGallery(sheet){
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

  function stepGallery(btn){
    var gal = btn.parentNode;
    var sheet = gal.parentNode;
    var track = gal.querySelector('.gal-track');
    if (!track) return;
    var dir = btn.classList.contains('next') ? 1 : -1;
    var target = track.scrollLeft + dir * track.clientWidth;
    if ('scrollBehavior' in document.documentElement.style) track.scrollTo({ left: target, behavior: 'smooth' });
    else track.scrollLeft = target;
    window.setTimeout(function(){ syncGallery(sheet); }, 360);
  }

  function openSheet(plate, opener){
    var sheet = null;
    for (var i = 0; i < sheets.length; i++) {
      if (sheets[i].getAttribute('data-sheet') === plate) sheet = sheets[i];
    }
    if (!sheet) return;
    if (routeOpen) closeRoute();
    if (cmpOpen) closeCompare();
    ensureCalc(sheet);
    currentPlate = plate;
    openerEl = opener || null;
    for (var k = 0; k < sheets.length; k++) sheets[k].classList.remove('active');
    sheet.classList.add('active');
    sheet.scrollTop = 0;
    var track = sheet.querySelector('.gal-track');
    if (track) track.scrollLeft = 0;
    syncGallery(sheet);
    veil.hidden = false;
    box.hidden = false;
    box.offsetWidth;
    veil.classList.add('show');
    box.classList.add('show');
    sheetOpen = true;
    lockIfNeeded();
    var closeBtn = sheet.querySelector('.sh-close');
    if (closeBtn && closeBtn.focus) closeBtn.focus({ preventScroll: true });
  }

  function closeSheet(){
    if (!currentPlate) return;
    veil.classList.remove('show');
    box.classList.remove('show');
    sheetOpen = false;
    currentPlate = null;
    lockIfNeeded();
    window.setTimeout(function(){
      if (currentPlate) return;
      for (var k = 0; k < sheets.length; k++) sheets[k].classList.remove('active');
      veil.hidden = true;
      box.hidden = true;
    }, 340);
    if (openerEl && openerEl.focus) openerEl.focus({ preventScroll: true });
    openerEl = null;
  }

  /* ── 오시는 길 시트 ── */
  function openRoute(){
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
    if (btn && btn.focus) btn.focus({ preventScroll: true });
  }

  function closeRoute(){
    if (!routeOpen) return;
    routeVeil.classList.remove('show');
    routeBox.classList.remove('show');
    routeOpen = false;
    lockIfNeeded();
    window.setTimeout(function(){
      if (routeOpen) return;
      routeVeil.hidden = true;
      routeBox.hidden = true;
    }, 340);
  }

  function legacyCopy(text){
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  function selectAddrText(el){
    try {
      var sel = window.getSelection();
      var range = document.createRange();
      range.selectNodeContents(el);
      sel.removeAllRanges();
      sel.addRange(range);
    } catch (e) {}
  }

  function copyAddress(){
    var addrEl = document.getElementById('routeAddr');
    var text = addrEl ? addrEl.textContent.replace(/^\s+|\s+$/g, '') : '';
    if (!text) return;
    if (legacyCopy(text)) {
      toast('📋 주소를 복사했어요');
      return;
    }
    if (addrEl) selectAddrText(addrEl);
    toast('주소를 길게 눌러 복사해 주세요');
  }

  /* ── 2대 비교 ── */
  function applyCmpUI(){
    var btns = document.querySelectorAll('.cmp-btn, .cmp-toggle');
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

  function renderCmpBar(){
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

  function toggleCmp(btn, fromSheet){
    var plate = btn.getAttribute('data-cmp');
    if (!bayMap[plate]) return;
    var idx = cmpSel.indexOf(plate);
    if (idx !== -1) {
      cmpSel.splice(idx, 1);
      saveCmp();
      applyCmpUI();
      if (cmpOpen) closeCompare();
      toast('비교에서 뺐어요');
      return;
    }
    if (cmpSel.length >= 2) {
      toast('비교는 2대까지 담을 수 있어요 — 먼저 담은 차를 빼 주세요');
      return;
    }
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

  function zoneLabelOf(el){
    return (attr(el, 'data-hall') === 'kr' ? '국산차 관' : '수입차 관') + ' · ' + attr(el, 'data-type');
  }

  function makeCompareHead(el){
    var th = document.createElement('th');
    th.setAttribute('scope', 'col');
    var wrap = document.createElement('div');
    wrap.className = 'cmp-head';
    var thumb = document.createElement('div');
    thumb.className = 'cmp-thumb';
    var crop = document.createElement('span');
    var src = el.querySelector('.bay-crop');
    if (src) {
      crop.style.backgroundImage = src.style.backgroundImage;
      crop.style.backgroundPosition = src.style.backgroundPosition;
      crop.style.backgroundSize = src.style.backgroundSize;
    }
    thumb.appendChild(crop);
    var plate = document.createElement('span');
    plate.className = 'cmp-plate';
    plate.textContent = attr(el, 'data-plate');
    var nm = document.createElement('span');
    nm.className = 'cmp-name';
    nm.textContent = attr(el, 'data-name');
    wrap.appendChild(thumb);
    wrap.appendChild(plate);
    wrap.appendChild(nm);
    th.appendChild(wrap);
    return th;
  }

  function buildCompare(a, b){
    while (cmpBody.firstChild) cmpBody.removeChild(cmpBody.firstChild);
    var aPrice = a.querySelector('.bay-price');
    var bPrice = b.querySelector('.bay-price');
    var rows = [
      ['연식', attr(a, 'data-year'), attr(b, 'data-year')],
      ['주행거리', fmtKm(attr(a, 'data-km')), fmtKm(attr(b, 'data-km'))],
      ['가격', aPrice ? aPrice.textContent : '', bPrice ? bPrice.textContent : ''],
      ['연료', attr(a, 'data-fuel'), attr(b, 'data-fuel')],
      ['변속', attr(a, 'data-gear'), attr(b, 'data-gear')],
      ['시트색', attr(a, 'data-seat'), attr(b, 'data-seat')],
      ['구역', zoneLabelOf(a), zoneLabelOf(b)]
    ];
    var table = document.createElement('table');
    table.className = 'cmp-table';
    var thead = document.createElement('thead');
    var htr = document.createElement('tr');
    var corner = document.createElement('th');
    corner.className = 'cmp-corner';
    corner.setAttribute('scope', 'col');
    corner.textContent = '항목';
    htr.appendChild(corner);
    htr.appendChild(makeCompareHead(a));
    htr.appendChild(makeCompareHead(b));
    thead.appendChild(htr);
    table.appendChild(thead);
    var tbody = document.createElement('tbody');
    for (var i = 0; i < rows.length; i++) {
      var tr = document.createElement('tr');
      var th = document.createElement('th');
      th.setAttribute('scope', 'row');
      th.textContent = rows[i][0];
      tr.appendChild(th);
      var diff = rows[i][1] !== rows[i][2];
      var td1 = document.createElement('td');
      td1.textContent = rows[i][1];
      var td2 = document.createElement('td');
      td2.textContent = rows[i][2];
      if (diff) { td1.className = 'diff'; td2.className = 'diff'; }
      tr.appendChild(td1);
      tr.appendChild(td2);
      tbody.appendChild(tr);
    }
    table.appendChild(tbody);
    cmpBody.appendChild(table);
    var hint = document.createElement('p');
    hint.className = 'cmp-hint';
    hint.textContent = '※ 사고·보험·원부 내역은 전화 문의 시 성능기록부 원본으로 투명하게 안내해 드립니다.';
    cmpBody.appendChild(hint);
  }

  function openCompare(){
    if (cmpSel.length !== 2) return;
    var a = bayMap[cmpSel[0]], b = bayMap[cmpSel[1]];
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
    if (btn && btn.focus) btn.focus({ preventScroll: true });
  }

  function closeCompare(){
    if (!cmpOpen) return;
    cmpVeil.classList.remove('show');
    cmpBox.classList.remove('show');
    cmpOpen = false;
    lockIfNeeded();
    window.setTimeout(function(){
      if (cmpOpen) return;
      cmpVeil.hidden = true;
      cmpBox.hidden = true;
    }, 340);
  }

  function clearCompare(){
    cmpSel = [];
    saveCmp();
    applyCmpUI();
    if (cmpOpen) closeCompare();
    toast('비교 선택을 비웠어요');
  }

  /* ── 간이 할부 계산기 (상세 시트 · 계약중 제외) ── */
  var calcPrefs = { down: '0', months: 36, rate: 6.9 };

  function refreshAllCalcs(skipRateIn){
    for (var i = 0; i < calcUIs.length; i++) calcUIs[i](skipRateIn);
  }

  function buildCalc(slot, priceMan){
    var plate = attr(slot, 'data-calc');
    var idCustom = 'calcCustom-' + plate;
    var idRate = 'calcRate-' + plate;
    var details = document.createElement('details');
    details.className = 'calc';
    var summary = document.createElement('summary');
    summary.className = 'calc-sum';
    summary.innerHTML = '<span class="calc-h"><span class="calc-ico" aria-hidden="true">💳</span>할부 계산기</span><span class="calc-est" aria-live="polite"></span>';
    details.appendChild(summary);
    var cbody = document.createElement('div');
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

    function compute(){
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

    function refresh(skipRateIn){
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
      (function(btn){
        btn.addEventListener('click', function(){
          calcPrefs.down = btn.getAttribute('data-down');
          refreshAllCalcs(false);
          if (calcPrefs.down === 'custom' && customIn.focus) {
            try { customIn.focus({ preventScroll: true }); } catch (e) { customIn.focus(); }
          }
        });
      })(downChips[dc]);
    }
    for (var mc = 0; mc < monthChips.length; mc++) {
      (function(btn){
        btn.addEventListener('click', function(){
          calcPrefs.months = parseInt(btn.getAttribute('data-months'), 10);
          refreshAllCalcs(false);
        });
      })(monthChips[mc]);
    }
    customIn.addEventListener('input', function(){
      calcPrefs.down = 'custom';
      refreshAllCalcs(false);
    });
    slider.addEventListener('input', function(){
      var v = parseFloat(slider.value);
      if (!isNaN(v)) { calcPrefs.rate = Math.round(v * 10) / 10; refreshAllCalcs(false); }
    });
    rateIn.addEventListener('input', function(){
      var v = parseFloat(rateIn.value);
      if (!isNaN(v) && v >= 0 && v <= 30) {
        calcPrefs.rate = Math.round(v * 10) / 10;
        refreshAllCalcs(true);
      }
    });

    calcUIs.push(refresh);
    refresh(false);
  }

  function ensureCalc(sheet){
    var slot = sheet.querySelector('.calc-slot');
    if (!slot) return;
    if (slot.getAttribute('data-built') === '1') return;
    var plate = attr(slot, 'data-calc');
    var el = bayMap[plate];
    if (!el) return;
    if (attr(el, 'data-contract') === '1') return;
    var priceMan = parseInt(attr(el, 'data-price'), 10);
    if (isNaN(priceMan) || priceMan <= 0) return;
    slot.setAttribute('data-built', '1');
    buildCalc(slot, priceMan);
  }

  /* ── 이벤트 연결 ── */
  for (var b = 0; b < bays.length; b++) {
    (function(bay){
      bay.addEventListener('click', function(ev){
        var cbtn = closestByClass(ev.target, 'cmp-btn', bay);
        if (cbtn) { toggleCmp(cbtn, false); return; }
        openSheet(attr(bay, 'data-plate'), bay);
      });
      bay.addEventListener('keydown', function(ev){
        if (ev.target !== bay) return;
        if (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'Spacebar') {
          ev.preventDefault();
          openSheet(attr(bay, 'data-plate'), bay);
        }
      });
    })(bays[b]);
  }

  for (var cc = 0; cc < ccards.length; cc++) {
    (function(card){
      card.addEventListener('click', function(){
        openSheet(attr(card, 'data-plate'), card);
      });
    })(ccards[cc]);
  }

  for (var p = 0; p < portals.length; p++) {
    (function(btn){
      btn.addEventListener('click', function(){ enterHall(btn.getAttribute('data-enter')); });
    })(portals[p]);
  }

  for (var rb = 0; rb < routeBtns.length; rb++) {
    routeBtns[rb].addEventListener('click', openRoute);
  }
  for (var rc = 0; rc < routeCloseBtns.length; rc++) {
    routeCloseBtns[rc].addEventListener('click', closeRoute);
  }
  for (var cm = 0; cm < cmpCloseBtns.length; cm++) {
    cmpCloseBtns[cm].addEventListener('click', closeCompare);
  }
  if (copyAddrBtn) copyAddrBtn.addEventListener('click', copyAddress);
  if (cmpClearBtn) cmpClearBtn.addEventListener('click', clearCompare);
  if (cmpClose2Btn) cmpClose2Btn.addEventListener('click', closeCompare);
  if (cmpGo) cmpGo.addEventListener('click', openCompare);
  if (cmpBar) {
    cmpBar.addEventListener('click', function(ev){
      var rm = closestByClass(ev.target, 'cmp-rm', cmpBar);
      if (rm) {
        var plate = rm.getAttribute('data-rm');
        var idx = cmpSel.indexOf(plate);
        if (idx !== -1) {
          cmpSel.splice(idx, 1);
          saveCmp();
          applyCmpUI();
          if (cmpOpen) closeCompare();
        }
      }
    });
  }

  if (qInput) {
    qInput.addEventListener('input', function(){
      state.q = normalizeQ(qInput.value);
      render();
    });
    qInput.addEventListener('keydown', function(ev){
      if (ev.key === 'Enter') { ev.preventDefault(); blurActive(); }
    });
  }
  if (qClear) {
    qClear.addEventListener('click', function(){
      if (qInput) qInput.value = '';
      state.q = '';
      render();
      if (qInput && qInput.focus) qInput.focus();
    });
  }
  for (var pc = 0; pc < pchips.length; pc++) {
    (function(chip){
      chip.addEventListener('click', function(){
        state.price = chip.getAttribute('data-price');
        render();
      });
    })(pchips[pc]);
  }
  for (var fc = 0; fc < fchips.length; fc++) {
    (function(chip){
      chip.addEventListener('click', function(){
        var key = chip.getAttribute('data-quick');
        state.quick = (state.quick === key) ? '' : key;
        render();
      });
    })(fchips[fc]);
  }
  if (sortSel) {
    sortSel.addEventListener('change', function(){
      state.sort = sortSel.value;
      render();
    });
  }
  if (resetFilterBtn) {
    resetFilterBtn.addEventListener('click', function(){
      if (qInput) qInput.value = '';
      state.q = '';
      state.tab = 'all';
      state.brand = 'all';
      state.price = 'all';
      state.quick = '';
      state.sort = 'default';
      if (sortSel) sortSel.value = 'default';
      render();
      toast('필터를 초기화했어요');
    });
  }

  backBtn.addEventListener('click', backToGate);

  for (var bci = 0; bci < bodyChips.length; bci++) {
    (function(chip){
      chip.addEventListener('click', function(ev){
        setTab(chip.getAttribute('data-body-chip'));
        if (ev && ev.detail > 0) blurActive();
      });
    })(bodyChips[bci]);
  }
  for (var bri2 = 0; bri2 < brandChips.length; bri2++) {
    (function(chip){
      chip.addEventListener('click', function(ev){
        setBrand(chip.getAttribute('data-brand-chip'));
        if (ev && ev.detail > 0) blurActive();
      });
    })(brandChips[bri2]);
  }

  veil.addEventListener('click', closeSheet);
  routeVeil.addEventListener('click', closeRoute);
  cmpVeil.addEventListener('click', closeCompare);

  box.addEventListener('click', function(ev){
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

  document.addEventListener('keydown', function(ev){
    if (ev.key === 'Escape' || ev.key === 'Esc') {
      if (cmpOpen) closeCompare();
      else if (routeOpen) closeRoute();
      else if (sheetOpen) closeSheet();
    }
  });

  for (var s = 0; s < sheets.length; s++) {
    (function(sheet){
      var track = sheet.querySelector('.gal-track');
      if (!track) return;
      var n = track.querySelectorAll('.gal-slide').length;
      var dotsBox = sheet.querySelector('.gal-dots');
      if (n < 2) {
        sheet.classList.add('single');
      } else if (dotsBox) {
        for (var i = 0; i < n; i++) {
          var d = document.createElement('span');
          d.className = 'gal-dot';
          dotsBox.appendChild(d);
        }
        var raf = false;
        track.addEventListener('scroll', function(){
          if (raf) return;
          raf = true;
          window.requestAnimationFrame(function(){ raf = false; syncGallery(sheet); });
        }, { passive: true });
      }
      syncGallery(sheet);
    })(sheets[s]);
  }

  window.addEventListener('resize', function(){
    if (currentPlate) syncGallery(document.querySelector('.sheet[data-sheet="' + currentPlate + '"]') || sheets[0]);
  });

  render();
  applyCmpUI();
})();
