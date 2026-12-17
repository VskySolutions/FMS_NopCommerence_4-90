/*
 * FMS theme scripts (nopCommerce 4.90)
 *  - Main menu overflow: category links that would wrap move into a "More" dropdown on desktop.
 */
(function ($) {
  'use strict';
  if (!$) return;

  /* ---------- Main menu overflow ---------- */
  // Category names are long; on desktop, items that would wrap to a second row
  // move into a "More" dropdown so the bar stays one clean line.
  function initMenuOverflow() {
    var $menu = $('.header-menu .menu').first();
    var $items = $menu.children('.menu__item');
    if (!$items.length) return;
    var $more = $('<div class="menu__item menu-dropdown fms-menu-more" role="menuitem">' +
      '<div class="menu__item-toggle" aria-haspopup="menu" tabindex="0"><span class="menu__link">More</span></div>' +
      '<div class="menu__list-view" role="menu" aria-label="More categories"></div></div>');
    var $list = $more.children('.menu__list-view');

    function layout() {
      $items.each(function () { $menu.append(this); });
      $more.detach();
      if (window.innerWidth < 1001) return;
      var firstTop = $items.first().position().top;
      var wraps = function () { return $menu.children('.menu__item').last().position().top > firstTop + 4; };
      if (!wraps()) return;
      $menu.append($more);
      for (var i = $items.length - 1; i >= 0 && wraps(); i--) {
        $list.prepend($items[i]);
      }
    }

    var timer;
    $(window).on('resize', function () { clearTimeout(timer); timer = setTimeout(layout, 120); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
    layout();
  }

  $(function () {
    initMenuOverflow();
  });
})(window.jQuery);

/* ---------- Cart count badge ----------
 * nopCommerce writes the cart count as "(2)" and rewrites it after an ajax add-to-cart.
 * Show just the number, and mark the badge empty at 0 so it can hide. */
(function () {
  'use strict';
  function tidy(el) {
    var n = (el.textContent || '').replace(/[^\d]/g, '');
    var clean = n || '0';
    if (el.textContent !== clean) el.textContent = clean;
    el.setAttribute('data-count', clean);
  }
  function init() {
    var els = document.querySelectorAll('.fms-header .cart-qty');
    Array.prototype.forEach.call(els, function (el) {
      tidy(el);
      if (window.MutationObserver) {
        new MutationObserver(function () { tidy(el); })
          .observe(el, { childList: true, characterData: true, subtree: true });
      }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

/* ---------- Account menu ----------
 * Mouse: CSS opens it on hover and the icon still goes to My account.
 * Touch: the first tap opens the menu instead of navigating. Escape or a tap elsewhere closes it.
 * Keyboard focus opens it through :focus-within. Escape adds is-dismissed, which keeps it closed
 * while focus stays on the icon, until focus or the mouse leaves. */
(function () {
  'use strict';
  function init() {
    var box = document.querySelector('.fms-header .fms-account');
    if (!box) return;
    var toggle = box.querySelector('.fms-account__toggle');
    var canHover = window.matchMedia && window.matchMedia('(hover: hover)').matches;
    function set(open) {
      box.classList.toggle('is-open', open);
      if (open) box.classList.remove('is-dismissed');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    function reset() { box.classList.remove('is-dismissed'); set(false); }
    toggle.addEventListener('click', function (e) {
      if (canHover) return;
      if (!box.classList.contains('is-open')) { e.preventDefault(); set(true); }
    });
    box.addEventListener('mouseenter', function () {
      if (canHover && !box.classList.contains('is-dismissed')) toggle.setAttribute('aria-expanded', 'true');
    });
    box.addEventListener('mouseleave', function () { if (canHover) reset(); });
    box.addEventListener('focusin', function () {
      if (!box.classList.contains('is-dismissed')) toggle.setAttribute('aria-expanded', 'true');
    });
    box.addEventListener('focusout', function (e) { if (!box.contains(e.relatedTarget)) reset(); });
    // pointerdown, not click: iOS Safari sends no click for a tap on plain content.
    // Blur too, or :focus-within keeps the menu open after the tap that opened it.
    document.addEventListener('pointerdown', function (e) {
      if (box.contains(e.target)) return;
      set(false);
      if (box.contains(document.activeElement)) document.activeElement.blur();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && (box.classList.contains('is-open') || box.contains(document.activeElement))) {
        set(false);
        box.classList.add('is-dismissed');
        if (box.contains(document.activeElement)) toggle.focus();
      }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

/* ---------- Hero slider: fade per slide ----------
 * Swiper puts a slide's Title on its image. Title "fade" gives that slide the navy fade (plain photos)
 * and is removed so it doesn't show as a tooltip. Other titles stay. Swiper 11 loop moves slides, it
 * doesn't clone them, and it runs before DOM ready, so one pass covers every slide. */
(function () {
  'use strict';
  function init() {
    var els = document.querySelectorAll('.fms-hero2__media--slider .swiper-slide [title]');
    Array.prototype.forEach.call(els, function (el) {
      if (el.getAttribute('title').trim().toLowerCase() !== 'fade') return;
      el.closest('.swiper-slide').classList.add('fms-slide--fade');
      el.removeAttribute('title');
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
