/* HackerKernel — home page interactions */
(function () {
  'use strict';

  /* ---------- Generic step slider ---------- */
  function slider(trackId, prevSel, nextSel, step, perView) {
    var track = document.getElementById(trackId);
    if (!track) return;

    var prev = document.querySelector(prevSel);
    var next = document.querySelector(nextSel);
    var viewport = track.parentNode;
    var index = 0;

    /* how many steps until the last card is fully in view: measured, since
       fewer than perView cards fit on a narrower screen */
    function maxIndex() {
      var over = track.scrollWidth - viewport.clientWidth;
      if (!(over > 0)) return Math.max(0, track.children.length - perView);
      return Math.max(0, Math.min(track.children.length - 1, Math.ceil(over / step)));
    }

    /* a stacked layout (the phone sheet) pins transform:none !important */
    function stacked() {
      return getComputedStyle(track).flexDirection === 'column';
    }

    /* the last step stops with the last card on the viewport's edge instead
       of a full step past it */
    function offset(i) {
      var over = track.scrollWidth - viewport.clientWidth;
      var x = i * step;
      return over > 0 ? Math.min(x, over) : x;
    }

    function render() {
      track.style.transform = 'translateX(' + (-offset(index)) + 'px)';
    }

    if (prev) prev.addEventListener('click', function () {
      var max = maxIndex();
      index = index > 0 ? index - 1 : max;
      render();
    });

    if (next) next.addEventListener('click', function () {
      var max = maxIndex();
      index = index < max ? index + 1 : 0;
      render();
    });

    /* drag / swipe: the track follows the pointer, then settles on the
       nearest card; a drag of more than a few px swallows the click that
       follows, so letting go over a card does not open it */
    var startX = 0, startY = 0, dx = 0, dragging = false, moved = false, pid = null;

    /* the cards are links: left alone, the browser starts its own
       drag-the-link gesture and cancels the pointer a few px in */
    Array.prototype.forEach.call(track.querySelectorAll('img, a'), function (el) {
      el.setAttribute('draggable', 'false');
    });
    track.addEventListener('dragstart', function (e) { e.preventDefault(); });

    track.addEventListener('pointerdown', function (e) {
      if (stacked() || (e.pointerType === 'mouse' && e.button !== 0)) return;
      dragging = true; moved = false; dx = 0; pid = e.pointerId;
      startX = e.clientX; startY = e.clientY;
    });

    track.addEventListener('pointermove', function (e) {
      if (!dragging || e.pointerId !== pid) return;
      dx = e.clientX - startX;
      var dy = e.clientY - startY;
      if (!moved) {
        if (Math.abs(dx) < 6) return;
        /* a mostly vertical touch is a page scroll, not a swipe */
        if (Math.abs(dy) > Math.abs(dx)) { dragging = false; return; }
        moved = true;
        track.classList.add('is-dragging');
        try { track.setPointerCapture(pid); } catch (err) {}
      }
      var max = maxIndex();
      var x = -offset(index) + dx;
      var lo = -offset(max);
      /* rubber-band past either end */
      if (x > 0) x = x / 3;
      if (x < lo) x = lo + (x - lo) / 3;
      track.style.transform = 'translateX(' + x + 'px)';
    });

    function release(e) {
      if (!dragging || (e && e.pointerId !== pid)) return;
      dragging = false;
      track.classList.remove('is-dragging');
      if (!moved) return;
      var max = maxIndex();
      var shift = Math.round(-dx / step);
      if (shift === 0 && Math.abs(dx) > step * 0.2) shift = dx < 0 ? 1 : -1;
      index = Math.max(0, Math.min(max, index + shift));
      render();
    }

    track.addEventListener('pointerup', release);
    track.addEventListener('pointercancel', release);

    track.addEventListener('click', function (e) {
      if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; }
    }, true);

    /* keep the position valid when the screen size changes */
    window.addEventListener('resize', function () {
      var max = maxIndex();
      if (index > max) { index = max; render(); }
    });
  }

  slider('ind-track', '#ind-prev', '#ind-next', 244, 4);

  /* ---------- Services: plain tabs ----------
     The WAI-ARIA tabs pattern, vertical: one tab in the tab order at a time,
     arrow keys and Home/End move between tabs and show their panel, and the
     inactive panels are inert so their links drop out of the tab order. A
     mouse also switches groups by resting on a tab for a moment; the short
     delay stops a pointer crossing the list from flicking through every
     panel on its way. The previous fold-left card rail is kept in
     backup/services-section-v1/services.js. */
  var svx = document.querySelector('[data-svx]');

  if (svx) {
    var svxTabs = Array.prototype.slice.call(svx.querySelectorAll('[role="tab"]'));
    var svxPanels = svxTabs.map(function (tab) {
      return document.getElementById(tab.getAttribute('aria-controls'));
    });
    var svxFine = window.matchMedia('(hover: hover) and (pointer: fine)');
    /* at 1024 and below the stylesheet turns the tabs into an accordion */
    var svxStacked = window.matchMedia('(max-width: 1024px)');
    var svxTimer = 0;

    var svxShow = function (i, focus) {
      /* stacked, the panel closing above the tapped row would pull that row
         up the screen; measure it before and after and scroll the
         difference back, so the row stays under the finger */
      var tab = svxTabs[i];
      var before = svxStacked.matches ? tab.getBoundingClientRect().top : 0;

      for (var k = 0; k < svxTabs.length; k++) {
        var on = k === i;
        svxTabs[k].classList.toggle('is-active', on);
        svxTabs[k].setAttribute('aria-selected', on ? 'true' : 'false');
        svxTabs[k].tabIndex = on ? 0 : -1;
        if (!svxPanels[k]) continue;
        svxPanels[k].classList.toggle('is-active', on);
        if (on) svxPanels[k].removeAttribute('inert');
        else svxPanels[k].setAttribute('inert', '');
      }

      if (svxStacked.matches) {
        var shift = tab.getBoundingClientRect().top - before;
        if (shift) window.scrollBy(0, shift);
      }

      if (focus) tab.focus({ preventScroll: svxStacked.matches });
    };

    svxTabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () {
        clearTimeout(svxTimer);
        svxShow(i);
      });

      tab.addEventListener('pointerenter', function (e) {
        /* hovering to open only side by side: stacked, it would reflow
           the list under a moving pointer */
        if (e.pointerType !== 'mouse' || !svxFine.matches || svxStacked.matches) return;
        clearTimeout(svxTimer);
        svxTimer = setTimeout(function () { svxShow(i); }, 120);
      });

      tab.addEventListener('pointerleave', function () { clearTimeout(svxTimer); });

      tab.addEventListener('keydown', function (e) {
        var n = svxTabs.length;
        var to = -1;
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') to = (i + 1) % n;
        else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') to = (i - 1 + n) % n;
        else if (e.key === 'Home') to = 0;
        else if (e.key === 'End') to = n - 1;
        if (to < 0) return;
        e.preventDefault();
        svxShow(to, true);
      });
    });

    svxShow(0);
  }

  /* ---------- Marquee rows: stamp out copies for a seamless loop ----------
     A pass is one authored set of cards plus the gap that trails the last one
     — translate by exactly that and the copy behind lands where the original
     started, so the seam never shows. The rows are seeded at different offsets
     and hold different numbers of cards, so the two passes are different
     lengths and the rows drift out of step instead of marching as a grid. */
  Array.prototype.forEach.call(document.querySelectorAll('[data-marquee]'), function (row) {
    var cards = Array.prototype.slice.call(row.children);
    if (!cards.length) return;

    /* every copy of a card answers to the same slot number, so when the wall
       shuffles a slot all of its copies change together and the loop stays
       seamless */
    for (var s = 0; s < cards.length; s++) cards[s].setAttribute('data-slot', s);

    var gap = parseFloat(getComputedStyle(row).columnGap) || 0;
    var pass = row.getBoundingClientRect().width + gap;
    if (!pass) return;

    /* enough width to stay covered at either end of the travel, whatever the
       row's seeded offset — the widest seed in the design is 390px */
    var view = row.parentNode.getBoundingClientRect().width;
    var need = view + pass + 400;

    while (row.getBoundingClientRect().width < need) {
      var copy = document.createDocumentFragment();
      for (var i = 0; i < cards.length; i++) copy.appendChild(cards[i].cloneNode(true));
      row.appendChild(copy);
    }

    row.style.setProperty('--marq-pass', pass + 'px');
  });

  /* ---------- Testimonial wall: drifting shuffle ----------
     The rows drift on their own (CSS). On top of that, every couple of seconds
     a visible slot swaps to a different testimonial: the old face fades out
     while the new one fades in on a card that lifts over its neighbours and
     settles back. Swaps overlap, so the wall reads as a live shuffle rather
     than a strip of fixed cards sliding past.

     Only real reviews, from LinkedIn recommendations and the Clutch profile,
     word for word (Homepage copy v4, section 8). Clutch publishes its own
     summary of each review, so those carry the tag "Clutch review". The
     order is the doc's: the first six open row 1, the last five row 2.
     There are no photos yet, so each card shows the reviewer's initials.
     The LinkedIn tag stays a plain label until the recommendations page URL
     is supplied; the Clutch tag links to the profile. */
  var CLUTCH = 'https://clutch.co/profile/hackerkernel#reviews';
  var REVIEW_POOL = [
    /* row 1 */
    { who: 'iqbal', name: 'Iqbal Khan', role: 'CEO, Adam Impex', src: 'linkedin', tone: 'blue',
      quote: 'I had the pleasure of working with Mr. Hussain Safi on a couple of projects and found him extremely professional, humble, and genuinely kind.' },
    { who: 'carter', name: 'Carter Calhoun', role: 'Director of Development, El Nido Family Centers, USA', src: 'linkedin', tone: 'green',
      quote: 'With HackerKernel, Husain leads a tremendous talent pool, and is capable of implementing complex projects with attention to detail and adherence to budgets.' },
    { who: 'ajmi', name: 'Ajmi Ouerchfani', role: 'CEO, DOCNET, Tunisia', src: 'clutch', tone: 'yellow',
      quote: 'HackerKernel delivered a seamless QR code login system and an engaging post-like feature that enhanced user interaction.' },
    { who: 'richard', name: 'Richard Schober', role: 'Founder &amp; Owner, DFW Strong Roofing, USA', src: 'linkedin', tone: 'blue',
      quote: 'I&rsquo;ve worked with Husain for over two years on multiple mobile and web application development projects, and he has consistently delivered high-quality, scalable solutions.' },
    { who: 'steve', name: 'Steve Stone, SIOR', role: 'Commercial Real Estate, USA', src: 'linkedin', tone: 'green',
      quote: 'Husain has been excellent to work with on an evolving and expanding project we started about a year ago.' },
    { who: 'sailesh', name: 'Dr Saileshkumar B Khandelwal', role: '', src: 'linkedin', tone: 'yellow',
      quote: 'Cool dude for the service front !! Hardworking and dedicated !!' },

    /* row 2 */
    { who: 'steve', name: 'Steve Stone, SIOR', role: 'Commercial Real Estate, USA', src: 'linkedin', tone: 'green',
      quote: 'He and his team have been responsive and diligent, often times working later in the day to meet deadlines. I&rsquo;m looking forward to our final product!' },
    { who: 'afzal', name: 'Afzal Khan', role: 'CEO, Loby Technologies, India', src: 'clutch', tone: 'blue',
      quote: 'To the client&rsquo;s delight, the app was completed ahead of schedule &mdash; HackerKernel completed the app within three months.' },
    { who: 'abhishek', name: 'Dr. Abhishek Pareek', role: '', src: 'linkedin', tone: 'yellow',
      quote: 'Husain is a hardworking developer and a wonderful person to work with. He takes good care of his customers requirements and adds value to what is expected.' },
    { who: 'carter', name: 'Carter Calhoun', role: 'CEO, Give River, Los Angeles', src: 'clutch', tone: 'green',
      quote: 'The company described the HackerKernel team&rsquo;s project management as exceptional. The vendor was always responsive, communicative, interested, and engaged.' },
    { who: 'iqbal', name: 'Iqbal Khan', role: 'CEO, Adam Impex', src: 'linkedin', tone: 'blue',
      quote: 'His dedication and commitment were truly impressive. He is an incredible person, and I highly recommend him.' }
  ];
  var REVIEW_ROW_START = [0, 6];   /* where each row's authored run begins */

  var REVIEW_SETTLE = 640;      /* old face out, new face in, plus a little slack */
  var REVIEW_GAP_MIN = 5000;    /* a swap somewhere every 5–8s: slow enough to read */
  var REVIEW_GAP_MAX = 8000;

  /* '' on root pages, '../../' on pages in sub-folders (see menu.js) */
  var reviewTag = document.querySelector('script[src$="Script.js"]');
  var REVIEW_ROOT = reviewTag ? reviewTag.getAttribute('src').replace(/Script\.js$/, '') : '';

  function reviewFace(entry) {
    var face = document.createElement('div');
    face.className = 'review__face';
    var initials = entry.name.replace(/^Dr\.?\s+/, '').split(/[\s,]+/)
      .filter(function (w) { return /^[A-Z]/.test(w) && w !== 'SIOR'; });
    initials = (initials[0].charAt(0) + (initials.length > 1 ? initials[initials.length - 1].charAt(0) : ''));
    var tag = entry.src === 'clutch'
      ? '<a class="review__src" href="' + CLUTCH + '" target="_blank" rel="noopener">Clutch review</a>'
      : '<span class="review__src">LinkedIn</span>';
    face.innerHTML =
      '<div class="review__head">' +
        '<span class="review__avatar review__avatar--' + entry.tone + '" aria-hidden="true">' + initials + '</span>' +
        '<div class="review__id">' +
          '<p class="review__name">' + entry.name + '</p>' +
          '<p class="review__role">' + (entry.role ? entry.role + ' &middot; ' : '') + tag + '</p>' +
        '</div>' +
      '</div>' +
      '<p class="review__body">&ldquo;' + entry.quote + '&rdquo;</p>' +
      '<img class="review__mark" src="' + REVIEW_ROOT + 'assets/quote-' + entry.tone + '.svg" alt="">';
    return face;
  }

  function reviewWall(wall) {
    var rows = [];
    var still = window.matchMedia('(prefers-reduced-motion: reduce)');
    var held = false;

    Array.prototype.forEach.call(wall.querySelectorAll('[data-marquee]'), function (el) {
      var copies = {};
      Array.prototype.forEach.call(el.querySelectorAll('.review'), function (card) {
        var slot = +card.getAttribute('data-slot');
        (copies[slot] = copies[slot] || []).push(card);
      });

      var count = Object.keys(copies).length;
      if (!count) return;

      rows.push({ el: el, copies: copies, count: count, entry: [], busy: {} });
    });

    if (!rows.length) return;

    /* Pick an entry for a slot, under three preferences that give way in turn:
       never the same person as the slot either side (the track wraps, so the
       last slot neighbours the first), never a quote already showing elsewhere
       in the row, and ideally a different person from the one leaving. */
    function choose(row, slot) {
      var n = row.count;
      var left = row.entry[(slot + n - 1) % n];
      var right = row.entry[(slot + 1) % n];
      var now = row.entry[slot];

      /* a person already showing elsewhere in the row counts as used, so the
         two Carter Calhoun reviews keep to different rows */
      var used = {};
      for (var s = 0; s < n; s++) {
        if (s !== slot && row.entry[s] != null) used[REVIEW_POOL[row.entry[s]].who] = true;
      }

      var best = [], fresh = [], clear = [], any = [];

      for (var i = 0; i < REVIEW_POOL.length; i++) {
        if (i === now) continue;
        any.push(i);

        var who = REVIEW_POOL[i].who;
        if ((left != null && REVIEW_POOL[left].who === who) ||
            (right != null && REVIEW_POOL[right].who === who)) continue;
        clear.push(i);

        if (used[who]) continue;
        fresh.push(i);

        if (now == null || REVIEW_POOL[now].who !== who) best.push(i);
      }

      var from = best.length ? best
               : fresh.length ? fresh
               : clear.length ? clear
               : any.length ? any : [0];

      return from[Math.floor(Math.random() * from.length)];
    }

    function paint(row, slot, entry, animate) {
      row.entry[slot] = entry;

      row.copies[slot].forEach(function (card) {
        var next = reviewFace(REVIEW_POOL[entry]);

        if (!animate) {
          card.innerHTML = '';
          card.appendChild(next);
          card.classList.add('is-live');
          return;
        }

        var prev = card.querySelector('.review__face');
        next.classList.add('review__face--in', 'review__face--fresh');
        card.appendChild(next);

        /* commit the hidden start state before releasing it, or the browser
           collapses both frames into no transition at all */
        void next.offsetWidth;
        next.classList.remove('review__face--in');
        card.classList.add('is-swapping');
        if (prev) prev.classList.add('review__face--out');
      });

      if (!animate) return;

      row.busy[slot] = true;
      window.setTimeout(function () {
        row.copies[slot].forEach(function (card) {
          var faces = card.querySelectorAll('.review__face');
          for (var i = 0; i < faces.length - 1; i++) card.removeChild(faces[i]);
          /* clear the entry delay, or this face would stall on its way out */
          faces[faces.length - 1].classList.remove('review__face--fresh');
          card.classList.remove('is-swapping');
        });
        delete row.busy[slot];
      }, REVIEW_SETTLE);
    }

    /* only shuffle what someone can actually see */
    function onScreen(row) {
      var view = wall.getBoundingClientRect();
      var out = [];

      Object.keys(row.copies).forEach(function (key) {
        var slot = +key;
        if (row.busy[slot]) return;
        var copies = row.copies[slot];
        for (var i = 0; i < copies.length; i++) {
          var box = copies[i].getBoundingClientRect();
          if (box.right > view.left && box.left < view.right) { out.push(slot); return; }
        }
      });

      return out;
    }

    function swapOne() {
      var row = rows[Math.floor(Math.random() * rows.length)];
      var open = onScreen(row);
      if (!open.length) return;
      var slot = open[Math.floor(Math.random() * open.length)];
      paint(row, slot, choose(row, slot), true);
    }

    function inView() {
      var box = wall.getBoundingClientRect();
      return box.bottom > 0 && box.top < (window.innerHeight || 0);
    }

    function beat() {
      window.setTimeout(function () {
        if (!held && !document.hidden && inView()) {
          /* sometimes two at once, offset from each other, so swaps overlap */
          var burst = Math.random() < 0.45 ? 2 : 1;
          for (var i = 0; i < burst; i++) {
            window.setTimeout(swapOne, i * (120 + Math.random() * 280));
          }
        }
        beat();
      }, REVIEW_GAP_MIN + Math.random() * (REVIEW_GAP_MAX - REVIEW_GAP_MIN));
    }

    /* open on the doc's order, row by row, then let the shuffle take over */
    rows.forEach(function (row, r) {
      var start = REVIEW_ROW_START[r] || 0;
      for (var slot = 0; slot < row.count; slot++) {
        var authored = start + slot;
        var end = REVIEW_ROW_START[r + 1] || REVIEW_POOL.length;
        paint(row, slot, authored < end ? authored : choose(row, slot), false);
      }
    });

    if (still.matches) return;

    /* hovering the wall holds the drift (CSS) — hold the shuffle with it */
    wall.addEventListener('mouseenter', function () { held = true; });
    wall.addEventListener('mouseleave', function () { held = false; });

    beat();
  }

  Array.prototype.forEach.call(document.querySelectorAll('.reviews'), reviewWall);

  /* ---------- Testimonials: coverflow rail ----------
     The five cards are stamped out three times over, so stepping never reaches
     an end: when the active index wanders out of the middle copy we shift it
     back by one copy with the transition switched off — the copies are
     identical, so the jump lands on the same picture and is invisible.

     Everything visual keys off distance-from-centre, which is written onto
     each card as data-pos: CSS reads it for the height ramp, the quote reveal
     and the fade. Cards declare data-kind="video" (plays its clip in place)
     or "quote" (a still whose written review expands).

     The stride is measured off the rail rather than held as a constant. On
     desktop that measures the 204 card + 32 gap the constant used to name, so
     nothing about this changes; below 1024 the stylesheet restyles the same
     markup into a centre-mode slider with a different card, and the stride
     follows it instead of having to be repeated here. */
  var tvView = document.getElementById('test-vids');
  var tvTrack = document.getElementById('tvid-track');

  if (tvView && tvTrack) {
    var tvStep = 236;           /* 204 card + 32 gap, re-measured below */
    var tvHalf = 102;           /* half a card */
    var TV_COPIES = 3;
    var TV_HOLD = 5200;         /* dwell before the rail advances itself */
    var TV_GRAB = 5;            /* px of travel before a press counts as a drag */
    var TV_LEAD = 2;            /* the card that opens centred — the third one,
                                   so the rail starts video / quote / VIDEO /
                                   quote / video, as the design has it */

    var tvSet = tvTrack.children.length;
    var tvSeed = tvTrack.innerHTML;
    for (var tvC = 1; tvC < TV_COPIES; tvC++) tvTrack.innerHTML += tvSeed;

    var tvCards = tvTrack.children;         /* live — index maps straight to position */
    var tvAt = tvSet + TV_LEAD;             /* inside the middle copy */

    /* The active index never leaves the middle copy, so that copy always holds
       one of every testimonial — it is the one screen readers get. The outer
       two are scenery: hidden from the accessibility tree, and their buttons
       taken out of the tab order so nothing focusable hides inside them. */
    for (var tvI = 0; tvI < tvCards.length; tvI++) {
      if (tvI >= tvSet && tvI < tvSet * 2) continue;
      tvCards[tvI].setAttribute('aria-hidden', 'true');
      Array.prototype.forEach.call(tvCards[tvI].querySelectorAll('button'), function (b) {
        b.setAttribute('tabindex', '-1');
      });
    }

    var tvShift = 0;                        /* live drag offset, px */
    var tvHeld = false;
    var tvFrom = 0;
    var tvDragged = false;
    var tvHover = false;
    var tvTimer = null;
    var tvIdle = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* The whole track rather than one card: a card's offsetWidth is rounded to
       whole pixels, and below 768 the card is sized in vw, so that rounding
       would compound over fifteen strides and walk the active card off the
       centre line. The track's own box is fractional and holds n cards and
       n-1 gaps exactly. Its translate does not affect the measurement — the
       cards' scale below 1024 does not either, being a transform on the
       children. On desktop this resolves to exactly 236 / 102. */
    var tvMeasure = function () {
      var span = tvTrack.getBoundingClientRect().width;
      var n = tvCards.length;
      if (!span || !n) return;

      var box = window.getComputedStyle(tvTrack);
      var gap = parseFloat(box.columnGap);
      if (isNaN(gap)) gap = parseFloat(box.gap) || 0;

      tvStep = (span + gap) / n;
      tvHalf = (tvStep - gap) / 2;
    };

    var tvRender = function (animate) {
      tvTrack.style.transition = animate ? '' : 'none';
      tvTrack.style.transform = 'translateX(' +
        (tvView.clientWidth / 2 - (tvAt * tvStep + tvHalf) + tvShift) + 'px)';

      for (var i = 0; i < tvCards.length; i++) {
        var away = Math.abs(i - tvAt);
        tvCards[i].setAttribute('data-pos', away > 3 ? 3 : away);
      }
    };

    var tvHalt = function (card) {
      card.classList.remove('is-playing');

      var clip = card.querySelector('.tvid__video');
      if (clip) {
        clip.pause();
        clip.currentTime = 0;
      }

      var btn = card.querySelector('.tvid__play');
      var who = card.querySelector('.tvid__name');
      if (btn && who) btn.setAttribute('aria-label', 'Play ' + who.textContent + '’s video testimonial');
    };

    var tvHush = function () {
      Array.prototype.forEach.call(tvTrack.querySelectorAll('.tvid.is-playing'), tvHalt);
    };

    var tvStart = function (card) {
      var src = card.getAttribute('data-video');
      if (!src) return;

      var clip = card.querySelector('.tvid__video');
      if (!clip) {
        clip = document.createElement('video');
        clip.className = 'tvid__video';
        clip.src = src;
        clip.preload = 'auto';
        clip.setAttribute('playsinline', '');       /* iOS: stay in the card */
        clip.playsInline = true;
        clip.addEventListener('ended', function () { tvHalt(card); tvQueue(); });
        /* no file dropped in yet, or a codec the browser won't take — drop
           back to the poster rather than leaving a dead black rectangle */
        clip.addEventListener('error', function () { tvHalt(card); });
        card.insertBefore(clip, card.querySelector('.tvid__shade'));
      }

      card.classList.add('is-playing');

      var btn = card.querySelector('.tvid__play');
      var who = card.querySelector('.tvid__name');
      if (btn && who) btn.setAttribute('aria-label', 'Pause ' + who.textContent + '’s video testimonial');

      var kick = clip.play();
      if (kick && kick.catch) kick.catch(function () { tvHalt(card); });

      tvSleep();
    };

    var tvToggle = function (card) {
      if (card.classList.contains('is-playing')) {
        tvHalt(card);
        tvQueue();
      } else {
        tvHush();
        tvStart(card);
      }
    };

    var tvSleep = function () {
      if (tvTimer) {
        clearTimeout(tvTimer);
        tvTimer = null;
      }
    };

    var tvQueue = function () {
      tvSleep();
      if (tvIdle || tvHover || tvHeld) return;
      if (tvTrack.querySelector('.tvid.is-playing')) return;
      tvTimer = setTimeout(function () { tvGo(1); }, TV_HOLD);
    };

    var tvGo = function (delta) {
      var next = tvAt + delta;

      /* stepped out of the middle copy — rebase onto the identical card one
         copy over, unanimated, then run the real step from there */
      if (next < tvSet || next >= tvSet * 2) {
        var jump = next < tvSet ? tvSet : -tvSet;
        tvAt += jump;
        next += jump;
        tvRender(false);                          /* still carrying tvShift, so the
                                                     picture does not move */
        void tvTrack.offsetWidth;                 /* commit before re-arming */
      }

      tvAt = next;
      tvShift = 0;                                /* the rail settles on the card,
                                                     absorbing any drag left over */
      tvHush();
      tvRender(true);
      tvQueue();
    };

    tvTrack.addEventListener('click', function (e) {
      if (tvDragged) return;                      /* that was a drag, not a click */

      var card = e.target.closest && e.target.closest('.tvid');
      if (!card) return;

      var idx = Array.prototype.indexOf.call(tvCards, card);

      if (e.target.closest('.tvid__more')) {
        var open = !card.classList.contains('is-expanded');
        card.classList.toggle('is-expanded', open);
        e.target.closest('.tvid__more').setAttribute('aria-expanded', open ? 'true' : 'false');
        return;
      }

      if (e.target.closest('.tvid__play')) {
        if (idx === tvAt) tvToggle(card);
        else { tvGo(idx - tvAt); tvStart(tvCards[tvAt]); }
        return;
      }

      /* clicking any off-centre card brings it to the middle */
      if (idx !== tvAt) tvGo(idx - tvAt);
      else if (card.getAttribute('data-kind') === 'video') tvToggle(card);
    });

    tvTrack.addEventListener('dragstart', function (e) { e.preventDefault(); });

    tvView.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      tvHeld = true;
      tvDragged = false;
      tvFrom = e.clientX;
      tvShift = 0;
      tvView.classList.add('is-dragging');
      tvSleep();
    });

    window.addEventListener('pointermove', function (e) {
      if (!tvHeld) return;
      tvShift = e.clientX - tvFrom;
      if (Math.abs(tvShift) > TV_GRAB) tvDragged = true;
      tvRender(false);
    });

    var tvRelease = function () {
      if (!tvHeld) return;
      tvHeld = false;
      tvView.classList.remove('is-dragging');

      /* round the travel to whole cards, but let a short flick still count */
      var steps = Math.round(-tvShift / tvStep);
      if (!steps && Math.abs(tvShift) > 45) steps = tvShift < 0 ? 1 : -1;

      /* tvGo clears tvShift itself, after its rebase has used it */
      if (steps) tvGo(steps);
      else { tvShift = 0; tvRender(true); tvQueue(); }

      /* the click born of this release has been and gone by the next tick, so
         the flag can drop and leave keyboard activation working again */
      setTimeout(function () { tvDragged = false; }, 0);
    };

    window.addEventListener('pointerup', tvRelease);
    window.addEventListener('pointercancel', tvRelease);

    tvView.addEventListener('mouseenter', function () { tvHover = true; tvSleep(); });
    tvView.addEventListener('mouseleave', function () { tvHover = false; tvQueue(); });

    tvView.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); tvGo(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); tvGo(1); }
    });

    var tvPrev = document.querySelector('.test-sec__arrows .arrow-btn--prev');
    var tvNext = document.querySelector('.test-sec__arrows .arrow-btn--next');
    if (tvPrev) tvPrev.addEventListener('click', function () { tvGo(-1); });
    if (tvNext) tvNext.addEventListener('click', function () { tvGo(1); });

    /* the card is sized in vw below 768, so the stride has to be re-read
       before the rail is re-centred */
    window.addEventListener('resize', function () { tvMeasure(); tvRender(false); });

    /* off-screen the rail neither advances nor keeps a clip running */
    if (window.IntersectionObserver) {
      new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) tvQueue();
        else { tvSleep(); tvHush(); }
      }, { threshold: 0.2 }).observe(tvView);
    }

    tvMeasure();
    tvRender(false);
    tvQueue();

    /* the posters decide the card's own width on mobile only indirectly, but
       webfonts and a late layout pass can still land after this ran — one
       re-measure on load keeps the centre line honest */
    window.addEventListener('load', function () { tvMeasure(); tvRender(false); });
  }

  /* ---------- Slide-in menu: burger morphs into the cross ---------- */
  var burger = document.getElementById('menu-toggle');
  var overlay = document.getElementById('menu-overlay');

  if (burger && overlay) {
    /* Locking the page takes the scrollbar away, so the layout would widen by
       its width the instant the panel starts moving. Measure the strip while
       it is still there and publish it as --sbw; the stylesheet hands the same
       width back as padding, so nothing under the panel shifts. Overlay
       scrollbars (macOS, touch) measure 0 and cost nothing. */
    var gutter = function (open) {
      var w = open ? window.innerWidth - document.documentElement.clientWidth : 0;
      document.documentElement.style.setProperty('--sbw', (w > 0 ? w : 0) + 'px');
    };

    /* One variable drives the panel and the burger, so the cross can never
       disagree with the panel about which state the menu is in.

       The icon waits for the panel in *both* directions: `is-cross` on the
       burger is only ever flipped by the panel's own transitionend, never by
       the click. Bars fold into the cross after the panel has arrived, and the
       cross unfolds back into bars after it has left — the same 0.45s morph,
       the same easing, the same 0.6s wait ahead of it, so opening and closing
       are mirror images. Gate one side on the click and the other on the
       panel, as this did before, and the two directions no longer match.

       `is-menu-open` on <body> is the separate question of whether the menu is
       *on screen* — open or still sliding out. The navbar's z-index over the
       panel, the veil being off and the scroll lock all hang off it, so it
       goes on at the click and comes off only once the panel has gone. */
    var MENU_SLIDE = 600; /* .menu-overlay transform, in ms */
    var menuOpen = false;
    var menuSettleTimer = null;

    var settleMenu = function () {
      window.clearTimeout(menuSettleTimer);
      menuSettleTimer = null;

      /* the panel is at rest; the icon may now start its own morph */
      burger.classList.toggle('is-cross', menuOpen);

      if (menuOpen) return; /* re-opened mid-close — the open look stands */
      gutter(false);
      document.body.classList.remove('is-menu-open');
    };

    var setMenu = function (open) {
      if (open === menuOpen) return;
      menuOpen = open;

      overlay.classList.toggle('is-open', open);
      overlay.setAttribute('aria-hidden', open ? 'false' : 'true');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');

      if (open) {
        gutter(true);
        document.body.classList.add('is-menu-open');
      }

      /* transitionend is the trigger; the timer is only the safety net for
         the cases where it never fires — a background tab, or a panel the
         browser decides is already where it was asked to go */
      window.clearTimeout(menuSettleTimer);
      menuSettleTimer = window.setTimeout(settleMenu, MENU_SLIDE + 60);
    };

    /* the panel also transitions `visibility`, and its children run their own
       transitions that bubble — only the panel's transform settles the menu */
    overlay.addEventListener('transitionend', function (e) {
      if (e.target === overlay && e.propertyName === 'transform') settleMenu();
    });

    burger.addEventListener('click', function () {
      setMenu(!menuOpen);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menuOpen) setMenu(false);
    });

    /* follow a link, then let the panel close behind it */
    Array.prototype.forEach.call(overlay.querySelectorAll('a'), function (link) {
      link.addEventListener('click', function () { setMenu(false); });
    });
  }

  /* ---------- Let's Talk Business: the side tab is the drawer handle ----------
     The tab travels left with the card, so the open state lives on <body>
     as well as on the panel — that is what the tab's transform keys off. */
  var talkTab = document.getElementById('talk-toggle');
  var talkForm = document.getElementById('talk-form');

  if (talkTab && talkForm) {
    var setTalk = function (open) {
      document.body.classList.toggle('is-talk-open', open);
      talkForm.classList.toggle('is-open', open);
      talkForm.setAttribute('aria-hidden', open ? 'false' : 'true');
      talkTab.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) {
        var first = talkForm.querySelector('input, select, textarea');
        if (first) first.focus({ preventScroll: true });
      }
    };

    /* the shared mobile drawer (menu.js) is the only route to this form below
       768, where the side tab is off-canvas — this is the handle it reaches
       for, and its absence is how that drawer knows the page has no form */
    window.hkOpenTalk = setTalk;

    talkTab.addEventListener('click', function () {
      setTalk(!talkForm.classList.contains('is-open'));
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && talkForm.classList.contains('is-open')) setTalk(false);
    });

    /* the drawer has no scrim, so closing on an outside click is what
       stops it hanging over the page once attention moves on */
    document.addEventListener('click', function (e) {
      if (!talkForm.classList.contains('is-open')) return;
      if (talkForm.contains(e.target) || talkTab.contains(e.target)) return;
      setTalk(false);
    });

    /* the burger and the drawer both own the right-hand edge — never both */
    if (burger) burger.addEventListener('click', function () { setTalk(false); });

    /* below 768 the card fills the viewport, so the side tab it normally
       closes from is off-canvas — the card's own ✕ takes over. The click is
       inside .lt-form, so the outside-click handler above leaves it alone. */
    var talkClose = document.getElementById('talk-close');
    if (talkClose) talkClose.addEventListener('click', function () { setTalk(false); });
  }

  /* ---------- Navigation: mega menus and the Company dropdown ----------
     Navigation tab §1: menus open on hover after a 150 ms intent delay and on
     click/Enter of the chevron, Esc closes and hands focus back to it, and one
     menu is open at a time. The label itself stays a plain link to its hub.
     Hover only counts on a fine pointer; touch uses the chevron. */
  (function () {
    var items = document.querySelectorAll('.nav-item--menu');
    if (!items.length) return;

    var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    var current = null;
    var DELAY = 150;

    function toggleOf(item) { return item.querySelector('.nav-item__toggle'); }

    function close(item) {
      if (!item) return;
      item.classList.remove('is-open');
      toggleOf(item).setAttribute('aria-expanded', 'false');
      if (current === item) current = null;
    }

    function open(item) {
      if (current && current !== item) close(current);
      item.classList.add('is-open');
      toggleOf(item).setAttribute('aria-expanded', 'true');
      current = item;
    }

    Array.prototype.forEach.call(items, function (item) {
      var timer = null;
      var later = function (fn) {
        window.clearTimeout(timer);
        timer = window.setTimeout(fn, DELAY);
      };

      item.addEventListener('mouseenter', function () {
        if (!finePointer.matches) return;
        later(function () { open(item); });
      });

      item.addEventListener('mouseleave', function () {
        if (!finePointer.matches) return;
        later(function () { close(item); });
      });

      toggleOf(item).addEventListener('click', function (e) {
        e.stopPropagation();
        window.clearTimeout(timer);
        if (item.classList.contains('is-open')) close(item); else open(item);
      });

      /* tabbing out of an open menu closes it */
      item.addEventListener('focusout', function (e) {
        if (!item.contains(e.relatedTarget)) close(item);
      });

      /* Any link in a panel closes the menu: an in-page jump (or the talk
         drawer) would otherwise leave the panel open over the place the
         reader just went to. Hovering the label again reopens it. */
      Array.prototype.forEach.call(item.querySelectorAll('.mega a, .drop a, [data-talk]'), function (link) {
        link.addEventListener('click', function () {
          window.clearTimeout(timer);
          close(item);
        });
      });
    });

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || !current) return;
      var t = toggleOf(current);
      close(current);
      t.focus();
    });

    /* Outside press closes. pointerdown, not click: iOS/iPadOS Safari never
       dispatches a click for a tap on a plain, non-interactive area, so a
       click listener on document left the menu stuck open on tablets. */
    document.addEventListener('pointerdown', function (e) {
      if (current && !current.contains(e.target)) close(current);
    }, true);

    /* the panels are fixed under the bar; scrolling the page away, or the
       window shrinking to the burger, should not leave one behind */
    var lastY = window.scrollY;
    window.addEventListener('scroll', function () {
      if (current && Math.abs(window.scrollY - lastY) > 80) close(current);
      if (!current) lastY = window.scrollY;
    }, { passive: true });
    window.addEventListener('resize', function () {
      if (current && window.innerWidth <= 1024) close(current);
    });
    window.addEventListener('blur', function () { if (current) close(current); });
  })();

  /* ---------- Services and Hire menus: group tabs ----------
     Hover (fine pointer) or click picks a group; arrow keys move between
     groups the way a vertical tab list does. Only the chosen tab is in the
     tab order, so Tab goes from it straight into that group's links. */
  (function () {
    var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

    /* each menu (Services, Hire Developers) is its own tab set */
    Array.prototype.forEach.call(document.querySelectorAll('.svc'), function (menu) {
    var tabs = menu.querySelectorAll('.svc__tab');

    function select(tab) {
      Array.prototype.forEach.call(tabs, function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        var pane = document.getElementById(t.getAttribute('aria-controls'));
        if (pane) pane.classList.toggle('is-active', on);
      });
    }

    Array.prototype.forEach.call(tabs, function (tab, i) {
      tab.addEventListener('click', function () { select(tab); });
      tab.addEventListener('mouseenter', function () { if (finePointer.matches) select(tab); });
      tab.addEventListener('keydown', function (e) {
        var step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
        if (!step) return;
        e.preventDefault();
        var next = tabs[(i + step + tabs.length) % tabs.length];
        select(next);
        next.focus();
      });
    });
    });
  })();

  /* ---------- Navigation: where the reader is ----------
     The header is the same markup on every page, so the current page is
     marked here: its own link, and the top item whose menu holds it. */
  (function () {
    var here = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    /* a page in a sub-folder is known by its clean URL (see menu.js) */
    var tag = document.querySelector('script[src$="Script.js"]');
    var root = tag ? tag.getAttribute('src').replace(/Script\.js$/, '') : '';
    if (root) here = location.pathname.slice(new URL(root, location.href).pathname.length - 1).replace(/index\.html$/, '').toLowerCase();
    /* detail pages are not in the menu; they light their section */
    if (here.indexOf('case-study-detail') === 0) here = 'case-study.html';
    if (here === 'job-details.html') here = 'career.html';
    Array.prototype.forEach.call(document.querySelectorAll('.nav-item'), function (item) {
      var hits = item.querySelectorAll('a[href="' + here + '"]');
      if (!hits.length) return;
      item.classList.add('is-current');
      Array.prototype.forEach.call(hits, function (a) { a.setAttribute('aria-current', 'page'); });
    });
  })();

  /* ---------- [data-chat] opens the chatbot modal ----------
     The navbar CTA used to; it is "Book a Call" now, so any other button
     can take the attribute. */
  Array.prototype.forEach.call(document.querySelectorAll('[data-chat]'), function (chatCta) {
    chatCta.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      /* the chatbot modal and the drawer both claim the screen — never both */
      if (typeof setTalk === 'function') setTalk(false);
      if (typeof setChat === 'function') setChat(true);
    });
  });

  /* the enquiry forms (the contact page's own and the slide-in Book a Call
     card on every page) have no endpoint yet. Stop the submit (a plain GET
     would reload the page with every field in the URL), check the fields,
     then say plainly that nothing was sent. The slide-in card has no status
     line in its markup, so it gets the contact page's one. */
  var guardEnquiry = function (form) {
    if (!form) return;
    var boxes = form.querySelectorAll('input[name="services"]');
    var status = form.querySelector('.ct-form__status');
    if (!status) {
      status = document.createElement('p');
      status.className = 'ct-form__status';
      status.setAttribute('role', 'status');
      status.setAttribute('aria-live', 'polite');
      status.hidden = true;
      status.innerHTML = 'This form is not connected yet, so nothing was sent. Please email <a class="ct-mail" href="mailto:hello@hackerkernel.com">hello@hackerkernel.com</a> for now.';
      var submit = form.querySelector('[type="submit"]');
      if (submit) submit.insertAdjacentElement('afterend', status); else form.appendChild(status);
    }
    var picked = function () {
      for (var k = 0; k < boxes.length; k++) if (boxes[k].checked) return true;
      return false;
    };
    for (var n = 0; n < boxes.length; n++) {
      boxes[n].addEventListener('change', function () { boxes[0].setCustomValidity(''); });
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (boxes.length) boxes[0].setCustomValidity(picked() ? '' : 'Please choose at least one service.');
      if (!form.reportValidity()) return;
      status.hidden = false;
    });
  };
  guardEnquiry(document.getElementById('ct-form'));
  guardEnquiry(document.querySelector('#talk-form form'));

  /* ---------- Global Presence: each office card's live time, day or night ----------
     The clock is the office's local time; 6:00 to 18:00 there counts as day
     (a sun), the rest as night (a moon), with the local weekday beside it.
     Once the globe scrolls into view the route draws from Newark to Bhopal,
     the pins land, the cards rise in and a dot starts flying the route. */
  var gpxCards = document.querySelectorAll('[data-gpx-tz]');
  if (gpxCards.length && window.Intl && Intl.DateTimeFormat) {
    var gpxTick = function () {
      var now = new Date();
      Array.prototype.forEach.call(gpxCards, function (card) {
        var tz = card.getAttribute('data-gpx-tz');
        try {
          var parts = {};
          new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit', hour12: true, weekday: 'long' })
            .formatToParts(now).forEach(function (p) { parts[p.type] = p.value; });
          var h24 = +new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', hour12: false }).format(now) % 24;
          var day = h24 >= 6 && h24 < 18;
          card.querySelector('.gpx-card__clock').textContent = parts.hour + ':' + parts.minute + ' ' + parts.dayPeriod;
          var state = card.querySelector('.gpx-card__state');
          if (state) state.textContent = day ? 'Daytime' : 'Night-time';
          var wd = card.querySelector('.gpx-card__day');
          if (wd) wd.textContent = parts.weekday;
          card.classList.toggle('is-night', !day);
        } catch (err) { /* an unknown zone leaves the card as authored */ }
      });
    };
    gpxTick();
    window.setInterval(gpxTick, 30000);
  }

  /* ---------- Global Presence: the globe turns like the Earth ----------
     The globe is drawn on a canvas from assets/presence/world.js (loaded
     only when this section exists), in the same orthographic view as
     assets/presence/globe.svg, which stays as the picture until it is
     ready, or if it never loads. When the section scrolls into view the
     Earth turns one full circle west to east and comes to rest with both
     offices on show; the route, pins and cards then come in, and the
     globe keeps creeping a few degrees to and fro so it never looks
     frozen. The pins and the route ride on the globe; the cards stay put.
     It can also be turned by hand: drag with the mouse (left/right turns it,
     up/down tilts it) or swipe sideways with a thumb; up/down on a phone
     still scrolls the page. It follows the hand closely at a moderate rate
     (DRAG degrees per pixel, lightly eased), glides on with the hand's speed
     on release (capped at MAX_V) and slows to a stop; a few seconds after it is let go
     eases back to the view with both offices. The cards ride with their
     pins, keeping the offset they have in the home view, and the route is a
     great-circle arc lifted off the surface; a card, pin or stretch of route
     on the far side of the Earth hides until it comes round again. */
  var gpxGlobe = document.querySelector('.gpx__globe');
  if (gpxGlobe) (function () {
    var map = gpxGlobe.querySelector('.gpx__map');
    var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var fly = gpxGlobe.querySelector('.gpx__plane animateMotion');
    var marks = gpxGlobe.querySelectorAll('.gpx__mark');
    var arc = gpxGlobe.querySelector('.gpx__arc');
    var VIEW_LON = 5, VIEW_LAT = 45, R = 480;           /* fitted to globe.svg */
    var CITIES = [[-75.75, 39.68], [77.41, 23.26]];      /* Newark, Bhopal */
    var RAD = Math.PI / 180;
    var sinP = Math.sin(VIEW_LAT * RAD), cosP = Math.cos(VIEW_LAT * RAD);
    var canvas, ctx, world, grat, lon0 = VIEW_LON, lat0 = VIEW_LAT, size = 0;
    var DRAG = 0.25, MAX_V = 1.4, HOLD = 2600;            /* deg/px, top glide deg/frame, ms */
    var cards = gpxGlobe.querySelectorAll('.gpx-card'), offs = [];
    Array.prototype.forEach.call(cards, function (c, i) {   /* each card's offset from its pin */
      var m = marks[i], cs = c.style, ms = m && m.style;
      offs.push(m ? [parseFloat(cs.getPropertyValue('--x')) - parseFloat(ms.getPropertyValue('--x')),
                     parseFloat(cs.getPropertyValue('--y')) - parseFloat(ms.getPropertyValue('--y'))] : [0, 0]);
    });
    var held = false, dragging = false, tLon = VIEW_LON, tLat = VIEW_LAT, vel = 0, lastX = 0, lastY = 0, lastT = 0, letGo = 0;
    var entered = false, running = false, spinning = false, inView = false, t0 = 0;

    /* lon/lat to [x, y, depth] in the 1000-unit square; depth > 0 is the near side */
    function project(lon, lat) {
      var l = (lon - lon0) * RAD, p = lat * RAD, cp = Math.cos(p);
      return [500 + R * cp * Math.sin(l),
              500 - R * (cosP * Math.sin(p) - sinP * cp * Math.cos(l)),
              sinP * Math.sin(p) + cosP * cp * Math.cos(l)];
    }
    function edge(a, b) {                               /* where a line crosses the rim */
      var t = a[2] / (a[2] - b[2]);
      var x = a[0] + (b[0] - a[0]) * t - 500, y = a[1] + (b[1] - a[1]) * t - 500;
      var k = R / (Math.sqrt(x * x + y * y) || 1);
      return [500 + x * k, 500 + y * k];
    }
    /* a line: only its near-side stretches are drawn, each ending at the rim */
    function line(flat) {
      var prev = null, n = flat.length / 2;
      for (var i = 0; i < n; i++) {
        var cur = project(flat[2 * i], flat[2 * i + 1]);
        if (cur[2] > 0) {
          if (!prev) ctx.moveTo(cur[0], cur[1]);
          else if (prev[2] <= 0) { var e = edge(prev, cur); ctx.moveTo(e[0], e[1]); ctx.lineTo(cur[0], cur[1]); }
          else ctx.lineTo(cur[0], cur[1]);
        } else if (prev && prev[2] > 0) { var x = edge(prev, cur); ctx.lineTo(x[0], x[1]); }
        prev = cur;
      }
    }
    /* a shape: the hidden side is cut away and the cut closed along the rim,
       so the fill stops at the edge of the globe */
    function ring(flat) {
      var n = flat.length / 2, pts = [], i, vis = 0;
      for (i = 0; i < n; i++) { var q = project(flat[2 * i], flat[2 * i + 1]); pts.push(q); if (q[2] > 0) vis++; }
      if (!vis) return;
      if (vis === n) {
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (i = 1; i < n; i++) ctx.lineTo(pts[i][0], pts[i][1]);
        ctx.closePath();
        return;
      }
      var s = 0; while (pts[s][2] > 0) s++;             /* begin on the hidden side */
      var prev = pts[s], exitAng = null, firstAng = null;
      for (var j = 1; j <= n; j++) {
        var cur = pts[(s + j) % n];
        if (prev[2] <= 0 && cur[2] > 0) {
          var e = edge(prev, cur), ang = Math.atan2(e[1] - 500, e[0] - 500);
          if (exitAng === null) { ctx.moveTo(e[0], e[1]); firstAng = ang; }
          else rimTo(exitAng, ang);
          ctx.lineTo(cur[0], cur[1]);
        } else if (prev[2] > 0 && cur[2] > 0) {
          ctx.lineTo(cur[0], cur[1]);
        } else if (prev[2] > 0) {
          var x = edge(prev, cur);
          ctx.lineTo(x[0], x[1]);
          exitAng = Math.atan2(x[1] - 500, x[0] - 500);
        }
        prev = cur;
      }
      if (exitAng !== null) { rimTo(exitAng, firstAng); ctx.closePath(); }
    }
    function rimTo(from, to) {                          /* the shorter way round the rim */
      var d = to - from;
      while (d > Math.PI) d -= 2 * Math.PI;
      while (d < -Math.PI) d += 2 * Math.PI;
      ctx.arc(500, 500, R, from, from + d, d < 0);
    }
    function graticule() {
      var g = [], lo, la, line;
      for (lo = -180; lo < 180; lo += 10) {
        var full = lo % 90 === 0; line = [];
        for (la = full ? -90 : -80; la <= (full ? 90 : 80); la += 2.5) line.push(lo, la);
        g.push(line);
      }
      for (la = -80; la <= 80; la += 10) {
        line = []; for (lo = -180; lo <= 180; lo += 2.5) line.push(lo, la); g.push(line);
      }
      return g;
    }

    function draw() {
      var w = map.clientWidth; if (!w) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 2), px = Math.round(w * dpr);
      if (px !== size) { canvas.width = canvas.height = size = px; }
      ctx.setTransform(px / 1000, 0, 0, px / 1000, 0, 0);
      ctx.clearRect(0, 0, 1000, 1000);
      ctx.beginPath(); ctx.arc(500, 500, R, 0, 2 * Math.PI); ctx.fillStyle = '#fff'; ctx.fill();
      ctx.lineJoin = 'round';
      [0, 1].forEach(function (hi) {
        ctx.beginPath();
        world.c.forEach(function (c) { if (c[0] === hi) c[1].forEach(ring); });
        ctx.fillStyle = hi ? '#ED313A' : '#e6e6e6'; ctx.fill('evenodd');
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 0.6; ctx.stroke();
      });
      ctx.beginPath(); grat.forEach(line);
      ctx.strokeStyle = '#d2d2d2'; ctx.lineWidth = 1; ctx.stroke();
      ctx.beginPath(); ctx.arc(500, 500, R, 0, 2 * Math.PI);
      ctx.strokeStyle = '#cfcfcf'; ctx.lineWidth = 1.2; ctx.stroke();
      /* the pins and route ride on the globe */
      var a = project(CITIES[0][0], CITIES[0][1]), b = project(CITIES[1][0], CITIES[1][1]);
      [a, b].forEach(function (c, i) {
        var hid = c[2] < 0.08;
        if (marks[i]) {
          marks[i].style.setProperty('--x', c[0] / 10 + '%'); marks[i].style.setProperty('--y', c[1] / 10 + '%');
          marks[i].classList.toggle('is-behind', hid);
        }
        if (cards[i]) {
          cards[i].style.setProperty('--x', (c[0] / 10 + offs[i][0]).toFixed(2) + '%');
          cards[i].style.setProperty('--y', (c[1] / 10 + offs[i][1]).toFixed(2) + '%');
          cards[i].classList.toggle('is-behind', hid);
        }
      });
      if (arc) arc.setAttribute('d', route());
    }

    /* the route: the great circle from Newark to Bhopal, lifted off the
       surface towards the middle; a point shows if it is on the near side
       or clear of the globe's outline */
    var routePts = null;
    function vec(lon, lat) { var l = lon * RAD, p = lat * RAD; return [Math.cos(p) * Math.cos(l), Math.cos(p) * Math.sin(l), Math.sin(p)]; }
    function route() {
      if (!routePts) {
        var u = vec(CITIES[0][0], CITIES[0][1]), v = vec(CITIES[1][0], CITIES[1][1]);
        var w = Math.acos(u[0] * v[0] + u[1] * v[1] + u[2] * v[2]), sw = Math.sin(w), N = 48;
        routePts = [];
        for (var i = 0; i <= N; i++) {
          var t = i / N, ka = Math.sin((1 - t) * w) / sw, kb = Math.sin(t * w) / sw;
          var x = ka * u[0] + kb * v[0], y = ka * u[1] + kb * v[1], z = ka * u[2] + kb * v[2];
          routePts.push([Math.atan2(y, x) / RAD, Math.asin(Math.max(-1, Math.min(1, z))) / RAD, 1 + 0.22 * Math.sin(Math.PI * t)]);
        }
      }
      var d = '', on = false;
      routePts.forEach(function (q) {
        var p = project(q[0], q[1]), h = q[2];
        var x = 500 + (p[0] - 500) * h, y = 500 + (p[1] - 500) * h;
        var seen = p[2] > 0 || (x - 500) * (x - 500) + (y - 500) * (y - 500) > R * R;
        if (seen) { d += (on ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); on = true; } else on = false;
      });
      return d || 'M0 0';
    }

    function land() {
      if (entered) return; entered = true;
      gpxGlobe.classList.add('is-in');
      if (fly && !still && fly.beginElementAt) fly.beginElementAt(1.6);
      setTimeout(function () { gpxGlobe.classList.add('is-settled'); }, 3000);   /* entry done: no more stagger */
    }
    function frame(now) {
      if (!t0) t0 = now;
      var t = now - t0, SPIN = 3200;
      if (spinning) {
        var k = Math.min(t / SPIN, 1), e = 1 - Math.pow(1 - k, 3);
        lon0 = VIEW_LON + 360 * (1 - e);                /* the Earth turns west to east */
        if (k >= 1) { spinning = false; t0 = now; lon0 = VIEW_LON; land(); }
      } else if (held) {
        if (!dragging) {                                /* a short glide, then home */
          tLon += vel; vel *= 0.95;
          if (Math.abs(vel) < 0.01) vel = 0;
          if (now - letGo > HOLD) goHome(now);
        }
        ease(dragging ? 0.32 : 0.2);
      } else {
        tLon = VIEW_LON + (still ? 0 : 3 * Math.sin(t / 24000 * 2 * Math.PI)); tLat = VIEW_LAT;
        ease(0.05);
        if (still && Math.abs(tLon - lon0) + Math.abs(tLat - lat0) < 0.01) { lon0 = tLon; lat0 = tLat; tilt(); draw(); running = false; return; }
      }
      draw();
      if (inView || spinning || held) requestAnimationFrame(frame); else running = false;
    }
    function tilt() { sinP = Math.sin(lat0 * RAD); cosP = Math.cos(lat0 * RAD); }
    function ease(k) { lon0 += (tLon - lon0) * k; lat0 += (tLat - lat0) * k; tilt(); }
    function goHome(now) {
      held = false; t0 = now;
      var d = Math.round((lon0 - VIEW_LON) / 360) * 360;  /* come back the short way */
      lon0 -= d; tLon -= d;
    }
    function run() { if (!running && (!still || held) && canvas) { running = true; requestAnimationFrame(frame); } }

    /* turning it by hand */
    map.addEventListener('pointerdown', function (e) {
      if (!canvas || (e.pointerType === 'mouse' && e.button !== 0)) return;
      if (spinning) { spinning = false; lon0 = tLon = VIEW_LON; land(); }
      if (!held) { tLon = lon0; tLat = lat0; }
      held = dragging = true; vel = 0; lastX = e.clientX; lastY = e.clientY; lastT = performance.now();
      gpxGlobe.classList.add('is-grabbing');
      if (map.setPointerCapture) map.setPointerCapture(e.pointerId);
      run();
    });
    map.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var dx = e.clientX - lastX, dy = e.clientY - lastY, t = performance.now();
      var dt = Math.max(t - lastT, 1);
      lastX = e.clientX; lastY = e.clientY; lastT = t;
      tLon -= dx * DRAG;
      /* the hand's speed in degrees per 60 fps frame, smoothed, for the glide */
      vel = vel * 0.7 + (-dx * DRAG * 16.7 / dt) * 0.3;
      if (e.pointerType === 'mouse') tLat = Math.max(5, Math.min(80, tLat + dy * DRAG));
    });
    function release() {
      if (!dragging) return;
      dragging = false; letGo = performance.now();
      if (letGo - lastT > 90) vel = 0;                  /* held still before letting go: no glide */
      vel = Math.max(-MAX_V, Math.min(MAX_V, vel));
      gpxGlobe.classList.remove('is-grabbing');
    }
    map.addEventListener('pointerup', release);
    map.addEventListener('pointercancel', release);
    map.addEventListener('lostpointercapture', release);

    function ready() {
      world = window.HK_WORLD; if (!world || canvas) return;
      grat = graticule();
      canvas = document.createElement('canvas');
      canvas.className = 'gpx__canvas';
      canvas.setAttribute('aria-hidden', 'true');
      ctx = canvas.getContext('2d');
      var pic = map.querySelector('.gpx__earth');
      map.insertBefore(canvas, pic ? pic.nextSibling : map.firstChild);
      draw();
      map.classList.add('has-canvas');
      window.addEventListener('resize', function () { if (!running) draw(); });
      if (inView && !entered) { spinning = !still; if (spinning) run(); else land(); }
    }

    if (window.IntersectionObserver) {
      gpxGlobe.classList.add('is-armed');
      new IntersectionObserver(function (entries) {
        inView = entries[0].isIntersecting;
        if (!inView) return;
        if (!entered) {
          if (canvas && !still) { spinning = true; t0 = 0; }
          else if (!canvas) { setTimeout(function () { if (!canvas) land(); }, 1500); }
          else land();
        }
        run();
      }, { threshold: 0.3 }).observe(gpxGlobe);
    }

    var tag = document.querySelector('script[src$="Script.js"]');
    var root = tag ? tag.getAttribute('src').replace(/Script\.js$/, '') : '';
    if (window.HK_WORLD) ready();
    else {
      var s = document.createElement('script');
      s.src = root + 'assets/presence/world.js';
      s.onload = ready;
      document.body.appendChild(s);
    }
  })();

  /* ---------- Chat Bot modal ----------
     Kept as reference for future use or other pages. */
  var chatbot = document.getElementById('chatbot');

  if (chatbot) {
    var chatInput = document.getElementById('chatbot-input');
    var setChat = function (open) {
      chatbot.classList.toggle('is-open', open);
      chatbot.setAttribute('aria-hidden', open ? 'false' : 'true');
      document.body.classList.toggle('is-chatbot-open', open);

      if (open && chatInput) chatInput.focus({ preventScroll: true });
    };

    /* the ✕ and the scrim both carry data-chatbot-close */
    Array.prototype.forEach.call(chatbot.querySelectorAll('[data-chatbot-close]'), function (el) {
      el.addEventListener('click', function () { setChat(false); });
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && chatbot.classList.contains('is-open')) setChat(false);
    });

    /* a suggestion is a starting point, not a send — it fills the composer
       so the visitor can edit it before submitting */
    Array.prototype.forEach.call(chatbot.querySelectorAll('.chatbot__chip'), function (chip) {
      chip.addEventListener('click', function () {
        if (!chatInput) return;
        chatInput.value = chip.textContent.trim();
        chatInput.focus();
      });
    });

    /* no endpoint is wired up yet — swallow the submit so the page does not
       reload and lose whatever was typed */
    var chatForm = document.getElementById('chatbot-form');
    if (chatForm) chatForm.addEventListener('submit', function (e) { e.preventDefault(); });
  }

  /* ---------- Hero CTA opens the same enquiry drawer as the side tab ----------
     The click is stopped here because the drawer's outside-click handler sits on
     document: without it the same click would open the form and close it again. */
  /* [data-talk] marks the links to /contact/ (the navbar's "Book a Call"):
     the form stands in until that page exists */
  Array.prototype.forEach.call(document.querySelectorAll('.hero__btn, [data-talk]'), function (heroCta) {
    if (typeof setTalk !== 'function') return;
    heroCta.addEventListener('click', function (e) {
      e.stopPropagation();
      if (heroCta.tagName === 'A') e.preventDefault();
      /* the modal and the drawer both claim the screen — never both */
      if (typeof setChat === 'function') setChat(false);
      setTalk(true);
    });
  });

  /* ---------- Global Presence: each office's live local time ----------
     Intl does the time-zone maths, so daylight saving is handled; a browser
     without it keeps the --:-- the markup ships with. */
  var gpClocks = document.querySelectorAll('[data-gp-tz]');
  if (gpClocks.length && window.Intl && Intl.DateTimeFormat) {
    var gpTick = function () {
      var now = new Date();
      Array.prototype.forEach.call(gpClocks, function (el) {
        var tz = el.getAttribute('data-gp-tz');
        try {
          var parts = {};
          new Intl.DateTimeFormat('en-US', {
            hour: 'numeric', minute: '2-digit', hour12: true, weekday: 'long', timeZone: tz
          }).formatToParts(now).forEach(function (p) { parts[p.type] = p.value; });
          var h24 = +new Intl.DateTimeFormat('en-US', { hour: 'numeric', hourCycle: 'h23', timeZone: tz }).format(now);

          el.querySelector('.gp-office__clock').textContent = parts.hour + ':' + parts.minute;
          var ampm = el.querySelector('.gp-office__ampm');
          if (ampm) ampm.textContent = parts.dayPeriod || '';
          var day = el.querySelector('.gp-office__day');
          if (day) day.textContent = parts.weekday + ' \u00b7 local time';
          /* moon from 7 pm to 6 am, sun otherwise */
          el.classList.toggle('is-night', h24 >= 19 || h24 < 6);
        } catch (err) { /* unknown zone: leave the placeholder */ }
      });
    };
    gpTick();
    window.setInterval(gpTick, 30000);
  }

  /* ---------- Client logo rail: keep the tabbed-to logo on screen ----------
     The rail drifts by transform, so the browser cannot scroll a focused card
     into view. CSS pauses the drift on focus; this moves it to that card.
     Keyboard focus only: a mouse press must not slide the card away. */
  var brandTrack = document.querySelector('.brands__track');

  if (brandTrack && brandTrack.getAnimations) {
    brandTrack.addEventListener('focusin', function (e) {
      var card = e.target.closest('.brand');
      var drift = brandTrack.getAnimations()[0];
      if (!card || !drift || !card.matches(':focus-visible')) return;
      var loop = brandTrack.children[brandTrack.children.length / 2].offsetLeft - brandTrack.children[0].offsetLeft;
      var time = Math.max(0, card.offsetLeft - 40) / loop * drift.effect.getComputedTiming().duration;
      drift.currentTime = time;
    });
  }

  /* ---------- Case Studies slider ----------
     The rail scrolls natively; this only drives the arrows and the count. */
  var caseRail = document.getElementById('case-slides');

  if (caseRail) {
    var caseNav = document.querySelector('.case-nav');
    var casePrev = caseNav.querySelector('.arrow-btn--prev');
    var caseNext = caseNav.querySelector('.arrow-btn--next');
    var caseCount = caseNav.querySelector('.case-nav__count');
    var caseTotal = caseRail.children.length;
    var caseStep = function () { return caseRail.children[1].offsetLeft - caseRail.children[0].offsetLeft; };
    var caseAt = function () { return Math.round(caseRail.scrollLeft / caseStep()); };

    var caseSettle = function () {
      clearTimeout(caseRest);
      caseRest = setTimeout(function () { caseTo = null; }, 200);
    };

    var caseSync = function () {
      var at = caseAt();
      var label = (at + 1) + ' / ' + caseTotal;
      if (caseCount.textContent !== label) caseCount.textContent = label;
      casePrev.setAttribute('aria-disabled', at === 0 ? 'true' : 'false');
      caseNext.setAttribute('aria-disabled', at === caseTotal - 1 ? 'true' : 'false');
    };

    /* where the rail is heading while it glides, so quick clicks add up
       instead of being measured from a half-way position */
    var caseTo = null;
    var caseRest;

    var caseGo = function (by) {
      var to = Math.max(0, Math.min(caseTotal - 1, (caseTo === null ? caseAt() : caseTo) + by));
      caseTo = to;
      caseSettle();
      var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      caseRail.scrollTo({ left: to * caseStep(), behavior: calm ? 'auto' : 'smooth' });
    };

    casePrev.addEventListener('click', function () { caseGo(-1); });
    caseNext.addEventListener('click', function () { caseGo(1); });
    caseRail.addEventListener('scroll', function () { caseSettle(); caseSync(); }, { passive: true });
    window.addEventListener('resize', caseSync);
    caseSync();
  }

  /* ---------- Hero card plays the company video in a lightbox ----------
     The iframe is built on open and removed on close, which is also what
     stops playback. The dialog's own box is the player, so a click whose
     target is the dialog itself landed on the backdrop. */
  var videoCards = document.querySelectorAll('[data-youtube]');
  var videoBox = document.getElementById('video-box');

  if (videoCards.length && videoBox && typeof videoBox.showModal === 'function') {
    var videoFrame = videoBox.querySelector('.video-box__frame');
    var videoLink = videoBox.querySelector('.video-box__link');
    var companyTitle = videoBox.getAttribute('aria-label');

    /* the hero card, plus any case study slide with a client review */
    Array.prototype.forEach.call(videoCards, function (videoCard) { videoCard.addEventListener('click', function () {
      videoBox.setAttribute('aria-label', videoCard.getAttribute('data-video-title') || companyTitle);
      videoLink.href = 'https://youtu.be/' + videoCard.getAttribute('data-youtube');
      var player = document.createElement('iframe');
      player.src = 'https://www.youtube-nocookie.com/embed/' + videoCard.getAttribute('data-youtube') + '?autoplay=1&rel=0';
      player.title = videoBox.getAttribute('aria-label');
      player.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
      player.referrerPolicy = 'strict-origin-when-cross-origin';
      player.allowFullscreen = true;
      videoFrame.appendChild(player);
      videoBox.showModal();
    }); });

    var stopVideo = function () { videoFrame.textContent = ''; };
    var closeVideo = function () { stopVideo(); videoBox.close(); };

    videoBox.querySelector('.video-box__close').addEventListener('click', closeVideo);
    videoBox.addEventListener('click', function (e) {
      if (e.target === videoBox) closeVideo();
    });
    /* Esc: "cancel" is dispatched at once, while "close" is queued and can
       lag by seconds — long enough to hear the video carry on */
    videoBox.addEventListener('cancel', stopVideo);
    videoBox.addEventListener('close', stopVideo);
  }

  /* ---------- AI solution page hero and CTA buttons open enquiry drawer ----------
     Both .ai-hero__btn and .ai-cta__btn on the AI solution page trigger the form */
  Array.prototype.forEach.call(document.querySelectorAll('.ai-hero__btn, .ai-cta__btn'), function (btn) {
    if (typeof setTalk === 'function') {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        /* the modal and the drawer both claim the screen — never both */
        if (typeof setChat === 'function') setChat(false);
        setTalk(true);
      });
    }
  });

  /* ---------- Salesforce page hero and CTA buttons open enquiry drawer ----------
     Both .sf-hero__btn and .sf-cta__btn on the Salesforce page trigger the form */
  Array.prototype.forEach.call(document.querySelectorAll('.sf-hero__btn, .sf-cta__btn'), function (btn) {
    if (typeof setTalk === 'function') {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        /* the modal and the drawer both claim the screen — never both */
        if (typeof setChat === 'function') setChat(false);
        setTalk(true);
      });
    }
  });

  /* ---------- Staff Augmentation page hero and CTA buttons open enquiry drawer ----------
     Both .sa-hero__btn and .sa-hire__btn on the Staff Augmentation page trigger the form */
  Array.prototype.forEach.call(document.querySelectorAll('.sa-hero__btn, .sa-hire__btn'), function (btn) {
    if (typeof setTalk === 'function') {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        /* the modal and the drawer both claim the screen — never both */
        if (typeof setChat === 'function') setChat(false);
        setTalk(true);
      });
    }
  });

  /* ---------- Industry detail page hero button opens enquiry drawer ----------
     The .id-hero__btn on industry detail pages triggers the form */
  Array.prototype.forEach.call(document.querySelectorAll('.id-hero__btn'), function (btn) {
    if (typeof setTalk === 'function') {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        /* the modal and the drawer both claim the screen — never both */
        if (typeof setChat === 'function') setChat(false);
        setTalk(true);
      });
    }
  });

  /* The mobile navigation drawer lives in menu.js — one component shared by
     every page, rather than a block here that only fires on the pages whose
     markup happens to carry the panel. */

  /* ---------- Job details: "Apply For This Position" modal ---------- */
  var applyBtn = document.getElementById('jd-apply');
  var applyModal = document.getElementById('apply-modal');

  if (applyBtn && applyModal) {
    var applyCard = applyModal.querySelector('.jm-card');

    var setApply = function (open) {
      document.body.classList.toggle('is-apply-open', open);
      applyModal.classList.toggle('is-open', open);
      applyModal.setAttribute('aria-hidden', open ? 'false' : 'true');
      if (open) {
        var first = applyModal.querySelector('input');
        if (first) first.focus({ preventScroll: true });
      } else {
        applyBtn.focus({ preventScroll: true });
      }
    };

    applyBtn.addEventListener('click', function () { setApply(true); });

    Array.prototype.forEach.call(applyModal.querySelectorAll('[data-apply-close]'), function (btn) {
      btn.addEventListener('click', function () { setApply(false); });
    });

    /* the scrim is the modal itself, so only a hit outside the card counts */
    applyModal.addEventListener('click', function (e) {
      if (!applyCard.contains(e.target)) setApply(false);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && applyModal.classList.contains('is-open')) setApply(false);
    });

    /* Next has no step two and no endpoint yet — swallow the submit so it
       cannot navigate away and drop everything the applicant typed */
    applyCard.addEventListener('submit', function (e) { e.preventDefault(); });

    /* ── resume drop zone ── */
    var drop = document.getElementById('jd-resume');

    if (drop) {
      var dropInput = drop.querySelector('input[type="file"]');
      var dropName = drop.querySelector('.jm-drop__file');

      var showFile = function (file) {
        if (!file) return;
        drop.classList.add('has-file');
        dropName.textContent = file.name;
      };

      dropInput.addEventListener('change', function () { showFile(dropInput.files[0]); });

      ['dragenter', 'dragover'].forEach(function (type) {
        drop.addEventListener(type, function (e) {
          e.preventDefault();
          drop.classList.add('is-dragover');
        });
      });

      ['dragleave', 'drop'].forEach(function (type) {
        drop.addEventListener(type, function (e) {
          e.preventDefault();
          drop.classList.remove('is-dragover');
        });
      });

      drop.addEventListener('drop', function (e) {
        var files = e.dataTransfer && e.dataTransfer.files;
        if (!files || !files.length) return;
        /* hand the dropped file to the real input so the form submits it */
        dropInput.files = files;
        showFile(files[0]);
      });
    }
  }

  /* ---------- Case-study filter tabs ----------
     Each tab names a tag (data-filter); a card shows when its data-tags has
     it. The visible cards are re-numbered (--i sets each one's pin line, and
     the label says "2 of 4"), then a resize event makes the sticky-stack
     script below measure the new set. */
  var filters = document.querySelectorAll('.cs-filter');
  var filterCards = document.querySelectorAll('.cs-cases .proj-card[data-tags]');
  Array.prototype.forEach.call(filters, function (btn) {
    btn.addEventListener('click', function () {
      Array.prototype.forEach.call(filters, function (b) {
        b.classList.toggle('is-active', b === btn);
        b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
      });
      if (!filterCards.length) return;

      var tag = btn.getAttribute('data-filter') || 'all';
      var shown = Array.prototype.filter.call(filterCards, function (card) {
        var on = tag === 'all' || (' ' + card.getAttribute('data-tags') + ' ').indexOf(' ' + tag + ' ') > -1;
        card.hidden = !on;
        return on;
      });
      shown.forEach(function (card, i) {
        card.style.setProperty('--i', i);
        card.setAttribute('aria-label', (i + 1) + ' of ' + shown.length + ': ' + card.getAttribute('aria-label').split(': ').slice(1).join(': '));
      });
      window.dispatchEvent(new Event('resize'));

      /* the list just got shorter: if its top has scrolled away, bring the
         first card back up under the tabs */
      var head = btn.closest('.cs-cases').querySelector('.proj-stack');
      if (head.getBoundingClientRect().top < 0) {
        head.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  /* ---------- Case study detail: View More ----------
     The button names the block it uncollapses through aria-controls, so the
     clamp lives entirely in CSS and this only has to flip a class. */
  Array.prototype.forEach.call(document.querySelectorAll('[data-more]'), function (btn) {
    var block = document.getElementById(btn.getAttribute('aria-controls'));
    if (!block) return;

    btn.addEventListener('click', function () {
      var open = !block.classList.contains('is-open');

      block.classList.toggle('is-open', open);
      btn.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');

      var label = btn.querySelector('.csd-more__label');
      if (label) label.textContent = open ? 'View Less' : 'View More';
    });
  });

  /* ---------- Case study detail: the hero clip ----------
     The card already shows the thumbnail behind a blurred veil; pressing play
     drops a <video> over it. The element is built on first press so the file
     is never fetched for visitors who don't ask for it, and a missing file or
     an unplayable codec falls back to the veil rather than a black hole. */
  var csdHero = document.querySelector('.csd-hero--video');

  if (csdHero) {
    var csdPlay = csdHero.querySelector('.csd-hero__play');
    var csdClip = null;

    var csdStop = function () {
      csdHero.classList.remove('is-playing');
      if (csdClip) csdClip.pause();
      if (csdPlay) csdPlay.setAttribute('aria-label', 'Play the case study video');
    };

    if (csdPlay) csdPlay.addEventListener('click', function () {
      var src = csdHero.getAttribute('data-video');
      if (!src) return;

      if (!csdClip) {
        csdClip = document.createElement('video');
        csdClip.className = 'csd-hero__video';
        csdClip.src = src;
        csdClip.poster = csdHero.querySelector('.csd-hero__bg').getAttribute('src');
        csdClip.controls = true;
        csdClip.preload = 'auto';
        csdClip.setAttribute('playsinline', '');       /* iOS: stay in the card */
        csdClip.playsInline = true;
        csdClip.addEventListener('ended', csdStop);
        csdClip.addEventListener('error', csdStop);
        csdHero.appendChild(csdClip);
      }

      csdHero.classList.add('is-playing');

      var kick = csdClip.play();
      if (kick && kick.catch) kick.catch(csdStop);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && csdHero.classList.contains('is-playing')) csdStop();
    });
  }

  /* ---------- Process steps: carousel drives the layer diagram ----------
     Each slide carries data-node — the diagram node it corresponds to — so
     stepping the carousel lights the matching pill, connector and stack layer. */
  var plTrack = document.getElementById('pl-track');
  if (plTrack) {
    var SLIDE_STEP = 382;                       /* 302 slide + 80 gap */
    var plSlides = plTrack.querySelectorAll('.pl-slide');
    var plDots = document.querySelectorAll('#pl-dots i');
    var plNodes = document.querySelectorAll('.pl-node');
    var plLayers = document.querySelectorAll('.pl-layer');
    var plIndex = 0;

    var showStep = function (i) {
      plIndex = (i + plSlides.length) % plSlides.length;
      plTrack.style.transform = 'translateX(' + (-plIndex * SLIDE_STEP) + 'px)';

      var node = plSlides[plIndex].getAttribute('data-node');

      Array.prototype.forEach.call(plDots, function (d, n) {
        d.classList.toggle('is-active', n === plIndex);
      });
      Array.prototype.forEach.call(plNodes, function (n) {
        n.classList.toggle('is-active', n.getAttribute('data-node') === node);
      });
      Array.prototype.forEach.call(plLayers, function (l) {
        l.classList.toggle('is-active', l.getAttribute('data-layer') === node);
      });
    };

    var prevBtn = document.querySelector('.pl-arrow--prev');
    var nextBtn = document.querySelector('.pl-arrow--next');
    if (prevBtn) prevBtn.addEventListener('click', function () { showStep(plIndex - 1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { showStep(plIndex + 1); });

    /* clicking a diagram node jumps the carousel to it */
    Array.prototype.forEach.call(plNodes, function (n) {
      n.addEventListener('click', function () {
        var want = n.getAttribute('data-node');
        for (var i = 0; i < plSlides.length; i++) {
          if (plSlides[i].getAttribute('data-node') === want) { showStep(i); return; }
        }
      });
    });

    showStep(0);
  }

  /* ---------- Augmented Teams: single-open accordion ---------- */
  var teamsList = document.getElementById('teams-list');
  if (teamsList) {
    var teams = teamsList.querySelectorAll('.tm');
    Array.prototype.forEach.call(teams, function (row) {
      row.addEventListener('click', function () {
        var wasOpen = row.classList.contains('is-open');
        Array.prototype.forEach.call(teams, function (other) {
          other.classList.remove('is-open');
          other.setAttribute('aria-expanded', 'false');
        });
        if (!wasOpen) {
          row.classList.add('is-open');
          row.setAttribute('aria-expanded', 'true');
        }
      });
    });
  }

  /* ---------- FAQ: single-open accordion ----------
     The design keeps exactly one row expanded, so re-clicking the open
     row collapses it and leaves the list closed. */
  var faqList = document.getElementById('tv-faq-list');
  if (faqList) {
    var faqRows = faqList.querySelectorAll('.tv-q');
    Array.prototype.forEach.call(faqRows, function (row) {
      row.addEventListener('click', function () {
        var wasOpen = row.classList.contains('is-open');
        Array.prototype.forEach.call(faqRows, function (other) {
          other.classList.remove('is-open');
          other.setAttribute('aria-expanded', 'false');
        });
        if (!wasOpen) {
          row.classList.add('is-open');
          row.setAttribute('aria-expanded', 'true');
        }
      });
    });
  }

  /* ---------- Benefits: hovering a column swaps the backdrop ---------- */
  var benCard = document.getElementById('benefits-card');
  if (benCard) {
    var benCols = benCard.querySelectorAll('.wp-col');
    var benBgs = benCard.querySelectorAll('.wp__bg img');
    var benIndex = 0;

    var showBenefit = function (i) {
      benIndex = (i + benCols.length) % benCols.length;
      Array.prototype.forEach.call(benCols, function (c, n) {
        c.classList.toggle('is-active', n === benIndex);
      });
      Array.prototype.forEach.call(benBgs, function (b, n) {
        b.classList.toggle('is-active', n === benIndex);
      });
    };

    Array.prototype.forEach.call(benCols, function (col, n) {
      col.addEventListener('mouseenter', function () { showBenefit(n); });
      col.addEventListener('focus', function () { showBenefit(n); });
      col.addEventListener('click', function () { showBenefit(n); });
    });

    var benPrev = benCard.querySelector('.wp__arrow--prev');
    var benNext = benCard.querySelector('.wp__arrow--next');
    if (benPrev) benPrev.addEventListener('click', function () { showBenefit(benIndex - 1); });
    if (benNext) benNext.addEventListener('click', function () { showBenefit(benIndex + 1); });
  }

  /* ---------- Industry benefits: the rail walks to the stop you hover ----------
     Every stop is a fixed-height box, so the dot's landing spot is just the
     midpoint of that box measured against the rail — reading it from the DOM
     keeps the two in step even if the spacing is retuned in CSS. The design
     rests the dot 7px above the first label's centre, so that same offset is
     carried down the rail rather than re-centring on the way. */
  var idBen = document.getElementById('id-benefits');
  if (idBen) {
    var idBenRail = idBen.querySelector('.id-ben__rail');
    var idBenFill = idBen.querySelector('.id-ben__fill');
    var idBenDot = idBen.querySelector('.id-ben__dot');
    var idBenLabels = idBen.querySelectorAll('.id-ben__label');
    var idBenShots = idBen.querySelectorAll('.id-ben__art img');
    var idBenAt = 0;
    var idBenPulse = null;

    var idBenStop = function (i) {
      var rail = idBenRail.getBoundingClientRect();
      var box = idBenLabels[i].getBoundingClientRect();
      return box.top + box.height / 2 - rail.top - 7;
    };

    var idBenMove = function (i, animate) {
      idBenAt = (i + idBenLabels.length) % idBenLabels.length;

      Array.prototype.forEach.call(idBenLabels, function (label, n) {
        var on = n === idBenAt;
        label.classList.toggle('is-active', on);
        label.setAttribute('aria-current', on ? 'true' : 'false');
      });
      Array.prototype.forEach.call(idBenShots, function (shot, n) {
        shot.classList.toggle('is-active', n === idBenAt);
      });

      var centre = idBenStop(idBenAt);
      idBenDot.style.top = (centre - 7) + 'px';
      idBenFill.style.height = centre + 'px';

      if (!animate) return;

      /* the ring only replays if the class goes away first */
      idBen.classList.remove('is-moving');
      void idBen.offsetWidth;
      idBen.classList.add('is-moving');
      window.clearTimeout(idBenPulse);
      idBenPulse = window.setTimeout(function () {
        idBen.classList.remove('is-moving');
      }, 750);
    };

    Array.prototype.forEach.call(idBenLabels, function (label, n) {
      label.addEventListener('mouseenter', function () { idBenMove(n, true); });
      label.addEventListener('focus', function () { idBenMove(n, true); });
      label.addEventListener('click', function () { idBenMove(n, true); });
    });

    idBenMove(0, false);
    window.addEventListener('resize', function () { idBenMove(idBenAt, false); });
  }

  /* ---------- About: the process wire draws itself as you scroll ----------
     The red dotted path is painted through a mask whose stroke unrolls from
     nothing to its full length, so the wire reads as filling in. Everything
     hanging off it — headings, numbered stops, copy blocks — eases in on its
     own as it reaches the viewport, which keeps the two effects independent. */
  var wireReveal = document.getElementById('ab-wire-reveal');
  var wireArt = document.getElementById('ab-wire-art');

  if (wireReveal && wireArt) {
    var wireSvg = wireArt.querySelector('.ab-wire__svg');
    var wireRisers = wireArt.querySelectorAll('.ab-rise');
    var wireQueued = false;

    var drawWire = function () {
      wireQueued = false;

      var box = wireSvg.getBoundingClientRect();
      var vh = window.innerHeight;

      /* 0 while the head of the wire is still below 70% of the viewport,
         1 once its tail has climbed past 40% */
      var head = vh * 0.7;
      var tail = vh * 0.4;
      var span = box.height + head - tail;
      var p = span > 0 ? (head - box.top) / span : 0;
      p = p < 0 ? 0 : (p > 1 ? 1 : p);

      wireReveal.setAttribute('stroke-dashoffset', String(1000 - 1000 * p));

      Array.prototype.forEach.call(wireRisers, function (el) {
        if (el.classList.contains('is-in')) return;
        if (el.getBoundingClientRect().top < vh * 0.88) el.classList.add('is-in');
      });
    };

    var queueWire = function () {
      if (!wireQueued) {
        wireQueued = true;
        requestAnimationFrame(drawWire);
      }
    };

    window.addEventListener('scroll', queueWire, { passive: true });
    window.addEventListener('resize', queueWire);
    drawWire();
  }

  /* ---------- About: Our Story — one year per arrow click ----------
     Every year is one stop on a single rail. Stepping forward slides the rail
     one stop left and moves the active class along with it, so the incoming
     year grows into the big slot while the one being left behind shrinks back
     to a plain stop and carries on out to the left. Nothing is swapped: the
     year that reads big is the same element that read small a moment ago. */
  var jrTrack = document.getElementById('jr-track');

  if (jrTrack) {
    var JR_STEP = 364;                    /* 346 column + 18 gap */
    var jrYears = jrTrack.querySelectorAll('.jr__year');
    var jrPrev = document.querySelector('.jr__arrow--prev');
    var jrNext = document.querySelector('.jr__arrow--next');
    var jrLast = jrYears.length - 1;
    var jrIndex = 0;

    var showYear = function (i) {
      jrIndex = i < 0 ? 0 : (i > jrLast ? jrLast : i);

      jrTrack.style.transform = 'translateX(' + (-jrIndex * JR_STEP) + 'px)';

      Array.prototype.forEach.call(jrYears, function (y, n) {
        y.classList.toggle('is-active', n === jrIndex);
        y.classList.toggle('is-past', n < jrIndex);
      });

      if (jrPrev) jrPrev.disabled = jrIndex === 0;
      if (jrNext) jrNext.disabled = jrIndex === jrLast;
    };

    if (jrPrev) jrPrev.addEventListener('click', function () { showYear(jrIndex - 1); });
    if (jrNext) jrNext.addEventListener('click', function () { showYear(jrIndex + 1); });

    /* clicking a stop on the rail jumps straight to that year */
    Array.prototype.forEach.call(jrYears, function (y, n) {
      y.addEventListener('click', function () { showYear(n); });
    });

    showYear(0);
  }

  /* ---------- Navbar backdrop appears once the page moves ---------- */
  var navbar = document.querySelector('.navbar');
  if (navbar) {
    /* any block marked data-nav-dark (the black client-review band) turns the
       bar's own text light while the bar sits over it; the bar is see-through,
       so its dark links would otherwise vanish into the black. The test is the
       bar's middle line, so the swap lands as the band's edge crosses it. */
    var navDark = document.querySelectorAll('[data-nav-dark]');
    var syncNavbar = function () {
      navbar.classList.toggle('is-scrolled', window.pageYOffset > 8);
      if (!navDark.length) return;
      var mid = navbar.getBoundingClientRect();
      mid = (mid.top + mid.bottom) / 2;
      var over = false;
      for (var i = 0; i < navDark.length && !over; i++) {
        var box = navDark[i].getBoundingClientRect();
        over = box.top <= mid && box.bottom >= mid;
      }
      navbar.classList.toggle('is-over-dark', over);
    };
    window.addEventListener('scroll', syncNavbar, { passive: true });
    window.addEventListener('resize', syncNavbar);
    syncNavbar();
  }

  /* ---------- Products: eased tile strips ----------
     The strips are horizontal scrollers. On touch the native swipe is left
     alone (it already has momentum, and CSS snaps it). For mouse and
     trackpad, every input only moves a target; a rAF loop glides scrollLeft
     towards it, so a wheel notch or a drag reads as a smooth slide rather
     than a jump. Once input goes quiet the row eases onto the nearest tile.
     Each strip is also made focusable so the arrow keys can scroll it. */
  (function () {
    var strips = document.querySelectorAll('.proj-card__strip');
    if (!strips.length) return;

    var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var EASE_X = still ? 1 : 0.09;   /* per-frame approach: lower = longer glide */
    var WHEEL_X = 0.5;               /* distance per wheel/trackpad delta */
    var FLING = 140;                 /* ms of release velocity carried on */

    Array.prototype.forEach.call(strips, function (strip) {
      strip.setAttribute('tabindex', '0');
      strip.setAttribute('role', 'region');
      strip.setAttribute('aria-label', 'Project screenshots, scroll sideways');

      var target = strip.scrollLeft;
      var current = target;
      var raf = 0;
      var settle = 0;
      var dir = 0;   /* direction of the last input: 1 right, -1 left */

      var max = function () { return Math.max(0, strip.scrollWidth - strip.clientWidth); };
      var clampX = function (v) { return Math.max(0, Math.min(v, max())); };

      var tick = function () {
        current += (target - current) * EASE_X;
        if (Math.abs(target - current) < 0.5) current = target;
        strip.scrollLeft = current;
        raf = current === target ? 0 : window.requestAnimationFrame(tick);
      };

      var glide = function () {
        if (!raf) {
          current = strip.scrollLeft;
          raf = window.requestAnimationFrame(tick);
        }
      };

      /* settle on a tile edge in the direction of travel, so a short swipe
         still moves on a tile instead of being pulled back to where it began
         (12px of slack keeps an edge it has practically reached) */
      var snap = function () {
        var tiles = strip.children;
        if (!tiles.length) return;
        var base = tiles[0].offsetLeft;
        var edges = [];
        for (var i = 0; i < tiles.length; i++) edges.push(tiles[i].offsetLeft - base);

        var best = null;
        var k;
        if (dir > 0) {
          for (k = 0; k < edges.length; k++) if (edges[k] >= target - 12) { best = edges[k]; break; }
        } else if (dir < 0) {
          for (k = edges.length - 1; k >= 0; k--) if (edges[k] <= target + 12) { best = edges[k]; break; }
        }
        if (best === null) {
          best = edges[0];
          for (k = 1; k < edges.length; k++) if (Math.abs(edges[k] - target) < Math.abs(best - target)) best = edges[k];
        }
        target = clampX(best);
        glide();
      };

      var settleSoon = function () {
        window.clearTimeout(settle);
        settle = window.setTimeout(snap, 180);
      };

      /* keyboard or touch moved it natively: take that as the new baseline */
      strip.addEventListener('scroll', function () {
        if (!raf) current = target = strip.scrollLeft;
      }, { passive: true });

      /* sideways wheel / trackpad swipe, or shift + wheel */
      strip.addEventListener('wheel', function (e) {
        var d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : (e.shiftKey ? e.deltaY : 0);
        if (!d) return;   /* vertical: the page scroll keeps it */
        if (e.deltaMode === 1) d *= 16;
        e.preventDefault();
        dir = d > 0 ? 1 : -1;
        target = clampX(target + d * WHEEL_X);
        glide();
        settleSoon();
      }, { passive: false });

      /* mouse drag, with a little fling on release */
      var startX = 0;
      var startTarget = 0;
      var lastX = 0;
      var lastT = 0;
      var velocity = 0;
      var dragging = false;

      strip.addEventListener('pointerdown', function (e) {
        if (e.pointerType !== 'mouse' || e.button !== 0) return;
        window.clearTimeout(settle);
        startX = lastX = e.clientX;
        lastT = e.timeStamp;
        startTarget = target;
        velocity = 0;
        dragging = false;
        strip.setPointerCapture(e.pointerId);
      });

      strip.addEventListener('pointermove', function (e) {
        if (!strip.hasPointerCapture(e.pointerId)) return;
        var dx = e.clientX - startX;
        /* a few px of slack so a plain click never turns into a drag */
        if (!dragging && Math.abs(dx) < 4) return;
        if (!dragging) {
          dragging = true;
          strip.classList.add('is-dragging');
        }
        var dt = Math.max(1, e.timeStamp - lastT);
        velocity = (e.clientX - lastX) / dt;   /* px per ms */
        lastX = e.clientX;
        lastT = e.timeStamp;
        target = clampX(startTarget - dx);
        glide();
      });

      var end = function (e) {
        if (strip.hasPointerCapture(e.pointerId)) strip.releasePointerCapture(e.pointerId);
        if (!dragging) return;
        dragging = false;
        strip.classList.remove('is-dragging');
        /* a stale velocity (pointer held still before letting go) adds nothing */
        if (e.timeStamp - lastT < 80) target = clampX(target - velocity * FLING);
        dir = target > startTarget ? 1 : (target < startTarget ? -1 : 0);
        snap();
      };

      strip.addEventListener('pointerup', end);
      strip.addEventListener('pointercancel', end);
    });
  })();

  /* ---------- Products: sticky stacking cards ----------
     The pinning is pure CSS (position:sticky). This only measures, for each
     card, how far every later card has slid over it — 0 while the later card
     is a full card-height below its own pin line, 1 once it has landed — and
     writes the sum to --cover, which the CSS turns into the shrink and dim.
     Reduced-motion users get the plain stack with no scaling. */
  (function () {
    var cards = Array.prototype.slice.call(document.querySelectorAll('.proj-card'));
    if (!cards.length) return;

    /* A card pins at its sticky top and stays there, so if its own height
       runs past the bottom of the window, the part below the fold (the View
       Case Study button and the Watch link) can never be scrolled to. The
       CSS only guesses at that with a max-height query; a card's height
       depends on its copy, the width and the browser zoom, so measure it:
       when any pinned card would not fit, the stack becomes a plain list. */
    var stack = cards[0].parentNode;
    var fit = function () {
      stack.classList.remove('proj-stack--flat');
      var spill = cards.some(function (card) {
        var cs = window.getComputedStyle(card);
        if (cs.position !== 'sticky') return false;
        return parseFloat(cs.top) + card.offsetHeight > window.innerHeight - 8;
      });
      stack.classList.toggle('proj-stack--flat', spill);
    };

    fit();
    window.addEventListener('resize', fit);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    var pins = [];
    var queued = false;

    /* each card's pin line, read once per layout rather than every frame;
       NaN when the short-screen fallback has turned sticky off */
    var measure = function () {
      pins = cards.map(function (card) {
        var cs = window.getComputedStyle(card);
        /* a card the Case Studies filter has hidden has no box: skip it, or
           its 0 height would turn every earlier card's --cover into NaN */
        if (card.hidden || !card.offsetHeight) return NaN;
        return cs.position === 'sticky' ? parseFloat(cs.top) : NaN;
      });
    };

    var paint = function () {
      queued = false;
      var tops = cards.map(function (card) { return card.getBoundingClientRect().top; });

      for (var i = 0; i < cards.length; i++) {
        var cover = 0;
        for (var j = i + 1; j < cards.length; j++) {
          if (isNaN(pins[j])) continue;
          var p = 1 - (tops[j] - pins[j]) / cards[j].offsetHeight;
          cover += Math.max(0, Math.min(1, p));
        }
        cards[i].style.setProperty('--cover', Math.min(cover, 3).toFixed(3));
      }
    };

    var queue = function () {
      if (queued) return;
      queued = true;
      window.requestAnimationFrame(paint);
    };

    measure();
    paint();
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', function () { measure(); queue(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { measure(); queue(); });
  })();

  /* ---------- Eased page scrolling ----------
     The wheel sets a target; a rAF loop glides the page towards it, so a notch
     travels a shorter distance and settles instead of snapping. Touch devices
     and reduced-motion users keep the native behaviour. */
  var EASE = 0.085;   /* per-frame approach: lower = longer glide */
  var SPEED = 0.75;   /* distance per wheel notch: lower = calmer */

  var noMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var coarse = window.matchMedia('(hover: none), (pointer: coarse)').matches;

  if (!noMotion && !coarse) {
    document.documentElement.classList.add('js-smooth');

    var target = window.pageYOffset;
    var current = target;
    var running = false;

    var limit = function () {
      return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    };

    var clamp = function (v) {
      return Math.max(0, Math.min(v, limit()));
    };

    var frame = function () {
      var diff = target - current;

      if (Math.abs(diff) < 0.5) {
        current = target;
        window.scrollTo(0, current);
        running = false;
        return;
      }

      current += diff * EASE;
      window.scrollTo(0, current);
      requestAnimationFrame(frame);
    };

    var start = function () {
      if (!running) {
        running = true;
        requestAnimationFrame(frame);
      }
    };

    var locked = function () {
      return document.body.classList.contains('is-menu-open');
    };

    /* Panels with a scroller of their own — the enquiry drawer above all —
       must keep the native wheel, or preventDefault below hands every notch
       to the page and they never move. The page only takes the wheel back
       once the panel has run out of room in the direction being asked for,
       which is what makes the hand-off at the ends feel like one scroller. */
    var ownScroller = function (node, delta) {
      while (node && node.nodeType === 1 && node !== document.body) {
        var flow = getComputedStyle(node).overflowY;

        if ((flow === 'auto' || flow === 'scroll') &&
            node.scrollHeight > node.clientHeight) {
          var room = delta < 0
            ? node.scrollTop
            : node.scrollHeight - node.clientHeight - node.scrollTop;
          if (room > 1) return true;
        }

        node = node.parentNode;
      }
      return false;
    };

    window.addEventListener('wheel', function (e) {
      if (e.ctrlKey || locked()) return;      /* leave pinch-zoom alone */
      /* a sideways swipe (or shift + wheel) is for a horizontal rail, such as
         the case-study tile strips, never for the page */
      if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;

      var delta = e.deltaY;
      if (e.deltaMode === 1) delta *= 16;                  /* lines -> px */
      else if (e.deltaMode === 2) delta *= window.innerHeight;

      if (ownScroller(e.target, delta)) return;

      e.preventDefault();
      target = clamp(target + delta * SPEED);
      start();
    }, { passive: false });

    /* Anything we are not driving (keyboard, scrollbar, restored position)
       becomes the new baseline. */
    window.addEventListener('scroll', function () {
      if (!running) {
        current = target = window.pageYOffset;
      }
    }, { passive: true });

    window.addEventListener('resize', function () {
      if (!running) current = target = window.pageYOffset;
      else target = clamp(target);
    });

    /* In-page anchors ride the same easing */
    document.addEventListener('click', function (e) {
      /* already handled: "Book a Call" is an <a href="#contact"> that opens
         the enquiry form, and must not also glide the page to the footer */
      if (e.defaultPrevented) return;

      var link = e.target && e.target.closest && e.target.closest('a[href^="#"]');
      if (!link) return;

      var hash = link.getAttribute('href');
      if (!hash || hash === '#') return;

      var dest = document.querySelector(hash);
      if (!dest) return;

      e.preventDefault();
      current = window.pageYOffset;
      target = clamp(current + dest.getBoundingClientRect().top);
      start();
    });
  }
})();
