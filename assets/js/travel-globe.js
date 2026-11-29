/* ==========================================================================
   Touring — an interactive globe and travel journal (Beyond the Desk page)

   Data comes from _data/travel.yml, printed into the page as JSON by
   _includes/travel-globe.html. Nothing here needs editing to add a trip,
   a place or a photo.

   The journal list renders straight away; the map library (MapLibre GL,
   vendored under assets/vendor/) is fetched only when the globe nears the
   viewport. Base map: OpenFreeMap vector tiles (OpenStreetMap data), styled
   here to match the site's palette, over a Natural Earth land layer that
   keeps the globe recognisable even if the tile server is unreachable.
   ========================================================================== */
(function () {
  'use strict';

  var root = document.querySelector('[data-touring]');
  if (!root) return;

  var data;
  try { data = JSON.parse(root.querySelector('.tg-data').textContent); }
  catch (err) { return; }

  var panel   = root.querySelector('.tg-panel');
  var stage   = root.querySelector('.tg-stage');
  var mapEl   = root.querySelector('.tg-map');
  var cardEl  = root.querySelector('.tg-card');
  var logEl   = root.querySelector('[data-log]');
  var loadEl  = root.querySelector('[data-loading]');

  var mq = function (q) { return window.matchMedia && window.matchMedia(q).matches; };
  var reduceMotion = mq('(prefers-reduced-motion: reduce)');
  var noHover = mq('(hover: none)');
  var isMac = /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent);

  /* Palette — keep in step with the tokens at the top of theme.css */
  var C = {
    navy: '#051C2C', blue: '#2251FF', cyan: '#00A9F4', old: '#8296AD',
    ocean: '#BED2DF', land: '#F4F2EC', ink: '#333F48'
  };
  var FONT = {
    regular: ['Noto Sans Regular'], bold: ['Noto Sans Bold'], italic: ['Noto Sans Italic']
  };
  var TILES = 'https://tiles.openfreemap.org';

  /* ------------------------------------------------------------------------
     1. Data
     ------------------------------------------------------------------------ */
  var thisYear = new Date().getFullYear();
  var places = [], byId = {}, tripById = {};
  var kindRank = { base: 0, trip: 1, hometown: 2 };

  var trips = (data.trips || []).filter(function (t) {
    if (!t || !t.id || !t.places) return false;
    t.places = t.places.filter(function (p) {
      return p && p.id && p.coords && p.coords.length === 2 && isFinite(p.coords[0]) && isFinite(p.coords[1]);
    });
    return t.places.length > 0;
  });

  trips.forEach(function (t) {
    t.kind = t.kind || 'trip';
    t.year = t.kind === 'base' ? thisYear : (parseInt(String(t.date || ''), 10) || thisYear);
    tripById[t.id] = t;
    t.places.forEach(function (p, i) {
      p.trip = t;
      p.index = i;
      p.photos = (p.photos || []).map(function (ph) { return typeof ph === 'string' ? { src: ph } : ph; })
                                 .filter(function (ph) { return ph && ph.src; });
      byId[p.id] = p;
      places.push(p);
    });
  });

  trips.sort(function (a, b) {
    var k = kindRank[a.kind] - kindRank[b.kind];
    if (k) return k;
    return String(b.date).localeCompare(String(a.date));
  });

  // Year span for the stats and the colour ramp: every four-digit year that
  // appears in a trip's date or its display label ("2016 – 2018").
  var years = [];
  trips.forEach(function (t) {
    if (t.kind === 'hometown') return;
    (String(t.date) + ' ' + String(t.when || '')).replace(/\b(19|20)\d\d\b/g, function (y) { years.push(+y); });
  });
  var y0 = years.length ? Math.min.apply(null, years) : thisYear;
  var y1 = years.length ? Math.max.apply(null, years.concat(trips.filter(function (t) { return t.kind === 'base'; }).length ? [thisYear] : [])) : thisYear;

  /* ------------------------------------------------------------------------
     2. Helpers
     ------------------------------------------------------------------------ */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function zh(s) { return s ? '<span class="tg-zh" lang="zh-CN">' + esc(s) + '</span>' : ''; }
  function coordLabel(c) {
    var lat = c[1], lon = c[0];
    return Math.abs(lat).toFixed(2) + '° ' + (lat >= 0 ? 'N' : 'S') + ' · ' +
           Math.abs(lon).toFixed(2) + '° ' + (lon >= 0 ? 'E' : 'W');
  }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }

  // Same colour logic as the map's circle layers, for the journal dots.
  function mix(a, b, t) {
    var pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    var r = Math.round(((pa >> 16) & 255) * (1 - t) + ((pb >> 16) & 255) * t);
    var g = Math.round(((pa >> 8) & 255) * (1 - t) + ((pb >> 8) & 255) * t);
    var bl = Math.round((pa & 255) * (1 - t) + (pb & 255) * t);
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1);
  }
  function tripColor(t) {
    if (t.kind === 'hometown') return C.navy;
    if (t.kind === 'base') return C.cyan;
    return y1 > y0 ? mix(C.old, C.blue, (t.year - y0) / (y1 - y0)) : C.blue;
  }

  /* ------------------------------------------------------------------------
     3. Stats, hint, legend
     ------------------------------------------------------------------------ */
  var countries = {};
  places.forEach(function (p) { if (p.country) countries[p.country] = 1; });
  var stat = function (k, v) { var el = root.querySelector('[data-stat="' + k + '"]'); if (el) el.textContent = v; };
  stat('places', places.length);
  stat('countries', Object.keys(countries).length);
  stat('journeys', trips.filter(function (t) { return t.kind === 'trip'; }).length);
  stat('years', y0 === y1 ? String(y0) : y0 + '–' + y1);

  var hint = root.querySelector('[data-hint]');
  if (hint) hint.textContent = noHover
    ? 'Two fingers to turn and zoom · tap a pin'
    : 'Drag to turn · ' + (isMac ? '⌘' : 'Ctrl') + ' + scroll to zoom · click a pin';

  var lf = root.querySelector('[data-legend="from"]'), lt = root.querySelector('[data-legend="to"]');
  if (lf) lf.textContent = y0;
  if (lt) lt.textContent = y1;

  /* ------------------------------------------------------------------------
     4. Journal (the list under the globe)
     ------------------------------------------------------------------------ */
  function renderLog() {
    var html = '<div class="tg-log__head"><span class="tg-log__title">Journal</span>' +
               '<span class="tg-log__sub">Newest first. Pick a journey or a place to fly there.</span></div>' +
               '<ol class="tg-trips">';
    trips.forEach(function (t) {
      html += '<li class="tg-trip" data-trip-row="' + esc(t.id) + '">' +
        '<div class="tg-trip__when"><i style="background:' + tripColor(t) + '"></i>' + esc(t.when || t.date) + '</div>' +
        '<div class="tg-trip__main">' +
          '<h3 class="tg-trip__title"><button type="button" data-open-trip="' + esc(t.id) + '">' + esc(t.title) + '</button>' + zh(t.title_zh) + '</h3>' +
          (t.region ? '<p class="tg-trip__region">' + esc(t.region) + '</p>' : '') +
          '<div class="tg-chips">' +
          t.places.map(function (p) {
            return '<button type="button" class="tg-chip" data-open-place="' + esc(p.id) + '">' + esc(p.name) + zh(p.name_zh) +
                   (p.photos.length ? '<svg class="tg-chip__cam" viewBox="0 0 24 24" aria-label="has photos"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>' : '') +
                   '</button>';
          }).join('') +
          '</div>' +
        '</div>' +
        '<div class="tg-trip__count">' + plural(t.places.length, 'place') + '</div>' +
      '</li>';
    });
    logEl.innerHTML = html + '</ol>';
  }
  renderLog();

  /* ------------------------------------------------------------------------
     5. The card (trip or place), shown over the map
     ------------------------------------------------------------------------ */
  var state = { trip: null, place: null };

  function closeBtn() {
    return '<button type="button" class="tg-x" data-act="close" aria-label="Close">' +
           '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
  }

  function renderTripCard(t) {
    cardEl.innerHTML =
      '<div class="tg-card__top"><span class="tg-card__kicker">' + esc(t.when || t.date) + ' · ' + plural(t.places.length, 'place') + '</span>' + closeBtn() + '</div>' +
      '<div class="tg-card__body">' +
        '<h3 class="tg-card__title">' + esc(t.title) + zh(t.title_zh) + '</h3>' +
        (t.region ? '<p class="tg-card__region">' + esc(t.region) + '</p>' : '') +
        (t.summary ? '<p class="tg-card__note">' + esc(t.summary) + '</p>' : '') +
        '<ol class="tg-stops">' + t.places.map(function (p, i) {
          return '<li><button type="button" data-open-place="' + esc(p.id) + '">' +
                 '<b>' + (i < 9 ? '0' : '') + (i + 1) + '</b><span>' + esc(p.name) + zh(p.name_zh) + '</span>' +
                 '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button></li>';
        }).join('') + '</ol>' +
      '</div>';
  }

  function renderPlaceCard(p) {
    var t = p.trip, n = t.places.length, multi = n > 1;
    var photos = p.photos;
    var media = '';
    if (photos.length) {
      media = '<figure class="tg-card__cover"><button type="button" data-photo="0" aria-label="Open photo">' +
              '<img src="' + esc(photos[0].src) + '" alt="' + esc(photos[0].caption || p.name) + '" loading="lazy"></button>' +
              (photos[0].caption ? '<figcaption>' + esc(photos[0].caption) + '</figcaption>' : '') + '</figure>';
    }
    var thumbs = photos.length > 1
      ? '<div class="tg-thumbs">' + photos.map(function (ph, i) {
          return '<button type="button" data-photo="' + i + '" aria-label="Photo ' + (i + 1) + '"><img src="' + esc(ph.src) + '" alt="" loading="lazy"></button>';
        }).join('') + '</div>'
      : '';

    cardEl.innerHTML =
      '<div class="tg-card__top">' +
        (multi ? '<button type="button" class="tg-back" data-open-trip="' + esc(t.id) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>' + esc(t.title) + '</button>'
               : '<span class="tg-card__kicker">' + esc(t.when || t.date) + '</span>') +
        closeBtn() +
      '</div>' +
      media +
      '<div class="tg-card__body">' +
        (multi ? '<span class="tg-card__kicker">' + esc(t.when || t.date) + (p.country ? ' · ' + esc(p.country) : '') + '</span>'
               : (p.country ? '<span class="tg-card__kicker">' + esc(p.country) + '</span>' : '')) +
        '<h3 class="tg-card__title">' + esc(p.name) + zh(p.name_zh) + '</h3>' +
        (p.badge ? '<span class="tg-badge' + (p.current ? ' tg-badge--now' : '') + '">' + esc(p.badge) + '</span>' : '') +
        '<p class="tg-card__coords">' + coordLabel(p.coords) + '</p>' +
        (p.note ? '<p class="tg-card__note">' + esc(p.note) + '</p>' : '') +
        thumbs +
      '</div>' +
      '<div class="tg-card__foot">' +
        (multi ? '<div class="tg-pager">' +
            '<button type="button" data-step="-1" aria-label="Previous place"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button>' +
            '<span>' + (p.index + 1) + ' / ' + n + '</span>' +
            '<button type="button" data-step="1" aria-label="Next place"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>' +
          '</div>' : '<span></span>') +
        '<button type="button" class="tg-closer" data-act="closer">Closer look<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5M11 8.5v5M8.5 11h5"/></svg></button>' +
      '</div>';
  }

  function showCard() {
    cardEl.hidden = false;
    cardEl.scrollTop = 0;
    requestAnimationFrame(function () { cardEl.classList.add('is-open'); });
    stage.classList.add('has-card');
  }

  function closeCard() {
    cardEl.classList.remove('is-open');
    cardEl.hidden = true;
    stage.classList.remove('has-card');
    state.trip = state.place = null;
    markRow(null);
    highlight(null, null);
    setHash(null);
  }

  function markRow(id) {
    Array.prototype.forEach.call(logEl.querySelectorAll('[data-trip-row]'), function (row) {
      row.classList.toggle('is-active', row.getAttribute('data-trip-row') === id);
    });
  }

  // Room the card takes on the map: to the right on wide screens, along the
  // bottom on phones. Used to keep targets clear of it. (Map padding is never
  // set, so fitBounds and flyTo stay independent of each other.)
  function cardSpace() {
    if (cardEl.hidden) return { right: 0, bottom: 0 };
    // Read where the CSS actually put the card (beside the map or along the bottom),
    // so this can never disagree with the stylesheet's breakpoint.
    var side = cardEl.offsetTop < stage.clientHeight / 3 && cardEl.offsetWidth < stage.clientWidth * 0.75;
    if (side) return { right: cardEl.offsetWidth + 14, bottom: 0 };
    return { right: 0, bottom: Math.min(cardEl.offsetHeight + 30, stage.clientHeight * 0.66) };
  }
  function cardOffset() { var c = cardSpace(); return [-c.right / 2, -c.bottom / 2]; }
  function cardPadding(extra) {
    var c = cardSpace();
    return { top: extra, left: extra, right: extra + c.right, bottom: extra + c.bottom };
  }

  function openPlace(p, opts) {
    if (!p) return;
    opts = opts || {};
    state.place = p; state.trip = p.trip;
    renderPlaceCard(p);
    showCard();
    markRow(p.trip.id);
    setHash(p.id);
    whenReady(function () {
      stopSpin();
      highlight(p.trip.id, p.id);
      var zoom = opts.zoom || Math.max(map.getZoom(), 6.2);
      map.flyTo({ center: p.coords, zoom: zoom, offset: cardOffset(), speed: 1.1, curve: 1.5 });
    });
  }

  function openTrip(t) {
    if (!t) return;
    if (t.places.length === 1) return openPlace(t.places[0]);
    state.trip = t; state.place = null;
    renderTripCard(t);
    showCard();
    markRow(t.id);
    setHash(null);
    whenReady(function () {
      stopSpin();
      highlight(t.id, null);
      var b = new maplibregl.LngLatBounds();
      t.places.forEach(function (p) { b.extend(p.coords); });
      map.fitBounds(b, { padding: cardPadding(64), maxZoom: 8, duration: reduceMotion ? 0 : 2200 });
    });
  }

  function step(d) {
    var p = state.place; if (!p) return;
    var list = p.trip.places;
    openPlace(list[(p.index + d + list.length) % list.length]);
  }

  /* ------------------------------------------------------------------------
     6. Lightbox for photos
     ------------------------------------------------------------------------ */
  var lb = null, lbList = [], lbIndex = 0;
  function openLightbox(list, i) {
    lbList = list; lbIndex = i;
    if (!lb) {
      lb = document.createElement('div');
      lb.className = 'tg-lb';
      lb.setAttribute('role', 'dialog');
      lb.setAttribute('aria-modal', 'true');
      lb.setAttribute('aria-label', 'Photo viewer');
      lb.innerHTML =
        '<button type="button" class="tg-lb__x" data-lb="close" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
        '<button type="button" class="tg-lb__nav tg-lb__nav--prev" data-lb="-1" aria-label="Previous photo"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></button>' +
        '<figure><img alt=""><figcaption></figcaption></figure>' +
        '<button type="button" class="tg-lb__nav tg-lb__nav--next" data-lb="1" aria-label="Next photo"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button>';
      document.body.appendChild(lb);
      lb.addEventListener('click', function (e) {
        var b = e.target.closest('[data-lb]');
        if (b) { var v = b.getAttribute('data-lb'); if (v === 'close') closeLightbox(); else showPhoto(lbIndex + +v); }
        else if (e.target === lb) closeLightbox();
      });
    }
    lb.classList.toggle('is-single', list.length < 2);
    showPhoto(i);
    lb.classList.add('is-open');
    document.documentElement.classList.add('tg-noscroll');
    lb.querySelector('.tg-lb__x').focus();
  }
  function showPhoto(i) {
    lbIndex = (i + lbList.length) % lbList.length;
    var ph = lbList[lbIndex];
    var img = lb.querySelector('img');
    img.src = ph.src;
    img.alt = ph.caption || '';
    lb.querySelector('figcaption').textContent = (ph.caption || '') + (lbList.length > 1 ? '   ' + (lbIndex + 1) + ' / ' + lbList.length : '');
  }
  function closeLightbox() {
    if (!lb) return;
    lb.classList.remove('is-open');
    document.documentElement.classList.remove('tg-noscroll');
    var b = cardEl.querySelector('[data-photo]');
    if (b) b.focus({ preventScroll: true });
  }
  function lightboxOpen() { return lb && lb.classList.contains('is-open'); }

  /* ------------------------------------------------------------------------
     7. Clicks and keys (journal, card, controls share one handler)
     ------------------------------------------------------------------------ */
  root.addEventListener('click', function (e) {
    var el = e.target.closest('button');
    if (!el || !root.contains(el)) return;
    var inLog = logEl.contains(el);

    if (el.hasAttribute('data-open-place')) {
      if (inLog) scrollToPanel();
      openPlace(byId[el.getAttribute('data-open-place')]);
      if (!inLog) cardEl.focus({ preventScroll: true });
    } else if (el.hasAttribute('data-open-trip')) {
      if (inLog) scrollToPanel();
      openTrip(tripById[el.getAttribute('data-open-trip')]);
      if (!inLog) cardEl.focus({ preventScroll: true });
    } else if (el.hasAttribute('data-step')) {
      step(+el.getAttribute('data-step'));
    } else if (el.hasAttribute('data-photo')) {
      if (state.place) openLightbox(state.place.photos, +el.getAttribute('data-photo'));
    } else {
      var act = el.getAttribute('data-act');
      if (act === 'close') closeCard();
      else if (act === 'closer' && state.place) openPlace(state.place, { zoom: state.place.zoom || 10 });
      else if (act === 'zoom-in') whenReady(function () { stopSpin(); map.zoomIn(); });
      else if (act === 'zoom-out') whenReady(function () { stopSpin(); map.zoomOut(); });
      else if (act === 'reset') resetView();
      else if (act === 'fullscreen') toggleFullscreen();
    }
  });

  document.addEventListener('keydown', function (e) {
    if (lightboxOpen()) {
      if (e.key === 'Escape') closeLightbox();
      else if (e.key === 'ArrowLeft') showPhoto(lbIndex - 1);
      else if (e.key === 'ArrowRight') showPhoto(lbIndex + 1);
      return;
    }
    if (e.key === 'Escape' && !cardEl.hidden && root.contains(document.activeElement)) closeCard();
  });

  // Bring the globe into view below the fixed site nav: centred in the space that
  // is left, or top-aligned under the nav when it is taller than that space.
  function scrollToPanel() {
    var nav = document.querySelector('.site-nav');
    var top = nav ? Math.max(0, nav.getBoundingClientRect().bottom) : 0;
    var r = panel.getBoundingClientRect(), room = window.innerHeight - top;
    if (r.top >= top && r.bottom <= window.innerHeight) return;
    window.scrollTo({
      top: window.pageYOffset + r.top - top - Math.max(12, (room - r.height) / 2),
      behavior: reduceMotion ? 'auto' : 'smooth'
    });
  }

  /* Deep links: /hobbies/#touring/cairo opens Cairo */
  function setHash(id) {
    if (!window.history || !history.replaceState) return;
    var base = location.pathname + location.search;
    history.replaceState(null, '', id ? base + '#touring/' + id : base);
  }
  function placeFromHash() {
    var m = /^#touring\/([\w-]+)/.exec(location.hash || '');
    return m ? byId[m[1]] : null;
  }
  window.addEventListener('hashchange', function () {
    var p = placeFromHash();
    if (p) { scrollToPanel(); openPlace(p); }
  });
  // In-text links such as <a href="#touring/hurghada">. Handled on click as well,
  // because clicking the link whose hash is already in the URL fires no hashchange.
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#touring/"]');
    var p = a && byId[a.getAttribute('href').slice(9)];
    if (!p) return;
    e.preventDefault();
    scrollToPanel();
    openPlace(p);
  });

  /* Full screen (where the browser allows it for an element) */
  var fsBtn = root.querySelector('[data-act="fullscreen"]');
  if (fsBtn && panel.requestFullscreen && document.fullscreenEnabled) fsBtn.hidden = false;
  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else panel.requestFullscreen().catch(function () {});
  }
  document.addEventListener('fullscreenchange', function () {
    var on = document.fullscreenElement === panel;
    panel.classList.toggle('is-full', on);
    if (map && map.cooperativeGestures) { if (on) map.cooperativeGestures.disable(); else map.cooperativeGestures.enable(); }
  });

  /* ------------------------------------------------------------------------
     8. The globe
     ------------------------------------------------------------------------ */
  var map = null, mapReady = false, loading = false, queue = [], visible = true;

  function whenReady(fn) {
    if (mapReady) fn();
    else { queue.push(fn); ensureMap(); }
  }

  function ensureMap() {
    if (loading) return;
    loading = true;
    if (window.maplibregl) return initMap();
    var pending = 2;
    var done = function () { if (--pending === 0) initMap(); };
    var css = document.createElement('link');
    css.rel = 'stylesheet'; css.href = root.getAttribute('data-css');
    css.onload = css.onerror = done;
    document.head.appendChild(css);
    var js = document.createElement('script');
    js.src = root.getAttribute('data-lib'); js.async = true;
    js.onload = done;
    js.onerror = failMap;
    document.head.appendChild(js);
  }

  function failMap() {
    stage.classList.add('is-failed');
    if (loadEl) loadEl.innerHTML = 'The globe can’t be drawn in this browser. Every place is listed in the journal below.';
  }

  function homeView() {
    var w = mapEl.clientWidth || 800, h = mapEl.clientHeight || 520;
    var d = Math.min(w, h) * (w < 640 ? 0.86 : 0.8), lat = 24;
    // On the globe the disc's radius is worldSize / 2π, scaled by cos(latitude of the centre).
    return { center: [92, lat], zoom: Math.log(d * Math.PI / (512 * Math.cos(lat * Math.PI / 180))) / Math.LN2 };
  }

  function placesGeoJSON() {
    return {
      type: 'FeatureCollection',
      features: places.map(function (p) {
        return {
          type: 'Feature',
          properties: { id: p.id, name: p.name, trip: p.trip.id, kind: p.trip.kind, year: p.trip.year, current: !!p.current },
          geometry: { type: 'Point', coordinates: [+p.coords[0], +p.coords[1]] }
        };
      })
    };
  }

  function dotColor() {
    var ramp = y1 > y0 ? ['interpolate-lab', ['linear'], ['get', 'year'], y0, C.old, y1, C.blue] : C.blue;
    return ['case',
      ['==', ['get', 'kind'], 'hometown'], C.navy,
      ['boolean', ['get', 'current'], false], C.cyan,
      ramp];
  }

  function buildStyle() {
    var name = ['coalesce', ['get', 'name:en'], ['get', 'name_en'], ['get', 'name_int'], ['get', 'name']];
    var z = ['zoom'];
    var lin = function () { return ['interpolate', ['linear'], z].concat([].slice.call(arguments)); };
    var exp = function () { return ['interpolate', ['exponential', 1.5], z].concat([].slice.call(arguments)); };
    var cls = function (list) { return ['match', ['get', 'class'], list, true, false]; };
    var noTunnel = ['!=', ['get', 'brunnel'], 'tunnel'];
    var notCluster = ['!', ['has', 'point_count']];
    var isCluster = ['has', 'point_count'];
    var waterLabel = function (id, classes, minzoom, size) {
      return { id: id, type: 'symbol', source: 'omt', 'source-layer': 'water_name', minzoom: minzoom,
        filter: ['all', ['==', ['geometry-type'], 'Point'], cls(classes)],
        layout: { 'text-field': name, 'text-font': FONT.italic, 'text-size': size,
                  'text-letter-spacing': .22, 'text-max-width': 6, 'text-transform': 'uppercase' },
        paint: { 'text-color': '#6B8BA4', 'text-halo-color': 'rgba(190,210,223,.6)', 'text-halo-width': .8 } };
    };
    var placeLabel = function (id, classes, minzoom, size, color) {
      return { id: id, type: 'symbol', source: 'omt', 'source-layer': 'place', minzoom: minzoom,
        filter: cls(classes),
        layout: { 'text-field': name, 'text-font': FONT.regular, 'text-size': size,
                  'text-max-width': 8, 'symbol-sort-key': ['get', 'rank'] },
        paint: { 'text-color': color, 'text-halo-color': 'rgba(255,255,255,.85)', 'text-halo-width': 1.2 } };
    };

    return {
      version: 8,
      projection: { type: 'globe' },
      glyphs: TILES + '/fonts/{fontstack}/{range}.pbf',
      sources: {
        omt: { type: 'vector', url: TILES + '/planet' },
        relief: {
          type: 'raster', tileSize: 256, maxzoom: 6,
          tiles: [TILES + '/natural_earth/ne2sr/{z}/{x}/{y}.png'],
          attribution: '<a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener">Natural Earth</a>'
        },
        land: { type: 'geojson', data: root.getAttribute('data-land'), maxzoom: 4 },
        places: { type: 'geojson', data: placesGeoJSON(), cluster: true, clusterRadius: 38, clusterMaxZoom: 5 }
      },
      layers: [
        // Below zoom 3 the sea is the background and Natural Earth supplies the
        // land, so the globe still reads if the vector tiles fail to load.
        { id: 'bg', type: 'background', paint: { 'background-color': ['step', z, C.ocean, 3, C.land] } },
        { id: 'land-ne', type: 'fill', source: 'land', maxzoom: 3, paint: { 'fill-color': C.land } },
        { id: 'relief', type: 'raster', source: 'relief', maxzoom: 7.5,
          paint: { 'raster-opacity': lin(0, .5, 4, .42, 7, 0), 'raster-saturation': -.45, 'raster-contrast': -.08,
                   'raster-brightness-min': .18, 'raster-fade-duration': 200 } },

        { id: 'ice', type: 'fill', source: 'omt', 'source-layer': 'landcover',
          filter: cls(['ice', 'glacier']), paint: { 'fill-color': '#FFFFFF', 'fill-opacity': .75 } },
        { id: 'wood', type: 'fill', source: 'omt', 'source-layer': 'landcover', minzoom: 6,
          filter: cls(['wood', 'forest']), paint: { 'fill-color': '#DCE5D2', 'fill-opacity': lin(6, 0, 9, .55) } },
        { id: 'grass', type: 'fill', source: 'omt', 'source-layer': 'landcover', minzoom: 7,
          filter: cls(['grass', 'farmland', 'wetland']), paint: { 'fill-color': '#E6EBD9', 'fill-opacity': lin(7, 0, 10, .45) } },
        { id: 'sand', type: 'fill', source: 'omt', 'source-layer': 'landcover', minzoom: 6,
          filter: cls(['sand']), paint: { 'fill-color': '#EEE5CF', 'fill-opacity': .6 } },
        { id: 'park', type: 'fill', source: 'omt', 'source-layer': 'park', minzoom: 8,
          paint: { 'fill-color': '#DCE7D2', 'fill-opacity': lin(8, 0, 11, .5) } },
        { id: 'urban', type: 'fill', source: 'omt', 'source-layer': 'landuse', minzoom: 8,
          filter: cls(['residential', 'suburb', 'neighbourhood', 'commercial', 'industrial', 'retail']),
          paint: { 'fill-color': '#EAE6DD', 'fill-opacity': lin(8, 0, 11, .8) } },

        { id: 'water', type: 'fill', source: 'omt', 'source-layer': 'water', filter: noTunnel,
          paint: { 'fill-color': C.ocean } },
        { id: 'river', type: 'line', source: 'omt', 'source-layer': 'waterway', minzoom: 6,
          filter: ['all', cls(['river', 'canal']), noTunnel],
          paint: { 'line-color': C.ocean, 'line-width': exp(6, .5, 10, 1.4, 15, 4) } },
        { id: 'stream', type: 'line', source: 'omt', 'source-layer': 'waterway', minzoom: 12,
          filter: ['all', cls(['stream']), noTunnel], paint: { 'line-color': C.ocean, 'line-width': .8 } },

        { id: 'building', type: 'fill', source: 'omt', 'source-layer': 'building', minzoom: 14,
          paint: { 'fill-color': '#E4DFD5', 'fill-outline-color': '#D9D3C7' } },

        { id: 'road-minor', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 12,
          filter: cls(['minor', 'service', 'tertiary']),
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: { 'line-color': '#FFFFFF', 'line-width': exp(12, .8, 16, 5) } },
        { id: 'road-major-case', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 9,
          filter: cls(['motorway', 'trunk', 'primary', 'secondary']),
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: { 'line-color': '#DCD5C8', 'line-width': exp(9, 1.6, 16, 11) } },
        { id: 'road-primary', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 8,
          filter: cls(['primary', 'secondary']),
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: { 'line-color': ['step', z, '#DDD7CB', 9, '#FFFFFF'], 'line-width': exp(8, .5, 16, 7.5) } },
        { id: 'road-major', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 5,
          filter: cls(['motorway', 'trunk']),
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: { 'line-color': ['step', z, '#D8D1C4', 9, '#FFFFFF'], 'line-width': exp(5, .35, 9, .9, 16, 8.5) } },
        { id: 'rail', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 10,
          filter: cls(['rail']), paint: { 'line-color': '#CFC8BA', 'line-width': lin(10, .6, 16, 1.6), 'line-dasharray': [4, 3] } },

        { id: 'border-state', type: 'line', source: 'omt', 'source-layer': 'boundary', minzoom: 4,
          filter: ['all', ['==', ['get', 'admin_level'], 4], ['!=', ['get', 'maritime'], 1]],
          layout: { 'line-join': 'round' },
          paint: { 'line-color': '#B7C0C8', 'line-width': lin(4, .5, 10, 1.1), 'line-dasharray': [3, 2] } },
        { id: 'border-country', type: 'line', source: 'omt', 'source-layer': 'boundary',
          filter: ['all', ['==', ['get', 'admin_level'], 2], ['!=', ['get', 'maritime'], 1], ['!=', ['get', 'disputed'], 1]],
          layout: { 'line-join': 'round' },
          paint: { 'line-color': '#97A3AE', 'line-width': lin(1, .45, 5, .9, 10, 1.6) } },

        waterLabel('label-ocean', ['ocean'], 0, lin(1, 10, 5, 13)),
        waterLabel('label-sea', ['sea', 'bay'], 3.5, lin(3.5, 10, 7, 12)),
        waterLabel('label-lake', ['lake'], 7, 11.5),
        { id: 'label-country', type: 'symbol', source: 'omt', 'source-layer': 'place', minzoom: 2.4, maxzoom: 7,
          filter: cls(['country']),
          layout: { 'text-field': name, 'text-font': FONT.bold, 'text-size': lin(2.4, 9.5, 6, 12.5),
                    'text-transform': 'uppercase', 'text-letter-spacing': .16, 'text-max-width': 7,
                    'symbol-sort-key': ['get', 'rank'] },
          paint: { 'text-color': '#748390', 'text-halo-color': C.land, 'text-halo-width': 1.2 } },
        { id: 'label-state', type: 'symbol', source: 'omt', 'source-layer': 'place', minzoom: 5, maxzoom: 9,
          filter: cls(['state']),
          layout: { 'text-field': name, 'text-font': FONT.regular, 'text-size': lin(5, 9.5, 8, 11),
                    'text-transform': 'uppercase', 'text-letter-spacing': .12, 'text-max-width': 8 },
          paint: { 'text-color': '#A0AAB3', 'text-halo-color': C.land, 'text-halo-width': 1 } },
        placeLabel('label-village', ['village', 'suburb'], 11, lin(11, 10.5, 15, 12.5), '#6C7883'),
        placeLabel('label-town', ['town'], 8, lin(8, 10.5, 12, 13), '#5E6B76'),
        placeLabel('label-city', ['city'], 3.5, lin(4, 10, 8, 12.5, 12, 14.5), '#4E5B66'),

        // My places
        { id: 'cl-halo', type: 'circle', source: 'places', filter: isCluster,
          paint: { 'circle-color': C.blue, 'circle-opacity': .2,
                   'circle-radius': ['step', ['get', 'point_count'], 17, 4, 20, 10, 24] } },
        { id: 'cl', type: 'circle', source: 'places', filter: isCluster,
          paint: { 'circle-color': C.navy, 'circle-stroke-color': '#FFFFFF', 'circle-stroke-width': 1.8,
                   'circle-radius': ['step', ['get', 'point_count'], 11.5, 4, 14, 10, 17] } },
        { id: 'pl-halo', type: 'circle', source: 'places', filter: notCluster,
          paint: { 'circle-color': dotColor(), 'circle-opacity': .2, 'circle-radius': lin(1, 9, 8, 13) } },
        { id: 'pl-dot', type: 'circle', source: 'places', filter: notCluster,
          paint: { 'circle-color': dotColor(), 'circle-stroke-color': '#FFFFFF', 'circle-stroke-width': 1.8,
                   'circle-radius': lin(1, 4.6, 8, 6.4) } },
        { id: 'pl-selected', type: 'circle', source: 'places', filter: ['==', ['get', 'id'], ''],
          paint: { 'circle-color': 'rgba(0,0,0,0)', 'circle-stroke-color': C.navy, 'circle-stroke-width': 2,
                   'circle-radius': lin(1, 11, 8, 14.5) } },
        { id: 'pl-label', type: 'symbol', source: 'places', filter: notCluster,
          layout: {
            'icon-image': 'tg-blank', 'icon-allow-overlap': true, 'icon-size': 1,
            'text-field': ['get', 'name'], 'text-font': FONT.bold, 'text-size': lin(1, 11, 8, 13),
            'text-variable-anchor': ['left', 'right', 'top', 'bottom'], 'text-radial-offset': .95,
            'text-justify': 'auto', 'text-optional': true, 'text-padding': 3, 'text-max-width': 9,
            'symbol-sort-key': ['case', ['boolean', ['get', 'current'], false], 0, 1]
          },
          paint: { 'text-color': C.navy, 'text-halo-color': 'rgba(255,255,255,.92)', 'text-halo-width': 1.6, 'text-halo-blur': .4 } },
        { id: 'cl-count', type: 'symbol', source: 'places', filter: isCluster,
          layout: { 'icon-image': 'tg-blank', 'icon-size': 1.9, 'icon-allow-overlap': true,
                    'text-field': ['get', 'point_count_abbreviated'], 'text-font': FONT.bold, 'text-size': 11.5,
                    'text-allow-overlap': true },
          paint: { 'text-color': '#FFFFFF' } }
      ]
    };
  }

  function highlight(tripId, placeId) {
    if (!mapReady) return;
    var on = function (hi, lo) { return tripId ? ['case', ['==', ['get', 'trip'], tripId], hi, lo] : hi; };
    map.setPaintProperty('pl-dot', 'circle-opacity', on(1, .4));
    map.setPaintProperty('pl-dot', 'circle-stroke-opacity', on(1, .4));
    map.setPaintProperty('pl-halo', 'circle-opacity', on(.2, .06));
    map.setPaintProperty('pl-label', 'text-opacity', on(1, .45));
    map.setFilter('pl-selected', ['==', ['get', 'id'], placeId || '']);
  }

  /* Idle spin: a slow eastward turn until someone touches the globe */
  var spinning = false;
  function startSpin() { if (reduceMotion) return; spinning = true; spinStep(); }
  function stopSpin() { spinning = false; }
  function spinStep() {
    if (!spinning || !mapReady || !visible || document.hidden || map.getZoom() > 3) return;
    var c = map.getCenter();
    c.lng -= 3;
    map.easeTo({ center: c, duration: 1000, easing: function (t) { return t; } });
  }

  /* Rim glow behind the globe and soft sphere shading over it. MapLibre's own
     atmosphere hazes the whole disc on a light base map, so these are DOM
     layers that follow the globe's outline instead. */
  var fxGlow = null, fxShade = null, fxQueued = false;
  function globeDisc() {
    var c = map.getCenter(), p0 = map.project(c), r = 0;
    var lat = c.lat * Math.PI / 180, lon = c.lng * Math.PI / 180;
    for (var d = 50; d <= 90; d += 1.25) {           // walk east along a great circle;
      var dr = d * Math.PI / 180;                     // the limb is where the projected
      var lat2 = Math.asin(Math.sin(lat) * Math.cos(dr));   // distance stops growing
      var lon2 = lon + Math.atan2(Math.sin(dr) * Math.cos(lat), Math.cos(dr) - Math.sin(lat) * Math.sin(lat2));
      var p = map.project([lon2 * 180 / Math.PI, lat2 * 180 / Math.PI]);
      r = Math.max(r, Math.sqrt((p.x - p0.x) * (p.x - p0.x) + (p.y - p0.y) * (p.y - p0.y)));
    }
    return { x: p0.x, y: p0.y, r: r };
  }
  function placeFx() {
    fxQueued = false;
    var z = map.getZoom(), o = z < 2.6 ? 1 : Math.max(0, 1 - (z - 2.6) / 1.2);
    [fxGlow, fxShade].forEach(function (el) { el.style.opacity = o; el.style.display = o ? '' : 'none'; });
    if (!o) return;
    var g = globeDisc();
    [fxGlow, fxShade].forEach(function (el) {
      el.style.left = (g.x - g.r) + 'px'; el.style.top = (g.y - g.r) + 'px';
      el.style.width = el.style.height = (2 * g.r) + 'px';
    });
  }
  function queueFx() { if (!fxQueued) { fxQueued = true; requestAnimationFrame(placeFx); } }
  function addGlobeFx() {
    var box = map.getCanvasContainer(), canvas = map.getCanvas();
    fxGlow = document.createElement('div'); fxGlow.className = 'tg-fx tg-fx--glow';
    fxShade = document.createElement('div'); fxShade.className = 'tg-fx tg-fx--shade';
    box.insertBefore(fxGlow, canvas);
    box.insertBefore(fxShade, canvas.nextSibling);
    map.on('move', queueFx);
    map.on('resize', queueFx);
    placeFx();
  }

  function resetView() {
    closeCard();
    whenReady(function () {
      var v = homeView();
      spinning = !reduceMotion;
      map.flyTo({ center: [map.getCenter().lng, v.center[1]], zoom: v.zoom, speed: 1.4 });
    });
  }

  function initMap() {
    if (!window.maplibregl) return failMap();
    var v = homeView();
    try {
      map = new maplibregl.Map({
        container: mapEl,
        style: buildStyle(),
        center: v.center,
        zoom: v.zoom,
        minZoom: Math.max(0, v.zoom - .6),
        maxZoom: 16,
        attributionControl: false,
        cooperativeGestures: true,
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
        maxPitch: 0,
        locale: {
          'CooperativeGesturesHandler.WindowsHelpText': 'Use Ctrl + scroll to zoom the globe',
          'CooperativeGesturesHandler.MacHelpText': 'Use ⌘ + scroll to zoom the globe',
          'CooperativeGesturesHandler.MobileHelpText': 'Use two fingers to move the globe'
        }
      });
    } catch (err) {
      return failMap();
    }
    window.__touringMap = map;   // handy for poking at it from the console
    map.touchZoomRotate.disableRotation();
    map.keyboard.disableRotation && map.keyboard.disableRotation();
    map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right');

    // A transparent icon: it sits on every pin so the base map's own labels
    // keep clear of them.
    map.on('styleimagemissing', function (e) {
      if (e.id === 'tg-blank' && !map.hasImage('tg-blank')) map.addImage('tg-blank', { width: 16, height: 16, data: new Uint8Array(16 * 16 * 4) });
    });

    map.on('load', function () {
      mapReady = true;
      stage.classList.add('is-ready');
      addGlobeFx();
      places.filter(function (p) { return p.current; }).forEach(function (p) {
        var el = document.createElement('span');
        el.className = 'tg-pulse';
        new maplibregl.Marker({ element: el, anchor: 'center', opacityWhenCovered: '0' }).setLngLat(p.coords).addTo(map);
      });
      highlight(state.trip && state.trip.id, state.place && state.place.id);
      var q = queue; queue = [];
      if (!q.length) startSpin();
      q.forEach(function (fn) { fn(); });
    });

    map.on('moveend', spinStep);
    map.on('mousedown', stopSpin);
    map.on('touchstart', stopSpin);
    map.on('zoomstart', function (e) { if (e.originalEvent) stopSpin(); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) spinStep(); });

    var src = function () { return map.getSource('places'); };

    map.on('click', 'pl-halo', function (e) {
      var f = e.features && e.features[0];
      if (f) { openPlace(byId[f.properties.id]); }
    });
    map.on('click', 'cl', function (e) {
      var f = e.features && e.features[0];
      if (!f) return;
      stopSpin();
      Promise.resolve(src().getClusterExpansionZoom(f.properties.cluster_id)).then(function (zoom) {
        map.easeTo({ center: f.geometry.coordinates, zoom: Math.min(Math.max(zoom, 6) + .2, 9), duration: reduceMotion ? 0 : 900 });
      });
    });

    // Hover tooltips (mouse only)
    var tip = new maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 14, className: 'tg-tip', maxWidth: '260px' });
    var tipKey = null;
    var hideTip = function () { tip.remove(); tipKey = null; map.getCanvas().style.cursor = ''; };
    if (!noHover) {
      map.on('mousemove', 'pl-halo', function (e) {
        var f = e.features[0], p = byId[f.properties.id];
        map.getCanvas().style.cursor = 'pointer';
        if (!p || tipKey === p.id) return;
        tipKey = p.id;
        tip.setLngLat(p.coords)
           .setHTML('<strong>' + esc(p.name) + '</strong>' + zh(p.name_zh) + '<span>' + esc(p.trip.when || '') + (p.country ? ' · ' + esc(p.country) : '') + '</span>')
           .addTo(map);
      });
      map.on('mouseleave', 'pl-halo', hideTip);
      map.on('mousemove', 'cl', function (e) {
        var f = e.features[0], key = 'c' + f.properties.cluster_id;
        map.getCanvas().style.cursor = 'pointer';
        if (tipKey === key) return;
        tipKey = key;
        Promise.resolve(src().getClusterLeaves(f.properties.cluster_id, 50, 0)).then(function (leaves) {
          if (tipKey !== key) return;
          var names = leaves.map(function (l) { return l.properties.name; });
          var shown = names.slice(0, 6).join(' · ') + (names.length > 6 ? ' · and ' + (names.length - 6) + ' more' : '');
          tip.setLngLat(f.geometry.coordinates)
             .setHTML('<strong>' + plural(names.length, 'place') + '</strong><span>' + esc(shown) + '</span><em>Click to zoom in</em>')
             .addTo(map);
        });
      });
      map.on('mouseleave', 'cl', hideTip);
      map.on('movestart', function (e) { if (e.originalEvent) hideTip(); });
    }
  }

  // Load the globe when it nears the viewport; pause the spin when it leaves.
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        visible = en.isIntersecting;
        if (visible) { ensureMap(); spinStep(); }
      });
    }, { rootMargin: '300px 0px' }).observe(stage);
  } else {
    ensureMap();
  }

  var first = placeFromHash();
  if (first) {
    setTimeout(scrollToPanel, 60);
    openPlace(first);
    // Photos above the globe can still be arriving and push it down; line it up
    // again once the page has loaded, unless the visitor has started scrolling.
    var moved = false, mark = function () { moved = true; };
    ['wheel', 'touchmove', 'keydown'].forEach(function (ev) { window.addEventListener(ev, mark, { passive: true, once: true }); });
    window.addEventListener('load', function () { if (!moved && placeFromHash() === first) scrollToPanel(); });
  }
})();
