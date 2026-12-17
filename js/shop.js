/* Munum Fragrances: shop-admin features (menus, banners, redirects, theme, contact form).
   Runs only when settings.orderApiUrl points at the shop admin. Every call fails quietly:
   if the admin is down, the site simply looks as it does without it. */
(function () {
  "use strict";
  var B = window.BRAND || {};
  var API = String(B.orderApiUrl || "").replace(/\/+$/, "");
  if (!API) return;

  var $ = function (s, r) { return (r || document).querySelector(s); };
  function get(path) {
    return fetch(API + path, { headers: { Accept: "application/json" } }).then(function (r) { if (!r.ok) throw new Error(path + " " + r.status); return r.json(); });
  }
  // Only links that cannot run script. Anything else (javascript:, data:) is dropped.
  function safeUrl(u) { return /^(https?:\/\/|\/|#|mailto:|tel:)/i.test(String(u || "")) ? String(u) : null; }
  function link(label, url) {
    var u = safeUrl(url); if (!u) return null;
    var a = document.createElement("a"); a.href = u; a.textContent = label;
    if (/^https?:/i.test(u) && u.indexOf(location.origin) !== 0) { a.target = "_blank"; a.rel = "noopener"; }
    return a;
  }
  function hexOk(c) { return /^#[0-9a-f]{3,8}$/i.test(String(c || "")); }

  /* ---- redirects: send visitors from an old address to the new one ---- */
  get("/api/redirects").then(function (list) {
    var base = location.pathname.replace(/[^\/]*$/, "");               // folder the site is served from
    var here = [location.pathname, "/" + location.pathname.slice(base.length), location.hash ? "/" + location.hash : null];
    for (var i = 0; i < list.length; i++) {
      if (here.indexOf(list[i].from_path) < 0) continue;
      var to = safeUrl(list[i].to_url); if (!to) return;
      try { navigator.sendBeacon(API + "/api/redirects/hit?from_path=" + encodeURIComponent(list[i].from_path)); } catch (e) {}   // no body or JSON header, so no CORS preflight to be cancelled by the redirect
      location.replace(to); return;
    }
  }).catch(function () {});

  /* ---- theme: colours from Settings > Branding ---- */
  get("/api/config").then(function (c) {
    var t = c.theme || {}, root = document.documentElement.style;
    if (hexOk(t.accent)) root.setProperty("--gold", t.accent);
    if (hexOk(t.primary)) root.setProperty("--ink", t.primary);
  }).catch(function () {});

  /* ---- menus ---- */
  get("/api/navigation").then(function (n) {
    var nav = $("#nav");
    if (nav && n.header && n.header.length) {
      var made = n.header.map(function (i) { return link(i.label, i.url); }).filter(Boolean);
      if (made.length) { nav.textContent = ""; made.forEach(function (a) { nav.appendChild(a); }); }
    }
    var care = $("#footCare");
    if (care && n.footer && n.footer.length) {
      var h = $("h3", care);
      var madeF = n.footer.map(function (i) { return link(i.label, i.url); }).filter(Boolean);
      if (madeF.length) { care.textContent = ""; if (h) care.appendChild(h); madeF.forEach(function (a) { care.appendChild(a); }); }
    }
    addContactLink();
  }).catch(addContactLink);

  /* ---- banner slider: pictures or short silent clips, set in the admin (Banners, position "Slider") ---- */
  function el(tag, cls, txt) { var n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; }
  function buildSlider(items) {
    var root = el("section", "shop-slider"); root.setAttribute("aria-roledescription", "carousel"); root.setAttribute("aria-label", "Offers");
    if (items.some(function (b) { return b.mobile_image && safeUrl(b.mobile_image); })) root.classList.add("has-mob");
    var track = el("div", "ss-track"); track.setAttribute("aria-live", "off"); root.appendChild(track);
    var slideEls = items.map(function (b, i) {
      var s = el("div", "ss-slide"); s.setAttribute("role", "group"); s.setAttribute("aria-roledescription", "slide"); s.setAttribute("aria-label", (i + 1) + " of " + items.length);
      var media;
      if (b.mobile_image && safeUrl(b.mobile_image)) s.classList.add("has-m");
      if (b.video && safeUrl(b.video)) {
        media = el("video", "ss-media"); media.muted = true; media.loop = true; media.playsInline = true; media.preload = i ? "none" : "metadata";
        media.setAttribute("muted", ""); media.setAttribute("playsinline", ""); media.setAttribute("aria-hidden", "true"); media.tabIndex = -1;
        if (safeUrl(b.image)) media.poster = b.image;
        var src = el("source"); src.src = b.video; media.appendChild(src);
      } else {
        media = document.createElement("picture");
        if (b.mobile_image && safeUrl(b.mobile_image)) { var so = el("source"); so.media = "(max-width:640px)"; so.srcset = b.mobile_image; media.appendChild(so); }
        if (/-full\.webp(\?|$)/.test(String(b.image || "")) && safeUrl(b.image)) {      // wide, short windows get the 2.4:1 version of the same banner, so it spans the full width
          var sw = el("source"); sw.media = "(min-width:641px) and (min-aspect-ratio:19/10)"; sw.srcset = String(b.image).replace(/-full\.webp/, "-wide.webp"); media.appendChild(sw); s.classList.add("has-wide");
        }
        var im = el("img", "ss-media"); im.src = b.image; im.alt = b.show_text === false ? b.title : ""; im.decoding = "async"; if (i) im.loading = "lazy";
        media.appendChild(im);
        // wide, short windows show the whole picture (see .ss-slide::before in styles.css), with a blurred copy filling the sides
        if (safeUrl(b.image)) s.style.setProperty("--ss-bg", 'url("' + String(b.image).replace(/["\\\r\n]/g, encodeURIComponent) + '")');
      }
      s.appendChild(media);
      var showText = b.show_text !== false, btn = b.link && b.button_text ? link(b.button_text, b.link) : null;
      if (showText || btn) {
        var copy = el("div", "ss-copy");
        if (showText) {
          var box = el("div", "ss-text"); box.appendChild(el("h2", "", b.title));
          if (b.subtitle) box.appendChild(el("p", "", b.subtitle));
          copy.appendChild(box);
        }
        if (btn) { btn.className = "btn btn-gold ss-btn"; copy.appendChild(btn); }
        s.appendChild(copy);
      }
      var hit = b.link && link(b.title, b.link);      // the whole banner is tappable
      if (hit) { hit.className = "ss-hit"; hit.textContent = ""; hit.setAttribute("aria-label", b.title); if (btn) { hit.tabIndex = -1; hit.setAttribute("aria-hidden", "true"); } s.appendChild(hit); }
      track.appendChild(s); return s;
    });
    if (items.length < 2) { startVideo(slideEls[0]); return root; }

    var cur = 0, timer = null, paused = false, userPaused = false;
    var prev = el("button", "ss-arrow ss-prev", "‹"), next = el("button", "ss-arrow ss-next", "›");
    prev.type = next.type = "button"; prev.setAttribute("aria-label", "Previous offer"); next.setAttribute("aria-label", "Next offer");
    var bar = el("div", "ss-bar"), dots = el("div", "ss-dots");
    var dotEls = items.map(function (b, i) { var d = el("button", "ss-dot"); d.type = "button"; d.setAttribute("aria-label", "Show offer " + (i + 1)); d.addEventListener("click", function () { go(i, true); }); dots.appendChild(d); return d; });
    var pause = el("button", "ss-pause"); pause.type = "button"; pause.setAttribute("aria-label", "Pause the slideshow");
    bar.appendChild(dots); bar.appendChild(pause); root.appendChild(prev); root.appendChild(next); root.appendChild(bar);

    function startVideo(s) { var v = s && s.querySelector("video"); if (v) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } }
    function show(i) {
      cur = i;
      slideEls.forEach(function (s, k) { var v = s.querySelector("video"); if (v && k !== i) v.pause(); });
      dotEls.forEach(function (d, k) { if (k === i) d.setAttribute("aria-current", "true"); else d.removeAttribute("aria-current"); });
      startVideo(slideEls[i]);
    }
    function go(i, byUser) {
      i = (i + items.length) % items.length;
      if (byUser) { userPaused = true; sync(); }
      track.scrollTo({ left: i * track.clientWidth, behavior: window.matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" });
      show(i);
    }
    prev.addEventListener("click", function () { go(cur - 1, true); });
    next.addEventListener("click", function () { go(cur + 1, true); });
    track.addEventListener("scroll", function () {       // a swipe or an arrow: follow the slide that is now showing
      var i = Math.round(track.scrollLeft / track.clientWidth); if (i !== cur && i >= 0 && i < items.length) show(i);
    }, { passive: true });
    track.addEventListener("touchstart", function () { userPaused = true; sync(); }, { passive: true });
    function tick() { if (!paused && !userPaused && !document.hidden) go(cur + 1, false); }
    function sync() { clearInterval(timer); timer = null; pause.classList.toggle("is-off", userPaused); pause.setAttribute("aria-label", userPaused ? "Play the slideshow" : "Pause the slideshow"); if (!userPaused && !reduced) timer = setInterval(tick, 6000); }
    pause.addEventListener("click", function () { userPaused = !userPaused; sync(); });
    root.addEventListener("mouseenter", function () { paused = true; }); root.addEventListener("mouseleave", function () { paused = false; });
    root.addEventListener("focusin", function () { paused = true; }); root.addEventListener("focusout", function () { paused = false; });
    window.addEventListener("resize", function () { track.scrollTo({ left: cur * track.clientWidth, behavior: "auto" }); });
    var reduced = window.matchMedia("(prefers-reduced-motion:reduce)").matches;
    if (reduced) userPaused = true;
    function warm() { slideEls.forEach(function (s) { var im = s.querySelector("img"); if (im) { im.loading = "eager"; if (im.decode) im.decode().catch(function () {}); } }); }   // fetch the other pictures once the page is done, so a swipe never lands on a blank slide
    if (document.readyState === "complete") setTimeout(warm, 300); else window.addEventListener("load", function () { setTimeout(warm, 300); });
    sync(); show(0);
    return root;
  }

  /* ---- banners ---- */
  var preBanners = window.__bn && API === "https://admin.munumfragrances.com" ? window.__bn : null;   // started by index.html, in parallel with the page's own files
  (preBanners ? preBanners.then(function (l) { return l || get("/api/banners"); }) : get("/api/banners")).then(function (list) {
    var strip = list.filter(function (b) { return b.position === "strip"; })[0];
    if (strip) {
      var bar = document.createElement("div"); bar.className = "shop-strip"; bar.setAttribute("role", "region"); bar.setAttribute("aria-label", "Announcement");
      var a = strip.link && link(strip.title, strip.link);
      if (a) bar.appendChild(a); else bar.textContent = strip.title;
      document.body.insertBefore(bar, document.body.firstChild); document.documentElement.classList.add("has-strip");
    }
    var before = $("#collection");
    var slides = list.filter(function (b) { return b.position === "hero" && b.image && safeUrl(b.image); });
    var blocks = list.filter(function (b) { return b.position === "promo"; });
    var main = $("main");                                    // the slider is the first thing under the header
    if (slides.length && main) { var sl = buildSlider(slides); sl.classList.add("ss-top"); main.insertBefore(sl, main.firstChild); }
    document.documentElement.classList.remove("pre-slider");   // the real slider now holds that space
    try { if (slides.length) localStorage.setItem("mun_bn", JSON.stringify({ d: slides[0].image, m: slides[0].mobile_image || slides[0].image })); else localStorage.setItem("mun_bn", "{}"); } catch (e) {}   // "{}" = last time there was no slider, so do not hold space for one
    if (blocks.length && before) {
      var sec = document.createElement("section"); sec.className = "shop-banners"; sec.setAttribute("aria-label", "Offers");
      blocks.forEach(function (b) {
        var card = document.createElement("div"); card.className = "shop-banner";
        if (b.image && safeUrl(b.image)) { var im = document.createElement("img"); im.src = b.image; im.alt = ""; im.loading = "lazy"; card.appendChild(im); }
        var box = document.createElement("div");
        var h = document.createElement("h2"); h.textContent = b.title; box.appendChild(h);
        if (b.subtitle) { var p = document.createElement("p"); p.textContent = b.subtitle; box.appendChild(p); }
        var l = b.link && link(b.button_text || "Shop now", b.link); if (l) { l.className = "btn btn-gold"; box.appendChild(l); }
        card.appendChild(box); sec.appendChild(card);
      });
      before.parentNode.insertBefore(sec, before);
    }
  }).catch(function () { document.documentElement.classList.remove("pre-slider"); });

  /* ---- contact form ---- */
  var dlg;
  function buildContact() {
    dlg = document.createElement("dialog"); dlg.className = "drawer order"; dlg.setAttribute("aria-labelledby", "contactTitle");
    dlg.innerHTML =
      '<div class="drawer-head"><h2 id="contactTitle">Contact us</h2><button class="close" type="button" data-close aria-label="Close">&times;</button></div>' +
      '<form class="drawer-body order-form" novalidate>' +
        '<p class="cart-error" role="alert" hidden></p>' +
        '<label>Your name<input name="name" autocomplete="name" required maxlength="120"></label>' +
        '<label>Email<input name="email" type="email" autocomplete="email" required maxlength="190"></label>' +
        '<label>Phone (optional)<input name="phone" type="tel" autocomplete="tel" maxlength="30"></label>' +
        '<label>Subject (optional)<input name="subject" maxlength="160"></label>' +
        '<label>Message<textarea name="message" rows="5" required maxlength="3000"></textarea></label>' +
        '<input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">' +
        '<button class="btn btn-gold block" type="submit">Send message</button></form>' +
      '<div class="drawer-body order-done" hidden><h3>Thank you</h3><p>We have your message and will reply by email.</p><button class="btn btn-gold block" type="button" data-close>Close</button></div>';
    document.body.appendChild(dlg);
    var form = $("form", dlg), err = $(".cart-error", dlg), done = $(".order-done", dlg), busy = false;
    dlg.addEventListener("click", function (e) { if (e.target === dlg || e.target.closest("[data-close]")) dlg.close(); });
    form.addEventListener("submit", function (e) {
      e.preventDefault(); if (busy) return;
      var f = form.elements, re = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
      if (!f.name.value.trim() || !re.test(f.email.value.trim()) || f.message.value.trim().length < 5) {
        err.textContent = "Please add your name, a valid email and a short message."; err.hidden = false; return;
      }
      err.hidden = true; busy = true;
      fetch(API + "/api/contact", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ name: f.name.value.trim(), email: f.email.value.trim(), phone: f.phone.value.trim() || null, subject: f.subject.value.trim() || null, message: f.message.value.trim(), website: f.website.value }) })
        .then(function (r) { if (!r.ok) throw new Error(r.status); form.hidden = true; form.reset(); done.hidden = false; })
        .catch(function () { err.textContent = "We could not send your message. Please try again in a moment."; err.hidden = false; })
        .then(function () { busy = false; });
    });
  }
  function openContact(e) {
    if (e) e.preventDefault();
    if (!dlg) buildContact();
    $("form", dlg).hidden = false; $(".order-done", dlg).hidden = true; $(".cart-error", dlg).hidden = true;
    dlg.showModal();
  }
  function addContactLink() {
    var care = $("#footCare"); if (!care) return;
    var a = Array.prototype.slice.call(care.querySelectorAll("a")).filter(function (x) { return /contact/i.test(x.textContent); })[0];
    if (!a) { a = document.createElement("a"); a.textContent = "Contact us"; care.appendChild(a); }
    a.removeAttribute("data-soon"); a.href = "#contact"; a.onclick = openContact;
  }
  addContactLink();

  /* ---- anonymous visit counts for the shop's conversion report ----
     No cookies and nothing personal: a random id kept only for this tab, and the step reached. Off when the browser says Do Not Track. */
  (function () {
    if (navigator.doNotTrack === "1" || window.doNotTrack === "1") { window.munumTrack = function () {}; return; }
    var sid; try { sid = sessionStorage.getItem("mf_sid"); } catch (e) {}
    if (!sid) {
      sid = Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(12)), function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
      try { sessionStorage.setItem("mf_sid", sid); } catch (e) {}
    }
    var sent = {};
    function source() {
      var q = new URLSearchParams(location.search).get("utm_source");
      if (q) return q;
      try { var h = new URL(document.referrer).hostname.replace(/^www\./, ""); return h && h !== location.hostname ? h : null; } catch (e) { return null; }
    }
    window.munumTrack = function (event) {
      if (sent[event]) return; sent[event] = true;
      var body = { sid: sid, event: event }; if (event === "visit") body.source = source();
      fetch(API + "/api/track", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(body), keepalive: true }).catch(function () {});
    };
    window.munumTrack("visit");
  })();
})();
