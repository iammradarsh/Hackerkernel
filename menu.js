/* HackerKernel — shared mobile and tablet navigation (≤1024px).

   One component for every page. The drawer and the burger that opens it are
   built here rather than pasted into thirteen documents, so there is exactly
   one link list, one set of markup, one animation and one close path — a page
   cannot fall behind by being edited and the others not.

   Loaded before Script.js on purpose: the menu is the one thing on the page
   that has to work even if something further down that file throws.

   Styling lives in style.css under "SHARED MOBILE NAVIGATION" (which of the
   two navigations the viewport gets) and in the `.m-nav*` rules inside the
   768 query (the panel itself). Both are inert above the breakpoint, so
   nothing here can reach the desktop layout. */
(function () {
  'use strict';

  var inner = document.querySelector('.navbar .navbar__inner');
  if (!inner) return;

  /* a page still carrying hand-written drawer markup keeps it — this never
     stacks a second panel on top of one that is already there */
  if (document.getElementById('m-nav')) return;

  /* ---------- Links ----------
     The same destinations everywhere. Anything that lives on one page is
     addressed by that page, not by a home-page anchor, so a service with its
     own page is always reached through it.

     `#contact` is the exception: every page carries its own, so it is
     resolved against the document rather than hard-coded to the home footer
     (the fallback covers a future page that forgets the anchor). */
  /* Pages in sub-folders (/services/…/) load this file as ../../menu.js.
     That prefix is the way back to the site root: every relative link and
     image below takes it. On root pages it is empty. */
  var tag = document.querySelector('script[src$="menu.js"]');
  var root = tag ? tag.getAttribute('src').replace(/menu\.js$/, '') : '';
  /* a root page is known by its file name, a folder page by its clean URL */
  var here = root
    ? location.pathname.slice(new URL(root, location.href).pathname.length - 1).replace(/index\.html$/, '').toLowerCase()
    : (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  var contact = document.getElementById('contact') ? '#contact' : root + 'index.html#contact';

  /* Mirrors the desktop mega menus (copy doc §7): the same five sections in
     the same order, "View all …" first, column titles as sub-headings, no
     description lines. Pages that exist in this build use their file; the
     rest carry the sitemap URL, as the desktop menu and footer do. */
  var SECTIONS = [
    { label: "Services", all: ["View all services", "index.html#services"], groups: [["AI Development", [["AI Development", "ai-solution.html"], ["Generative AI", "ai-solution.html"], ["AI Agents", "ai-solution.html"], ["AI Chatbots", "ai-solution.html"], ["LLM Integration", "ai-solution.html"], ["AI Integration", "ai-solution.html"], ["RAG Development", "ai-solution.html"], ["AI Workflow Automation", "ai-solution.html"], ["Document Processing", "ai-solution.html"], ["AI Voice Agents", "ai-solution.html"], ["Machine Learning", "ai-solution.html"], ["AI Consulting", "ai-solution.html"], ["AI Solutions by Team", "ai-solution.html"]]], ["Product Engineering", [["Custom Software", "/services/custom-software-development/"], ["SaaS Development", "/services/saas-development/"], ["MVP Development", "/services/mvp-development/"], ["UI/UX Design", "/services/ui-ux-design/"], ["Application Modernization", "/services/application-modernization/"]]], ["eCommerce", [["Magento", "/services/ecommerce-development/"], ["Shopify", "/services/ecommerce-development/"], ["WooCommerce", "/services/ecommerce-development/"], ["WordPress", "/services/ecommerce-development/"]]], ["App Development", [["Mobile App Development", "/services/mobile-app-development/"], ["iOS App Development", "/services/ios-app-development/"], ["Android App Development", "/services/android-app-development/"], ["Web App Development", "/services/web-app-development/"]]], ["Technologies", [["Flutter", "/services/mobile-app-development/"], ["React Native", "/services/mobile-app-development/"], ["React", "/services/web-app-development/"], ["Next.js", "/services/web-app-development/"], ["Node.js", "/services/web-app-development/"], ["Laravel", "/services/web-app-development/"], ["Python", "/services/web-app-development/"]]], ["Business Systems", [["Salesforce", "salesforce.html"], ["Custom ERP", "/services/custom-erp-development/"], ["CRM Development", "/services/crm-development/"], ["API Development", "/services/api-development/"], ["QA and Testing", "/services/qa-testing/"]]]] },
    { label: "Industries", all: ["View all industries", "index.html#industries"], groups: [[null, [["Fintech", "/industries/fintech/"], ["Healthcare", "/industries/healthcare/"], ["Retail and eCommerce", "/services/ecommerce-development/"], ["Travel and Hospitality", "travel-tech.html"], ["Restaurant and Food", "industry-detail.html"]]]] },
    { label: "Hire Developers", all: ["View all roles", "staff-augmentation.html"], groups: [["Ways to Hire", [["IT Staff Augmentation", "staff-augmentation.html"], ["Dedicated Development Team", "staff-augmentation.html"], ["Offshore Development Center", "staff-augmentation.html"], ["Engagement Models", "staff-augmentation.html"]]], ["AI and Frontend", [["AI Developers", "staff-augmentation.html"], ["Automation Developers (n8n, Zapier, Make)", "staff-augmentation.html"], ["React Developers", "staff-augmentation.html"], ["Angular Developers", "staff-augmentation.html"], ["Vue.js Developers", "staff-augmentation.html"], ["Next.js Developers", "staff-augmentation.html"], ["TypeScript Developers", "staff-augmentation.html"]]], ["Backend and Full Stack", [["Python Developers", "staff-augmentation.html"], ["Django Developers", "staff-augmentation.html"], ["Node.js Developers", "staff-augmentation.html"], ["PHP Developers", "staff-augmentation.html"], ["Laravel Developers", "staff-augmentation.html"], ["Java Developers", "staff-augmentation.html"], ["MERN Stack Developers", "staff-augmentation.html"], ["Full-Stack Developers", "staff-augmentation.html"]]], ["Mobile", [["Mobile App Developers", "staff-augmentation.html"], ["Flutter Developers", "staff-augmentation.html"], ["React Native Developers", "staff-augmentation.html"], ["Android Developers", "staff-augmentation.html"], ["iOS Developers", "staff-augmentation.html"]]], ["eCommerce, CRM and More", [["Shopify Developers", "staff-augmentation.html"], ["Magento Developers", "staff-augmentation.html"], ["WordPress Developers", "staff-augmentation.html"], ["Salesforce Developers", "staff-augmentation.html"], ["QA Engineers", "staff-augmentation.html"], ["UI/UX Designers", "staff-augmentation.html"]]]] },
    { label: 'Case Studies', href: 'case-study.html' },
    { label: 'Company', all: ['About Us', 'about.html'], groups: [[null, [
      ['For Startups', '/services/mvp-development/'], ['For Enterprises', '/services/custom-software-development/'],
      ['Reviews', 'index.html#testimonials'], ['Careers', 'career.html'],
      ['Contact', contact, 'talk']
    ]]] }
  ];

  function file(href) {
    var cut = href.indexOf('#');
    return (cut < 0 ? href : href.slice(0, cut)).toLowerCase();
  }

  /* `index.html#x` is a page jump from everywhere except index.html, where
     leaving the file name on would reload the page instead of scrolling */
  function resolve(href) {
    var cut = href.indexOf('#');
    if (cut <= 0) return href;
    return file(href) === here ? href.slice(cut) : href;
  }

  function esc(t) {
    return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  }

  function link(label, href, cls, talk) {
    var url = resolve(href);
    var first = url.charAt(0);
    var current = first !== '#' && file(url) === here;
    if (root && first !== '#' && first !== '/' && url.indexOf(root) !== 0) url = root + url;
    return '<a class="' + cls + '" href="' + esc(url) + '"' +
             (current ? ' aria-current="page"' : '') + (talk ? ' data-mnav-talk' : '') + '>' +
             esc(label) +
           '</a>';
  }

  var chevron = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="m3 4.5 3 3 3-3" fill="none" ' +
                'stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  var linksHtml = SECTIONS.map(function (sec, i) {
    if (!sec.groups) {
      return '<div class="m-nav__sec">' + link(sec.label, sec.href, 'm-nav__toggle m-nav__toggle--link') + '</div>';
    }
    var id = 'm-nav-sec-' + i;
    var body = link(sec.all[0], sec.all[1], 'm-nav__all') +
      sec.groups.map(function (g) {
        return '<div class="m-nav__group">' +
                 (g[0] ? '<p class="m-nav__sub">' + esc(g[0]) + '</p>' : '') +
                 '<ul>' + g[1].map(function (it) {
                   return '<li>' + link(it[0], it[1], 'm-nav__item', it[2] === 'talk') + '</li>';
                 }).join('') + '</ul>' +
               '</div>';
      }).join('');
    return '<div class="m-nav__sec">' +
             '<button class="m-nav__toggle" type="button" aria-expanded="false" aria-controls="' + id + '">' +
               esc(sec.label) + chevron +
             '</button>' +
             '<div class="m-nav__body" id="' + id + '"><div class="m-nav__body-in">' + body + '</div></div>' +
           '</div>';
  }).join('');

  /* ---------- Markup ----------
     Appended to <body>, outside .page-shell, so the panel is never clipped by
     the rounded grey frame or by a section's overflow. */
  var drawer = document.createElement('div');
  drawer.className = 'm-nav';
  drawer.id = 'm-nav';
  drawer.setAttribute('aria-hidden', 'true');
  drawer.innerHTML =
    '<div class="m-nav__scrim" data-mnav-close></div>' +
    '<aside class="m-nav__panel" role="dialog" aria-modal="true" aria-label="Main menu">' +
      '<div class="m-nav__head">' +
        '<a class="logo" href="' + root + 'index.html">' +
          '<img class="logo__mark" src="' + root + 'assets/hk-logo.png" alt="HackerKernel">' +
          '<span class="logo__text"><span>Hacker</span><span>Kernel</span></span>' +
        '</a>' +
        '<button class="m-nav__close" type="button" aria-label="Close menu" data-mnav-close>' +
          '<svg viewBox="0 0 24 24" aria-hidden="true">' +
            '<path d="M5 5l14 14M19 5L5 19" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' +
          '</svg>' +
        '</button>' +
      '</div>' +
      '<nav class="m-nav__links" aria-label="Main">' + linksHtml + '</nav>' +
      /* pinned to the bottom of the panel: in view however far the open
         accordion pushes the list */
      '<div class="m-nav__foot">' +
        '<div class="m-nav__btns">' +
          /* an anchor, not a button: on the pages that carry the slide-in
             enquiry form the click handler opens it, and everywhere else the
             href stands on its own */
          '<a class="pill-btn m-nav__cta" href="' + contact + '" data-mnav-talk>' +
            '<span class="pill-btn__label">Book a Call</span>' +
            '<span class="pill-btn__circle"><img src="' + root + 'assets/arrow-btn.svg" alt=""></span>' +
          '</a>' +
          '<a class="m-nav__hire" href="' + root + 'staff-augmentation.html">Hire Developers</a>' +
        '</div>' +
        '<div class="m-nav__reach">' +
          '<a href="mailto:hello@hackerkernel.com">hello@hackerkernel.com</a>' +
          '<a href="tel:+16624434057">+1-662-443-4057</a>' +
          '<a href="tel:+918962239913">+91 896-223-9913</a>' +
        '</div>' +
      '</div>' +
    '</aside>';

  document.body.appendChild(drawer);

  /* The trigger. `.nav-burger` is display:none in the base sheet, so this
     never renders on desktop — where .nav-links or the split-panel overlay
     still own the header. No <img>: assets/menu-icon.svg clips its own bars
     away, so the CSS draws them. */
  var burger = inner.querySelector('.nav-burger');

  if (!burger) {
    burger = document.createElement('button');
    burger.className = 'nav-burger';
    burger.type = 'button';
    burger.setAttribute('aria-label', 'Open menu');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-controls', 'm-nav');
    inner.appendChild(burger);
  }

  /* copy doc §7: the bar carries a small Book a Call button beside the burger.
     display:none above 768 in the sheet, so desktop never sees it */
  var barCta = document.createElement('a');
  barCta.className = 'm-bar-cta';
  barCta.href = contact;
  barCta.setAttribute('data-mnav-talk', '');
  barCta.textContent = 'Book a Call';
  inner.insertBefore(barCta, burger);

  /* ---------- Behaviour ---------- */
  var panel = drawer.querySelector('.m-nav__panel');
  var closeBtn = drawer.querySelector('.m-nav__close');
  var isOpen = false;

  /* `refocus` is what separates a close the reader asked for — Escape, the ✕,
     the scrim — from one the page performed on its own. Following a link or
     growing past the breakpoint must not drag focus back to a burger that is
     no longer where the reader is looking. */
  function setOpen(next, refocus) {
    if (next === isOpen) return;         /* every close path is idempotent */
    isOpen = next;

    drawer.classList.toggle('is-open', next);
    drawer.setAttribute('aria-hidden', next ? 'false' : 'true');
    burger.setAttribute('aria-expanded', next ? 'true' : 'false');
    burger.setAttribute('aria-label', next ? 'Close menu' : 'Open menu');
    document.body.classList.toggle('is-mnav-open', next);

    if (next) {
      Array.prototype.forEach.call(toggles, function (t) {
        t.setAttribute('aria-expanded', 'false');
        t.parentNode.classList.remove('is-open');
      });
      panel.scrollTop = 0;
      closeBtn.focus({ preventScroll: true });
    } else if (refocus) {
      burger.focus({ preventScroll: true });
    }
  }

  burger.addEventListener('click', function () { setOpen(!isOpen, true); });

  /* the scrim and the ✕ both carry data-mnav-close */
  Array.prototype.forEach.call(drawer.querySelectorAll('[data-mnav-close]'), function (el) {
    el.addEventListener('click', function () { setOpen(false, true); });
  });

  /* follow the link, then let the panel slide out behind it — an in-page
     target would otherwise be scrolled to under a drawer still covering it */
  Array.prototype.forEach.call(drawer.querySelectorAll('a'), function (link) {
    link.addEventListener('click', function () { setOpen(false, false); });
  });

  /* The drawer is the only way to the enquiry form on mobile, on the pages
     that have one. Script.js publishes it as window.hkOpenTalk; where it is
     absent the anchor's own #contact href is left to run.

     The timer lets the panel finish sliding out first and puts the call past
     the click that triggered it — the form's own outside-click handler would
     otherwise see this anchor as "outside" and shut it again immediately. */
  Array.prototype.forEach.call(document.querySelectorAll('[data-mnav-talk]'), function (talk) {
    talk.addEventListener('click', function (e) {
      var ready = typeof window.hkOpenTalk === 'function';
      /* a tap can land before Script.js, which loads after this file, has
         published the form: hold it until the page is ready, not jump */
      var pending = !ready && document.readyState === 'loading' && document.getElementById('talk-form');
      if (!ready && !pending) return;
      e.preventDefault();
      /* from the bar there is no panel to wait for — only the click to clear */
      var wait = drawer.contains(talk) ? 340 : 0;
      var openForm = function () {
        window.setTimeout(function () {
          if (typeof window.hkOpenTalk === 'function') window.hkOpenTalk(true);
          else location.hash = contact.slice(contact.indexOf('#'));   /* Script.js never arrived */
        }, wait);
      };
      if (ready) openForm();
      else document.addEventListener('DOMContentLoaded', openForm, { once: true });
    });
  });

  /* Accordions: one section open at a time, as on desktop. The body animates
     on grid-template-rows (0fr -> 1fr) in the sheet, so no height is measured
     here. */
  var toggles = drawer.querySelectorAll('.m-nav__toggle[aria-controls]');

  Array.prototype.forEach.call(toggles, function (btn) {
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') !== 'true';
      Array.prototype.forEach.call(toggles, function (other) {
        var on = other === btn && open;
        other.setAttribute('aria-expanded', on ? 'true' : 'false');
        other.parentNode.classList.toggle('is-open', on);
      });
    });
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && isOpen) setOpen(false, true);
  });

  /* the panel is aria-modal, and the page behind the scrim is still in the
     tab order — Tab has to come back round rather than walk out onto it */
  panel.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab') return;

    var stops = panel.querySelectorAll('a[href], button');
    if (!stops.length) return;

    var first = stops[0];
    var last = stops[stops.length - 1];

    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });

  /* rotating to a desktop width with the drawer open would strand the scroll
     lock on a body that no longer has a panel over it */
  window.addEventListener('resize', function () {
    if (window.innerWidth > 1024) setOpen(false, false);
  });
})();
