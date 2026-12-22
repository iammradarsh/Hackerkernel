/* HackerKernel — home page interactions */
(function () {
  'use strict';

  /* ---------- Generic step slider ---------- */
  function slider(trackId, prevSel, nextSel, step, perView) {
    var track = document.getElementById(trackId);
    if (!track) return;

    var prev = document.querySelector(prevSel);
    var next = document.querySelector(nextSel);
    var index = 0;
    var max = Math.max(0, track.children.length - perView);

    function render() {
      track.style.transform = 'translateX(' + (-index * step) + 'px)';
    }

    if (prev) prev.addEventListener('click', function () {
      index = index > 0 ? index - 1 : max;
      render();
    });

    if (next) next.addEventListener('click', function () {
      index = index < max ? index + 1 : 0;
      render();
    });
  }

  slider('ind-track', '#ind-prev', '#ind-next', 244, 4);

  /* ---------- Services: fold-left rail ----------
     The row never translates. Next folds the leftmost open card down to a third
     of its width and leaves it parked on the left; the cards after it are carried
     along by the flex row as that one width interpolates, so the following card
     arrives from the right without anything being moved by hand. Prev unfolds the
     last strip again.

     Three folded strips measure one card, so six folds plus one open card come to
     1038 — the rail's own three-card width — and the final step lands flush. That
     also caps the travel: svcN runs 0..cards-1 and needs no other clamp.

     Hover is independent and moves nothing, so a highlight cannot slide off the
     card the pointer is on. The arrows are the only thing that changes layout. */
  var svcSlider = document.querySelector('.services__slider');
  var svcTrack = document.getElementById('services-track');
  var svcView = svcSlider && svcSlider.querySelector('.services__viewport');

  if (svcSlider && svcTrack && svcView) {
    var SVC_PITCH = 346;                    /* open card width — the row has no gaps */
    var SVC_FOLD = SVC_PITCH / 3;           /* folded strip; three make one card */

    var svcCards = Array.prototype.slice.call(svcTrack.children);
    var svcPrev = svcSlider.querySelector('.arrow-btn--prev');
    var svcNext = svcSlider.querySelector('.arrow-btn--next');
    var svcTouch = window.matchMedia('(hover: none) and (pointer: coarse)');

    var svcLast = svcCards.length - 1;       /* one card always stays open */
    var svcN = 0;                            /* how many are folded onto the left */
    var svcAt = -1;                          /* highlighted card, -1 for none */

    /* the deepest a strip can get, which is the shade the stylesheet ramps to */
    svcTrack.style.setProperty('--svc-max', Math.max(svcLast, 1));

    /* the design gives the arrow that has somewhere to go the primary red and
       the other the body grey, so availability is a visual state, not a guess */
    var svcArrows = function (at, span) {
      if (svcPrev) {
        svcPrev.classList.toggle('is-live', at > 0.5);
        svcPrev.setAttribute('aria-disabled', at > 0.5 ? 'false' : 'true');
      }
      if (svcNext) {
        svcNext.classList.toggle('is-live', at < span - 0.5);
        svcNext.setAttribute('aria-disabled', at < span - 0.5 ? 'false' : 'true');
      }
    };

    var svcRender = function () {
      /* one class per card plus the fold count, and nothing else — the width and
         the shade are both the stylesheet's business, so a click writes no
         geometry at all. --svc-n is what lets each strip work out how deep in
         the stack it sits, and so which grey the design gives it. */
      svcTrack.style.setProperty('--svc-n', svcN);

      for (var i = 0; i < svcCards.length; i++) {
        svcCards[i].classList.toggle('is-collapsed', i < svcN);
      }

      /* on touch the platform owns the scroll, so read the arrows off it */
      if (svcTouch.matches) svcArrows(svcView.scrollLeft, svcView.scrollWidth - svcView.clientWidth);
      else svcArrows(svcN, svcLast);
    };

    var svcFocus = function (i) {
      if (i === svcAt) return;
      if (svcAt >= 0 && svcCards[svcAt]) svcCards[svcAt].classList.remove('is-active');
      svcAt = i;
      if (i >= 0) svcCards[i].classList.add('is-active');
    };

    var svcStep = function (delta) {
      /* touch keeps the native scroll below, where folding a card to 115px would
         only make an already narrow rail harder to read */
      if (svcTouch.matches) {
        if (svcView.scrollBy) svcView.scrollBy({ left: delta * SVC_PITCH, behavior: 'smooth' });
        else svcView.scrollLeft += delta * SVC_PITCH;
        return;
      }

      svcN = Math.min(Math.max(svcN + delta, 0), svcLast);
      svcRender();
    };

    if (svcPrev) svcPrev.addEventListener('click', function () { svcStep(-1); });
    if (svcNext) svcNext.addEventListener('click', function () { svcStep(1); });

    /* one delegated pair rather than a listener per card; pointerover also
       fires for the card's own children, and re-focusing the same index is a
       no-op, so the extra events cost nothing */
    svcTrack.addEventListener('pointerover', function (e) {
      if (e.pointerType === 'touch') return;
      var card = e.target.closest && e.target.closest('.svc-card');
      if (card) svcFocus(svcCards.indexOf(card));
    });

    svcView.addEventListener('pointerleave', function (e) {
      if (e.pointerType === 'touch') return;
      svcFocus(-1);
    });

    /* keyboard: tabbing to a card brings it fully into the rail first — unfolding
       it if it is one of the strips, or folding whatever it takes if it sits off
       the right-hand edge */
    svcTrack.addEventListener('focusin', function (e) {
      var card = e.target.closest && e.target.closest('.svc-card');
      if (!card) return;

      var i = svcCards.indexOf(card);
      if (i < svcN) svcN = i;
      while (svcN < svcLast &&
             svcN * SVC_FOLD + (i - svcN + 1) * SVC_PITCH > svcView.clientWidth + 1) svcN++;

      svcFocus(i);
      svcRender();
    });

    svcTrack.addEventListener('focusout', function (e) {
      if (!svcTrack.contains(e.relatedTarget)) svcFocus(-1);
    });

    /* Touch has no hover, so the first tap focuses a card and only the second
       follows its link — otherwise the highlight would never be seen at all. */
    svcTrack.addEventListener('click', function (e) {
      if (!svcTouch.matches) return;

      var card = e.target.closest && e.target.closest('.svc-card');
      if (!card) return;

      var i = svcCards.indexOf(card);
      if (i === svcAt) return;

      if (card.tagName === 'A') e.preventDefault();
      svcFocus(i);
    });

    svcView.addEventListener('scroll', function () {
      if (svcTouch.matches) svcArrows(svcView.scrollLeft, svcView.scrollWidth - svcView.clientWidth);
    });

    /* the rail is gutter-relative, so how many cards fit changes with the window */
    window.addEventListener('resize', svcRender);

    svcRender();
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

     Placeholder copy — replace with real client quotes. */
  var REVIEW_POOL = [
    { who: 'john', name: 'John Doe', role: 'Marketing Manager', avatar: 'assets/avatar-1.png', mark: 'assets/quote-blue.svg',
      quote: 'This platform is incredibly intuitive and efficient, streamlining our workflow and boosting productivity. A must-have for any team!' },
    { who: 'john', name: 'John Doe', role: 'Marketing Manager', avatar: 'assets/avatar-1.png', mark: 'assets/quote-blue.svg',
      quote: 'Onboarding took an afternoon rather than a quarter. The team shipped exactly what we scoped, and then some.' },
    { who: 'john', name: 'John Doe', role: 'Marketing Manager', avatar: 'assets/avatar-1.png', mark: 'assets/quote-blue.svg',
      quote: 'Campaign reporting used to cost us three days a month. It now takes about twenty minutes.' },

    { who: 'emily', name: 'Emily Smith', role: 'Project Manager', avatar: 'assets/avatar-2.png', mark: 'assets/quote-green.svg',
      quote: 'User-friendly and feature-rich, it has transformed our operations, making tasks seamless and efficient. Highly recommended for professionals!' },
    { who: 'emily', name: 'Emily Smith', role: 'Project Manager', avatar: 'assets/avatar-2.png', mark: 'assets/quote-green.svg',
      quote: 'Every milestone landed on the date we agreed, which already puts them ahead of the last three vendors we tried.' },
    { who: 'emily', name: 'Emily Smith', role: 'Project Manager', avatar: 'assets/avatar-2.png', mark: 'assets/quote-green.svg',
      quote: 'They flagged two problems in our spec before a line was written. That alone saved us a full sprint.' },

    { who: 'michael', name: 'Michael Johnson', role: 'Sales Head', avatar: 'assets/avatar-3.png', mark: 'assets/quote-yellow.svg',
      quote: 'A game-changer for our sales team! Easy to use, reliable, and packed with great features that enhance efficiency and collaboration.' },
    { who: 'michael', name: 'Michael Johnson', role: 'Sales Head', avatar: 'assets/avatar-3.png', mark: 'assets/quote-yellow.svg',
      quote: 'Pipeline visibility went from guesswork to a single dashboard the whole floor actually trusts.' },
    { who: 'michael', name: 'Michael Johnson', role: 'Sales Head', avatar: 'assets/avatar-3.png', mark: 'assets/quote-yellow.svg',
      quote: 'We closed the quarter eighteen percent up, and the handover notes meant nobody had to chase them for help.' }
  ];

  var REVIEW_SETTLE = 640;      /* old face out, new face in, plus a little slack */
  var REVIEW_GAP_MIN = 2000;    /* a swap somewhere every 2–4s */
  var REVIEW_GAP_MAX = 4000;

  function reviewFace(entry) {
    var face = document.createElement('div');
    face.className = 'review__face';
    face.innerHTML =
      '<div class="review__head">' +
        '<img src="' + entry.avatar + '" alt="">' +
        '<div class="review__id">' +
          '<p class="review__name">' + entry.name + '</p>' +
          '<p class="review__role">' + entry.role + '</p>' +
        '</div>' +
      '</div>' +
      '<p class="review__body">' + entry.quote + '</p>' +
      '<img class="review__mark" src="' + entry.mark + '" alt="">';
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

      var used = {};
      for (var s = 0; s < n; s++) {
        if (s !== slot && row.entry[s] != null) used[row.entry[s]] = true;
      }

      var best = [], fresh = [], clear = [], any = [];

      for (var i = 0; i < REVIEW_POOL.length; i++) {
        if (i === now) continue;
        any.push(i);

        var who = REVIEW_POOL[i].who;
        if ((left != null && REVIEW_POOL[left].who === who) ||
            (right != null && REVIEW_POOL[right].who === who)) continue;
        clear.push(i);

        if (used[i]) continue;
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

    rows.forEach(function (row) {
      for (var slot = 0; slot < row.count; slot++) paint(row, slot, choose(row, slot), false);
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

      /* a panel link that opens the drawer (Company › Contact) closes the menu */
      Array.prototype.forEach.call(item.querySelectorAll('[data-talk]'), function (btn) {
        btn.addEventListener('click', function () { close(item); });
      });
    });

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || !current) return;
      var t = toggleOf(current);
      close(current);
      t.focus();
    });

    document.addEventListener('click', function (e) {
      if (current && !current.contains(e.target)) close(current);
    });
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

  /* ---------- Case-study filter tabs ---------- */
  var filters = document.querySelectorAll('.cs-filter');
  Array.prototype.forEach.call(filters, function (btn) {
    btn.addEventListener('click', function () {
      Array.prototype.forEach.call(filters, function (b) { b.classList.remove('is-active'); });
      btn.classList.add('is-active');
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
    var syncNavbar = function () {
      navbar.classList.toggle('is-scrolled', window.pageYOffset > 8);
    };
    window.addEventListener('scroll', syncNavbar, { passive: true });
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
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    var pins = [];
    var queued = false;

    /* each card's pin line, read once per layout rather than every frame;
       NaN when the short-screen fallback has turned sticky off */
    var measure = function () {
      pins = cards.map(function (card) {
        var cs = window.getComputedStyle(card);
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
