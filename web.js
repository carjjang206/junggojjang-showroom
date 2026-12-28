/* 중고짱 실매물 전시장 — 웹 전용 동작 (theme.js 위에 얹는 보강 스크립트)
   1) 문자(sms:) 링크에 차량 문의 문구를 기종별 구분자로 붙임
   2) 상세 시트 전량 갤러리: 썸네일 스트립 동기화 · 크게 보기(라이트박스)
   3) 성능기록부 원본 뷰어: 페이지 확대 · 닫기 · Esc 처리
*/
(function () {
  var doc = document;
  var TEL = '050-6771-1991';

  /* ── 1) sms: 링크 본문 ── */
  var ua = navigator.userAgent || '';
  var isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var smsBtns = doc.querySelectorAll('a[data-sms-body]');
  for (var si = 0; si < smsBtns.length; si++) {
    var bodyTxt = smsBtns[si].getAttribute('data-sms-body') || '';
    if (!bodyTxt) continue;
    smsBtns[si].setAttribute('href', 'sms:' + TEL + (isIOS ? '&body=' : '?body=') + encodeURIComponent(bodyTxt));
  }

  /* ══ 2) 상세 갤러리 ══ */
  var lb = doc.getElementById('lightbox');
  var lbImg = doc.getElementById('lbImg');
  var lbStage = doc.getElementById('lbStage');
  var lbCount = doc.getElementById('lbCount');
  var lbStrip = doc.getElementById('lbStrip');
  var lbZoom = doc.getElementById('lbZoom');
  var lbClose = doc.getElementById('lbClose');
  var lbPrev = doc.getElementById('lbPrev');
  var lbNext = doc.getElementById('lbNext');
  var lbItems = [];
  var lbIdx = 0;
  var lbOpen = false;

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
    if (!doc.querySelector('.sheetbox.show')) doc.body.classList.remove('locked');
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
    if (lbImg) {
      lbImg.addEventListener('click', function () { lbSetZoom(!lbImg.classList.contains('zoomed')); });
    }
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

  (function initGalleries() {
    var sheets = doc.querySelectorAll('article.sheet[data-sheet]');
    for (var s = 0; s < sheets.length; s++) {
      (function (sheet) {
        var track = sheet.querySelector('.gal-track');
        var thumbsBox = sheet.querySelector('.gal-thumbs');
        if (!track || !thumbsBox) return;
        var thumbs = thumbsBox.querySelectorAll('.gal-thumb');
        if (!thumbs.length) return;
        var raf = false;

        function syncThumbs() {
          var idx = galleryIndex(sheet);
          if (idx > thumbs.length - 1) idx = thumbs.length - 1;
          for (var i = 0; i < thumbs.length; i++) thumbs[i].classList.toggle('is-on', i === idx);
          var on = thumbs[idx];
          if (on && thumbsBox.scrollWidth > thumbsBox.clientWidth) {
            var target = on.offsetLeft - (thumbsBox.clientWidth - on.offsetWidth) / 2;
            if (target < 0) target = 0;
            if (Math.abs(thumbsBox.scrollLeft - target) > 20) thumbsBox.scrollLeft = target;
          }
        }

        track.addEventListener('scroll', function () {
          if (raf) return;
          raf = true;
          window.requestAnimationFrame(function () { raf = false; syncThumbs(); });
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

        track.addEventListener('click', function (ev) {
          var el = ev.target;
          if (el && el.classList && el.classList.contains('gal-img')) {
            lbOpenAt(galleryItemsOf(sheet), galleryIndex(sheet));
          }
        });

        var expandBtn = sheet.querySelector('.gal-expand');
        if (expandBtn) {
          expandBtn.addEventListener('click', function (ev) {
            ev.stopPropagation();
            lbOpenAt(galleryItemsOf(sheet), galleryIndex(sheet));
          });
        }
      })(sheets[s]);
    }
  })();

  /* ══ 3) 성능기록부 원본 뷰어 ══ */
  var inspBox = doc.getElementById('inspBox');
  var inspVeil = doc.getElementById('inspVeil');
  var inspStage = doc.getElementById('inspStage');
  var inspLead = doc.getElementById('inspLead');
  var inspTitle = doc.getElementById('inspTitle');
  var inspZoomBtn = doc.getElementById('inspZoom');
  var inspOpen = false;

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
    var html = '';
    for (var i = 1; i <= pages; i++) {
      var inspBase = /^https?:\/\//.test(String(demo || '')) ? String(demo) : 'insp/' + demo;
      html += '<img class="insp-page" src="' + inspBase + '/p' + i + '.jpg" alt="' + plate + ' ' + name + ' 성능기록부 원본 ' + i + '쪽" loading="eager" decoding="async">';
    }
    inspStage.innerHTML = html;
    if (inspTitle) inspTitle.textContent = '성능기록부 원본';
    if (inspLead) {
      inspLead.textContent = plate + ' · ' + name + (date ? ' — ' + date + ' 점검 기준' : '') + ' (2쪽). 이미지를 누르면 확대됩니다.';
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

  doc.addEventListener('click', function (ev) {
    var el = ev.target;
    var guard = 0;
    while (el && el !== doc && guard < 12) {
      if (el.classList && el.classList.contains('insp-open')) {
        openInsp(el.getAttribute('data-insp-open'), el.getAttribute('data-insp-plate') || '',
                 el.getAttribute('data-insp-name') || '', el.getAttribute('data-insp-date') || '',
                 parseInt(el.getAttribute('data-insp-pages'), 10) || 2);
        return;
      }
      if (el.classList && el.classList.contains('insp-page')) {
        var on = !el.classList.contains('zoomed');
        inspApplyZoom(on);
        return;
      }
      if (el.classList && (el.classList.contains('sh-close') || el === inspVeil) && inspBox && inspBox.contains(el)) {
        closeInsp();
        return;
      }
      if (el === inspVeil) { closeInsp(); return; }
      el = el.parentNode;
      guard++;
    }
  });
  if (inspVeil) inspVeil.addEventListener('click', closeInsp);
  if (inspZoomBtn) inspZoomBtn.addEventListener('click', function () {
    var first = inspStage ? inspStage.querySelector('.insp-page') : null;
    inspApplyZoom(!(first && first.classList.contains('zoomed')));
  });

  /* Esc: 라이트박스/성능기록부가 열려 있으면 그것만 닫는다 (theme.js의 Esc에 먼저 가로채기) */
  window.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' || ev.key === 'Esc') {
      if (lbOpen) { ev.preventDefault(); ev.stopPropagation(); lbCloseFn(); return; }
      if (inspOpen) { ev.preventDefault(); ev.stopPropagation(); closeInsp(); return; }
    }
    if (lbOpen) {
      if (ev.key === 'ArrowLeft') { ev.preventDefault(); ev.stopPropagation(); lbShow(lbIdx - 1); }
      else if (ev.key === 'ArrowRight') { ev.preventDefault(); ev.stopPropagation(); lbShow(lbIdx + 1); }
      else if (ev.key === '+' || ev.key === '=') { ev.preventDefault(); ev.stopPropagation(); lbSetZoom(true); }
      else if (ev.key === '-') { ev.preventDefault(); ev.stopPropagation(); lbSetZoom(false); }
    }
  }, true);
})();

/* ══ 4) 2026-12-25 웹 업데이트: 보기 전환(⊞ 카드/☰ 리스트) · 자동 스크롤 · ↑ 맨 위로 ══ */
(function () {
  var doc = document;
  var body = doc.body;
  var KEY = 'jj_showroom_view';
  var mq = window.matchMedia ? window.matchMedia('(max-width: 640px)') : null;

  function defaultView() { return (mq && mq.matches) ? 'list' : 'card'; }
  function readView() {
    try { var v = localStorage.getItem(KEY); if (v === 'list' || v === 'card') return v; } catch (e) {}
    return defaultView();
  }
  var vbtns = doc.querySelectorAll('.vbtn');
  function applyView(v, save) {
    if (v !== 'list' && v !== 'card') v = defaultView();
    body.setAttribute('data-view', v);
    for (var i = 0; i < vbtns.length; i++) {
      var on = vbtns[i].getAttribute('data-view') === v;
      vbtns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
      vbtns[i].classList.toggle('on', on);
    }
    if (save) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  }
  applyView(readView(), false);
  function scrollTop() {
    if (window.requestAnimationFrame) window.requestAnimationFrame(function () { window.scrollTo(0, 0); });
    else window.scrollTo(0, 0);
  }
  for (var vi = 0; vi < vbtns.length; vi++) {
    (function (b) {
      b.addEventListener('click', function () { applyView(b.getAttribute('data-view'), true); scrollTop(); });
    })(vbtns[vi]);
  }
  /* 모바일↔PC 폭이 바뀌면(저장값 없을 때만) 기본 보기 재적용 */
  if (mq && mq.addEventListener) {
    mq.addEventListener('change', function () {
      if (!doc.body.getAttribute('data-view') || !(function () { try { return localStorage.getItem(KEY); } catch (e) { return null; } })()) applyView(defaultView(), false);
    });
  }

  /* 탭·가격대·정렬·입구 진입 시 리스트 맨 위로 자동 스크롤 */
  var triggers = doc.querySelectorAll('.hchip, .fchip, .pchip, .portal, #resetFilter');
  for (var t = 0; t < triggers.length; t++) triggers[t].addEventListener('click', scrollTop);
  var sortSel = doc.getElementById('sortSel');
  if (sortSel) sortSel.addEventListener('change', scrollTop);

  /* ↑ 맨 위로 — 스크롤 내렸을 때만 표시 */
  var fabTop = doc.getElementById('fabTop');
  function onScroll() {
    if (!fabTop) return;
    var y = window.pageYOffset || doc.documentElement.scrollTop || 0;
    fabTop.classList.toggle('show', y > 380);
  }
  if (fabTop) {
    window.addEventListener('scroll', onScroll, { passive: true });
    fabTop.addEventListener('click', function () {
      try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, 0); }
    });
    onScroll();
  }
})();

/* ══ 5) 2026-12-25 푸터 개편: 전시장 링크 공유 · 주소 복사 · 이 차 링크 복사 ══ */
(function () {
  var doc = document;
  var SHARE_URL = 'https://carjjang206.github.io/junggojjang-showroom/';
  var DETAIL_BASE = SHARE_URL + 'detail/';
  var SHARE_TITLE = '중고짱 실매물 전시장';
  var SHARE_TEXT = '중고짱 실매물 전시장 — 실사 사진·가격·성능기록부를 한눈에'; 
  var ADDR = '인천광역시 서해구 염곡로52, 206호';
  var toastEl = doc.getElementById('toast');
  var toastTimer = null;

  function footToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toastEl.classList.remove('show'); }, 2400);
  }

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
      return navigator.clipboard.writeText(text).then(
        function () { return true; },
        function () { return legacyCopy(text); }
      );
    }
    return Promise.resolve(legacyCopy(text));
  }

  function shareShowroom() {
    if (navigator.share) {
      try {
        navigator.share({ title: SHARE_TITLE, text: SHARE_TEXT, url: SHARE_URL }).catch(function (err) {
          if (err && err.name === 'AbortError') return;
          copyText(SHARE_URL).then(function (ok) {
            footToast(ok ? '🔗 전시장 링크를 복사했어요' : '주소창의 주소를 복사해 주세요');
          });
        });
        return;
      } catch (e) { /* 아래 클립보드 복사로 폴백 */ }
    }
    copyText(SHARE_URL).then(function (ok) {
      footToast(ok ? '🔗 전시장 링크를 복사했어요' : '주소창의 주소를 복사해 주세요');
    });
  }

  function copyShowroomAddr() {
    copyText(ADDR).then(function (ok) {
      footToast(ok ? '📍 주소를 복사했어요' : '주소를 길게 눌러 복사해 주세요');
    });
  }

  /* 이 차 링크 복사 — 공유 시 카톡 미리보기(차량 사진·이름)가 뜨는 detail 랜딩 주소.
     (detail 페이지는 즉시 ../?car=차량번호 로 이동해 같은 상세 시트를 연다.) */
  function carLinkOf(btn) {
    var plate = btn.getAttribute('data-copy-link') || '';
    var slug = btn.getAttribute('data-link-slug') || '';
    if (slug) return DETAIL_BASE + encodeURIComponent(slug) + '.html';
    return SHARE_URL + '?car=' + encodeURIComponent(plate);
  }

  function shareCar(btn) {
    var plate = btn.getAttribute('data-copy-link') || '';
    if (!plate) return;
    var carName = btn.getAttribute('data-car-name') || '';
    var url = carLinkOf(btn);
    var who = carName ? (carName + ' ' + plate) : '차량';
    var title = who + ' | 중고짱 실매물 전시장';
    var text = '중고짱 실매물 전시장 — ' + who + ' 실사 사진·가격·성능기록부';
    if (navigator.share) {
      try {
        navigator.share({ title: title, text: text, url: url }).catch(function (err) {
          if (err && err.name === 'AbortError') return;
          copyText(url).then(function (ok) {
            footToast(ok ? '🔗 이 차 링크를 복사했어요' : '주소창의 주소를 복사해 주세요');
          });
        });
        return;
      } catch (e) { /* 아래 클립보드 복사로 폴백 */ }
    }
    copyText(url).then(function (ok) {
      footToast(ok ? '🔗 이 차 링크를 복사했어요' : '주소창의 주소를 복사해 주세요');
    });
  }

  doc.addEventListener('click', function (ev) {
    var el = ev.target;
    var guard = 0;
    while (el && el !== doc && guard < 8) {
      if (el.getAttribute) {
        if (el.hasAttribute('data-share-showroom')) { shareShowroom(); return; }
        if (el.hasAttribute('data-copy-addr')) { copyShowroomAddr(); return; }
        if (el.hasAttribute('data-copy-link')) { shareCar(el); return; }
      }
      el = el.parentNode;
      guard++;
    }
  });
})();

/* ══ 6) 2026-12-25 차량별 딥링크(?car=차량번호) — 자동 입장·상세 시트 열기 · 주소창 동기화 ══ */
(function () {
  var doc = document;
  var box = doc.getElementById('sheetbox');
  if (!box) return;
  var toastEl = doc.getElementById('toast');
  var toastTimer = null;

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toastEl.classList.remove('show'); }, 2600);
  }

  function normPlate(s) { return String(s || '').replace(/\s+/g, '').toUpperCase(); }

  var bays = doc.querySelectorAll('.bay[data-plate]');
  var byPlate = {}, bySlug = {};
  for (var i = 0; i < bays.length; i++) {
    var p = normPlate(bays[i].getAttribute('data-plate'));
    if (p) byPlate[p] = bays[i];
    var sl = bays[i].getAttribute('data-slug');
    if (sl) bySlug[sl] = bays[i];
  }

  function readCarParam() {
    try { return (new URLSearchParams(window.location.search)).get('car') || ''; }
    catch (e) {
      var m = /[?&]car=([^&#]*)/.exec(window.location.search || '');
      if (!m) return '';
      try { return decodeURIComponent(m[1].replace(/\+/g, ' ')); } catch (e2) { return m[1]; }
    }
  }

  var canon = doc.querySelector('link[rel="canonical"]');
  var ogUrl = doc.querySelector('meta[property="og:url"]');
  var BASE_CANON = canon ? canon.getAttribute('href') : '';
  var BASE_OGURL = ogUrl ? ogUrl.getAttribute('content') : '';

  function activePlate() {
    var s = box.querySelector('.sheet.active[data-sheet]');
    return s ? s.getAttribute('data-sheet') : '';
  }

  /* 주소창: 시트 열림 → ?car=<차량번호> (replaceState), 닫힘 → ?car= 제거. canonical/og:url 도 동기화 */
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
    } catch (e) { /* file: 등에서도 조용히 무시 */ }
  }

  function onBoxChange() {
    var open = box.classList.contains('show');
    var plate = open ? activePlate() : '';
    if (open && !plate) return;
    syncUrl(plate);
  }

  if (window.MutationObserver) {
    new MutationObserver(onBoxChange).observe(box, { attributes: true, attributeFilter: ['class'] });
  } else {
    doc.addEventListener('click', function () { window.setTimeout(onBoxChange, 80); });
  }

  /* ?car=<차량번호 또는 slug> 로 들어오면 해당 관(국산/수입)으로 자동 입장 후 상세 시트를 바로 연다 */
  function openFromUrl() {
    var raw = readCarParam();
    if (!raw) return;
    var key = normPlate(raw);
    var bay = byPlate[key] || bySlug[String(raw).replace(/\s+/g, '')];
    if (!bay) {
      syncUrl('');
      showToast('🔗 해당 차량을 찾을 수 없어요 — 판매 완료되었을 수 있어요');
      return;
    }
    var hall = bay.getAttribute('data-hall') || 'kr';
    if (doc.body.getAttribute('data-screen') !== 'inside') {
      var portal = doc.querySelector('.portal[data-enter="' + hall + '"]');
      if (portal) portal.click();
    }
    bay.click();
    syncUrl(bay.getAttribute('data-plate') || '');
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', openFromUrl);
  else openFromUrl();
})();

/* ══ 7) 2026-12-27 관 전환 스위처(국산차 ↔ 수입차) — 관 안 상단 바에서 바로 전환 ══ */
(function () {
  var doc = document;
  var body = doc.body;
  var swBox = doc.getElementById('zoneSwitch');
  if (!swBox) return;
  var sws = swBox.querySelectorAll('.zsw');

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
    /* 입구의 같은 관 문을 누른 것과 동일하게 동작: 필터 초기화 · 맨 위로 · 상태 동기화 */
    var portal = doc.querySelector('.portal[data-enter="' + hall + '"]');
    if (!portal) return;
    portal.click();
    /* 차량 딥링크(?car=) 파라미터가 남아 있으면 제거 */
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

  for (var i = 0; i < sws.length; i++) {
    (function (btn) {
      btn.addEventListener('click', function (ev) {
        if (ev) ev.preventDefault();
        var hall = btn.getAttribute('data-enter');
        if (body.getAttribute('data-screen') === 'inside' && body.getAttribute('data-hall') === hall) return;
        switchHall(hall);
      });
    })(sws[i]);
  }

  if (window.MutationObserver) {
    new MutationObserver(syncZsw).observe(body, { attributes: true, attributeFilter: ['data-hall', 'data-screen'] });
  }
  syncZsw();
})();
