/* Anton Chernysh — portfolio. No dependencies. */
(function () {
  "use strict";

  var root = document.documentElement;
  root.classList.add("js");

  /* ---------------------------------------------------------------- theme */
  var STORE = "ac-theme";
  function stored() { try { return localStorage.getItem(STORE); } catch (e) { return null; } }
  function store(v) { try { localStorage.setItem(STORE, v); } catch (e) {} }

  /* dark is the default: the stored choice wins, otherwise stay dark */
  var currentTheme = stored() === "light" ? "light" : "dark";
  root.setAttribute("data-theme", currentTheme);

  var themeBtn = document.getElementById("theme-toggle");
  function syncThemeLabel(theme) {
    if (!themeBtn) { return; }
    var label = "Switch to " + (theme === "light" ? "dark" : "light") + " theme";
    themeBtn.setAttribute("aria-label", label);
    themeBtn.setAttribute("title", label);
  }
  syncThemeLabel(currentTheme);

  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
      root.setAttribute("data-theme", next);
      store(next);
      syncThemeLabel(next);
    });
  }

  /* ------------------------------------------------------------------ nav */
  var menuBtn = document.getElementById("menu-toggle");
  var nav = document.getElementById("primary-nav");
  if (menuBtn && nav) {
    function setNavOpen(open) {
      nav.setAttribute("data-open", open ? "true" : "false");
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    }
    menuBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      setNavOpen(nav.getAttribute("data-open") !== "true");
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) { setNavOpen(false); }
    });
    document.addEventListener("click", function (e) {
      if (nav.getAttribute("data-open") === "true" && !nav.contains(e.target) && e.target !== menuBtn) {
        setNavOpen(false);
      }
    });
    document.addEventListener("keydown", function (e) {
      if ((e.key === "Escape" || e.key === "Esc") && nav.getAttribute("data-open") === "true") {
        setNavOpen(false);
        menuBtn.focus();
      }
    });
  }

  /* active-section scrollspy for header jump links */
  if (nav && "IntersectionObserver" in window) {
    var navLinks = Array.prototype.slice.call(nav.querySelectorAll('a[href^="#"]'));
    var sections = navLinks.map(function (a) {
      return document.getElementById(a.getAttribute("href").slice(1));
    }).filter(Boolean);

    if (sections.length) {
      var activeId = null;
      var spy = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) { activeId = entry.target.id; }
        });
        if (!activeId) { return; }
        navLinks.forEach(function (a) {
          var on = a.getAttribute("href") === "#" + activeId;
          a.classList.toggle("is-active", on);
          if (on) { a.setAttribute("aria-current", "location"); }
          else { a.removeAttribute("aria-current"); }
        });
      }, { rootMargin: "-20% 0px -65% 0px", threshold: 0 });
      sections.forEach(function (sec) { spy.observe(sec); });
    }
  }

  /* --------------------------------------------------------------- reveal */
  /* Only animate elements genuinely below the fold on initial load so
     above-the-fold content and tall headless/search-crawler viewports
     never start hidden at opacity: 0. */
  var revealables = document.querySelectorAll(".reveal");
  if (revealables.length && "IntersectionObserver" in window) {
    var vh = window.innerHeight || document.documentElement.clientHeight || 0;
    var belowFold = [];
    revealables.forEach(function (el) {
      if (el.getBoundingClientRect().top > vh) {
        belowFold.push(el);
      }
    });
    if (belowFold.length) {
      belowFold.forEach(function (el) { el.classList.add("will-reveal"); });
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) { entry.target.classList.add("is-in"); io.unobserve(entry.target); }
        });
      }, { rootMargin: "0px 0px 40px 0px", threshold: 0.01 });
      belowFold.forEach(function (el) { io.observe(el); });
    }
  }

  /* --------------------------------------------------------------- print */
  document.querySelectorAll("[data-print]").forEach(function (btn) {
    btn.addEventListener("click", function () { window.print(); });
  });

  /* ----------------------------------------------------------------- year */
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });

  /* ------------------------------------------------------------ carousel */
  var track = document.getElementById("projects-track");
  if (track) {
    var prevBtn = document.getElementById("carousel-prev");
    var nextBtn = document.getElementById("carousel-next");
    var statusEl = document.getElementById("carousel-status");
    var cards = track.querySelectorAll(".card");
    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    var step = function () {
      var card = cards[0];
      if (!card) { return track.clientWidth * 0.8; }
      var cs = getComputedStyle(track);
      var gap = parseFloat(cs.columnGap || cs.gap || "16") || 16;
      return card.getBoundingClientRect().width + gap;
    };
    var go = function (dir) {
      track.scrollBy({ left: dir * step(), behavior: reduceMotion ? "auto" : "smooth" });
    };
    var sync = function () {
      var max = track.scrollWidth - track.clientWidth - 1;
      if (prevBtn) { prevBtn.setAttribute("aria-disabled", track.scrollLeft <= 1 ? "true" : "false"); }
      if (nextBtn) { nextBtn.setAttribute("aria-disabled", track.scrollLeft >= max ? "true" : "false"); }
      if (statusEl && cards.length) {
        var idx = Math.min(cards.length, Math.max(1, Math.round(track.scrollLeft / step()) + 1));
        statusEl.textContent = idx + " / " + cards.length;
      }
    };

    if (prevBtn) { prevBtn.addEventListener("click", function () { go(-1); }); }
    if (nextBtn) { nextBtn.addEventListener("click", function () { go(1); }); }
    track.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
    });
    track.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    sync();
  }

  /* -------------------------------------------------------------- gallery */
  /* One photo or video at a time, with prev/next arrows and arrow keys. */
  document.querySelectorAll("[data-gallery]").forEach(function (gallery) {
    var slides = gallery.querySelectorAll(".gallery-slide");
    var prev = gallery.querySelector(".gallery-prev");
    var next = gallery.querySelector(".gallery-next");
    var counter = gallery.querySelector(".gallery-count");
    if (slides.length < 2) {
      if (prev) { prev.hidden = true; }
      if (next) { next.hidden = true; }
      if (counter) { counter.hidden = true; }
      return;
    }
    var current = 0;
    function show(index) {
      current = (index + slides.length) % slides.length;
      slides.forEach(function (slide, i) {
        var on = i === current;
        slide.classList.toggle("is-active", on);
        slide.setAttribute("aria-hidden", on ? "false" : "true");
        /* a hidden video keeps playing its sound unless it is paused */
        if (!on) {
          slide.querySelectorAll("video").forEach(function (v) { v.pause(); });
          /* reloading a YouTube embed without autoplay is the only way to stop it from outside */
          slide.querySelectorAll('iframe[src*="autoplay=1"]').forEach(function (f) {
            f.src = f.src.replace("autoplay=1", "autoplay=0");
          });
        }
      });
      if (counter) { counter.textContent = (current + 1) + " / " + slides.length; }
    }
    if (prev) { prev.addEventListener("click", function () { show(current - 1); }); }
    if (next) { next.addEventListener("click", function () { show(current + 1); }); }
    gallery.addEventListener("keydown", function (e) {
      /* keep the arrows for the video's own seek bar when it has focus */
      if (e.target.tagName === "VIDEO") { return; }
      if (e.key === "ArrowLeft") { e.preventDefault(); e.stopPropagation(); show(current - 1); }
      else if (e.key === "ArrowRight") { e.preventDefault(); e.stopPropagation(); show(current + 1); }
    });
    show(0);
  });

  /* ------------------------------------------------------ youtube facades */
  document.querySelectorAll("[data-yt]").forEach(function (box) {
    var btn = box.querySelector("button");
    if (!btn) { return; }
    btn.addEventListener("click", function () {
      var frame = document.createElement("iframe");
      frame.src = "https://www.youtube-nocookie.com/embed/" + box.getAttribute("data-yt") + "?autoplay=1&rel=0";
      frame.title = box.getAttribute("data-yt-title") || "Video";
      frame.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture";
      frame.setAttribute("allowfullscreen", "");
      box.textContent = "";
      box.appendChild(frame);
    });
  });

  /* ------------------------------------------------------ image lightbox */
  /* Every content image opens enlarged in a dialog of its own. Wrapped in a
     real <button> so the affordance is focusable, not just clickable. */
  function initLightbox() {
    var SELECTOR = ".portrait img, .card-media img, .gallery-slide img, .stills img, .comp-media img";
    var sources = Array.prototype.slice.call(document.querySelectorAll(SELECTOR)).filter(function (img) {
      /* the YouTube facades are click-to-play: leave their posters alone */
      return !img.closest("[data-yt], a, button");
    });
    if (!sources.length) { return; }

    var box = document.createElement("div");
    box.className = "lightbox";
    box.id = "lightbox";
    box.hidden = true;
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", "Enlarged image");
    box.innerHTML =
      '<button class="lightbox-close" type="button" aria-label="Close the enlarged image">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">' +
      '<path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
      '<img alt="">';
    document.body.appendChild(box);

    var big = box.querySelector("img");
    var closeBtn = box.querySelector(".lightbox-close");
    var pinned = null;

    function open(img, trigger) {
      big.setAttribute("src", img.currentSrc || img.getAttribute("src"));
      big.setAttribute("alt", img.getAttribute("alt") || "");
      /* pixel art stays pixel art when it is enlarged */
      big.style.imageRendering = getComputedStyle(img).imageRendering === "pixelated" ? "pixelated" : "";
      pinned = trigger;
      box.hidden = false;
      root.classList.add("lightbox-open");
      document.body.classList.add("lightbox-open");
      closeBtn.focus();
    }

    function close() {
      if (box.hidden) { return; }
      box.hidden = true;
      big.removeAttribute("src");
      root.classList.remove("lightbox-open");
      document.body.classList.remove("lightbox-open");
      if (pinned && pinned.focus) { pinned.focus(); }
      pinned = null;
    }

    sources.forEach(function (img) {
      var trigger = document.createElement("button");
      trigger.type = "button";
      trigger.className = "zoom-trigger";
      trigger.setAttribute("aria-label", "Enlarge image: " + (img.getAttribute("alt") || "screenshot"));
      img.parentNode.insertBefore(trigger, img);
      trigger.appendChild(img);
      trigger.addEventListener("click", function () { open(img, trigger); });
    });

    /* any click inside the overlay dismisses it — the whole surface is zoom-out */
    box.addEventListener("click", function () { close(); });
    document.addEventListener("keydown", function (e) {
      if (box.hidden) { return; }
      if (e.key === "Escape" || e.key === "Esc") { e.preventDefault(); close(); }
      else if (e.key === "Tab") { e.preventDefault(); closeBtn.focus(); }
    });
  }
  initLightbox();

  /* ------------------------------------------------------------ back to top */
  var toTop = document.querySelector(".to-top");
  if (toTop) {
    function syncToTop() {
      var scrollable = document.documentElement.scrollHeight > window.innerHeight + 160;
      toTop.hidden = !scrollable || window.scrollY < 360;
    }
    syncToTop();
    window.addEventListener("scroll", syncToTop, { passive: true });
    window.addEventListener("resize", syncToTop);

    toTop.addEventListener("click", function (e) {
      var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" });
      /* keyboard activation moves focus back to the top; a mouse click does not need the ring */
      var brand = document.querySelector(".brand");
      if (e.detail === 0 && brand && brand.focus) { brand.focus({ preventScroll: true }); }
    });
  }

})();
