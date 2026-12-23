/* Backup of the "Services: fold-left rail" block from Script.js, as it
   stood before the redesign. It sits inside Script.js's IIFE. */
(function () {
  'use strict';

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
})();
