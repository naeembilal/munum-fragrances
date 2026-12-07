/* Munum Fragrances — app logic. Reads window.BRAND / PRODUCTS / FAMILIES /
   PLACEHOLDER_CONTENT from data.js. No build step, no dependencies. */
(function () {
  "use strict";
  document.documentElement.classList.add("js");

  var B = window.BRAND, P = window.PRODUCTS, F = window.FAMILIES, PH = window.PLACEHOLDER_CONTENT;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var byId = {}; P.forEach(function (p) { byId[p.id] = p; });

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function money(n) {
    var v;
    try { v = new Intl.NumberFormat(B.locale, { maximumFractionDigits: 0 }).format(n); }
    catch (e) { v = String(Math.round(n)); }
    return B.currency + " " + v;
  }
  function grad(p) {
    var c = p.palette.colors;
    return "--a1:" + c[0] + ";--a2:" + c[1] + ";--a3:" + c[2];
  }

  /* ---------------- toast ---------------- */
  // The toast is a manual popover so it renders in the top layer, above open <dialog>s.
  var toastEl = $("#toast"), toastT, toastHideT;
  var hasPopover = typeof toastEl.showPopover === "function";
  if (hasPopover) toastEl.setAttribute("popover", "manual");
  function toast(msg, isErr) {
    toastEl.textContent = msg;
    toastEl.classList.toggle("err", !!isErr);
    clearTimeout(toastT); clearTimeout(toastHideT);
    if (hasPopover) {
      try { if (!toastEl.matches(":popover-open")) toastEl.showPopover(); } catch (e) { hasPopover = false; }
    }
    requestAnimationFrame(function () { toastEl.classList.add("on"); });
    toastT = setTimeout(function () {
      toastEl.classList.remove("on");
      if (hasPopover) toastHideT = setTimeout(function () { try { toastEl.hidePopover(); } catch (e) {} }, 450);
    }, 2800);
  }

  /* ---------------- cart store ---------------- */
  var cart = {};   // { "productId@ml": qty }
  var storageOK = true;

  // Sizes: each product has a sizes[] list (data.js). A size can be listed but not yet orderable.
  var selSize = {};   // productId -> chosen ml
  function orderable(s) { return s.available !== false && s.price != null; }
  function firstOrderable(p) { return p.sizes.filter(orderable)[0] || p.sizes[0]; }
  function curSize(p) {
    return p.sizes.filter(function (s) { return s.ml === selSize[p.id] && orderable(s); })[0] || firstOrderable(p);
  }
  function lineKey(id, ml) { return id + "@" + ml; }
  // "she-rules@50" -> { p, s, key }. A legacy cart key without "@" maps to the first orderable size.
  function parseKey(k) {
    k = String(k);
    var at = k.lastIndexOf("@"), id = at < 0 ? k : k.slice(0, at), p = byId[id];
    if (!p) return null;
    var s = at < 0 ? firstOrderable(p) : p.sizes.filter(function (x) { return x.ml === parseInt(k.slice(at + 1), 10); })[0];
    return s && orderable(s) ? { p: p, s: s, key: lineKey(id, s.ml) } : null;
  }

  function loadCart() {
    try {
      var raw = localStorage.getItem(B.storageKey);
      if (!raw) return;
      var data = JSON.parse(raw);
      if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("bad shape");
      Object.keys(data).forEach(function (k) {
        var q = parseInt(data[k], 10), it = parseKey(k);
        if (it && q > 0) cart[it.key] = Math.min((cart[it.key] || 0) + q, B.maxQtyPerItem);
      });
    } catch (e) {
      cart = {};
      try { localStorage.removeItem(B.storageKey); } catch (_) {}
      if (e && e.name === "SecurityError") storageOK = false;
    }
  }
  function saveCart() {
    try { localStorage.setItem(B.storageKey, JSON.stringify(cart)); }
    catch (e) {
      if (storageOK) { storageOK = false; toast("Cart can't be saved on this device. It will reset when you leave.", true); }
    }
  }
  function count() { return Object.keys(cart).reduce(function (n, id) { return n + cart[id]; }, 0); }

  function cartError(msg) {
    var el = $("#cartError");
    el.textContent = msg; el.hidden = !msg;
  }

  function add(key, qty) {
    var it = parseKey(key);
    if (!it) { toast("Sorry, that fragrance or size isn't available.", true); return false; }
    key = it.key; qty = qty || 1;
    var next = (cart[key] || 0) + qty;
    if (next > B.maxQtyPerItem) {
      var msg = "You can order up to " + B.maxQtyPerItem + " of each fragrance.";
      cartError(msg); toast(msg, true); return false;
    }
    if (next < 1) { delete cart[key]; } else { cart[key] = next; }
    cartError("");
    saveCart(); renderCart(); updateCount(true);
    return true;
  }
  function remove(key) { delete cart[key]; cartError(""); saveCart(); renderCart(); updateCount(); }

  var cartCount = $("#cartCount"), cartBtn = $("#cartBtn");
  function updateCount(bump) {
    var n = count();
    cartCount.textContent = n;
    cartCount.classList.toggle("on", n > 0);
    cartBtn.setAttribute("aria-label", "Open cart, " + n + (n === 1 ? " item" : " items"));
    if (bump) { cartCount.classList.remove("bump"); void cartCount.offsetWidth; cartCount.classList.add("bump"); }
    $$(".add").forEach(syncAddBtn);
  }

  /* ---------------- product cards ---------------- */
  function priceInner(p) {
    var s = curSize(p);
    return orderable(s) ? money(s.price) + (s.priceIsPlaceholder ? "<small>Placeholder price*</small>" : "") : "Coming soon";
  }
  function priceHTML(p) { return '<span class="price" data-price-for="' + p.id + '">' + priceInner(p) + "</span>"; }
  function sizeChips(p) {
    var cur = curSize(p).ml;
    return '<div class="sizes" role="group" aria-label="Size for ' + esc(p.name) + '">' + p.sizes.map(function (s) {
      var ok = orderable(s);
      return '<button class="chip" type="button" data-size="' + p.id + '" data-ml="' + s.ml + '" aria-pressed="' + (s.ml === cur) + '"' + (ok ? "" : " disabled") + ">" +
        s.ml + " ml" + (ok ? "" : "<small>Soon</small>") + "</button>";
    }).join("") + "</div>";
  }
  function syncAddBtn(btn) {
    if (btn.classList.contains("done")) return;
    var p = byId[btn.dataset.id], s = curSize(p);
    if (!orderable(s)) { btn.disabled = true; btn.textContent = "Coming soon"; return; }
    btn.disabled = false;
    var n = cart[lineKey(p.id, s.ml)] || 0;
    btn.textContent = n >= B.maxQtyPerItem ? "Limit reached (" + n + ")" : n ? "Add another (" + n + ")" : "Add to cart";
  }
  function pickSize(id, ml) {
    var p = byId[id]; if (!p) return;
    selSize[id] = ml;
    $$('[data-size="' + id + '"]').forEach(function (c) { c.setAttribute("aria-pressed", String(parseInt(c.dataset.ml, 10) === curSize(p).ml)); });
    $$('[data-price-for="' + id + '"]').forEach(function (el) { el.innerHTML = priceInner(p); });
    $$('.add[data-id="' + id + '"]').forEach(syncAddBtn);
  }

  function renderGrid() {
    $("#productGrid").innerHTML = P.map(function (p) {
      return '<article class="card reveal" style="' + grad(p) + '" data-id="' + p.id + '">' +
        '<button class="card-media" type="button" data-open="' + p.id + '" aria-label="View details for ' + esc(p.name) + '">' +
          '<span class="badge">' + esc(p.audience) + '</span>' +
          '<img src="' + esc(p.image) + '" alt="' + esc(p.name) + ' ' + esc(p.type.toLowerCase()) + ' box, ' + esc(p.palette.label.toLowerCase()) + '" width="562" height="832" loading="lazy">' +
          '<span class="bt"><img src="' + esc(p.bottle) + '" alt="" width="420" height="600" loading="lazy"></span>' +
        '</button>' +
        '<div class="card-body">' +
          '<div class="card-top"><h3>' + esc(p.name) + '</h3>' +
            '<span class="swatch" role="img" aria-label="Packaging palette: ' + esc(p.palette.label) + '">' +
            p.palette.colors.map(function (c) { return '<i style="background:' + c + '"></i>'; }).join("") + '</span></div>' +
          '<p class="family">' + esc(p.family) + " &middot; " + esc(p.type) + '</p>' +
          '<p class="tag">' + esc(p.tagline) + '</p>' +
          sizeChips(p) +
          '<button class="link-more" type="button" data-open="' + p.id + '">View notes</button>' +
          '<div class="card-foot">' + priceHTML(p) +
            '<button class="btn add" type="button" data-id="' + p.id + '">Add to cart</button></div>' +
        '</div></article>';
    }).join("");
    $("#priceNote").hidden = !P.some(function (p) { return p.priceIsPlaceholder; });
  }

  /* ---------------- product dialog ---------------- */
  var pDlg = $("#productDialog"), lastFocus;
  function openProduct(id) {
    var p = byId[id]; if (!p) return;
    lastFocus = document.activeElement;
    var rows = [["Top", p.notes.top], ["Heart", p.notes.heart], ["Base", p.notes.base]];
    $("#productBody").innerHTML =
      '<div class="pd" style="' + grad(p) + '">' +
        '<div class="pd-media"><div class="pd-stack"><img src="' + esc(p.image) + '" alt="' + esc(p.name) + ' box" width="562" height="832">' +
          '<span class="bt"><img src="' + esc(p.bottle) + '" alt="' + esc(p.name) + ' bottle" width="420" height="600"></span></div></div>' +
        '<div class="pd-info">' +
          '<p class="pd-type">' + esc(p.type) + " &middot; " + esc(p.audience) + '</p>' +
          '<h2 id="pdName">' + esc(p.name) + '</h2>' +
          '<p class="pd-family">' + esc(p.family) + '</p>' +
          '<h4>Scent profile</h4><p class="profile">' + esc(p.scentProfile) + '</p>' +
          '<h4>Fragrance notes</h4><dl class="pyramid">' + rows.map(function (r) {
            return "<div><dt>" + r[0] + "</dt><dd>" + r[1].map(esc).join(", ") + "</dd></div>";
          }).join("") + '</dl>' +
          '<h4>Wearing occasions</h4><ul class="occ">' + p.occasions.map(function (o) { return "<li>" + esc(o) + "</li>"; }).join("") + '</ul>' +
          '<p class="profile pd-tagline">' + esc(p.tagline) + '</p>' +
          '<h4>Ingredients</h4><p class="ingr">' + esc(p.ingredients) + '</p>' +
          '<div class="caution"><b>Caution</b><p>' + B.caution.map(esc).join(" ") + '</p></div>' +
          '<h4>Size</h4>' + sizeChips(p) +
          '<div class="pd-buy">' + priceHTML(p) + '<button class="btn btn-ink add" type="button" data-id="' + p.id + '">Add to cart</button></div>' +
        '</div></div>';
    $$(".add", pDlg).forEach(syncAddBtn);
    if (!pDlg.open) pDlg.showModal();
    $("#productBody").scrollTop = 0;
  }

  /* ---------------- cart drawer ---------------- */
  var cDlg = $("#cartDialog");
  function renderCart() {
    var ids = Object.keys(cart), box = $("#cartItems"), sub = 0, ph = false;
    if (!ids.length) {
      box.innerHTML = '<div class="empty"><b>Your cart is empty</b>Discover a fragrance to begin.</div>';
    } else {
      box.innerHTML = ids.map(function (id) {
        var it = parseKey(id); if (!it) return "";
        var p = it.p, s = it.s, q = cart[id], line = s.price * q, nm = esc(p.name) + " " + s.ml + " ml";
        sub += line; if (s.priceIsPlaceholder) ph = true;
        return '<div class="line-item" style="' + grad(p) + '">' +
          '<div class="th" style="background:linear-gradient(145deg,var(--a1),var(--a2),var(--a3))"><img src="' + esc(p.image) + '" alt=""></div>' +
          '<div><b>' + esc(p.name) + '</b><small>' + esc(s.label) + '</small>' +
            '<div class="qty"><button type="button" data-dec="' + id + '" aria-label="Decrease quantity of ' + nm + '">&minus;</button>' +
            '<span aria-live="polite">' + q + '</span>' +
            '<button type="button" data-inc="' + id + '" aria-label="Increase quantity of ' + nm + '">+</button></div></div>' +
          '<div class="line-end">' + money(line) + '<button class="rm" type="button" data-rm="' + id + '" aria-label="Remove ' + nm + ' from cart">Remove</button></div></div>';
      }).join("");
    }
    $("#cartSubtotal").textContent = money(sub);
    $("#cartPriceNote").hidden = !ph;
    $("#checkoutBtn").disabled = !ids.length;
    $("#clearCart").hidden = !ids.length;
  }
  function openCart() { cartError(""); renderCart(); if (!cDlg.open) cDlg.showModal(); }

  /* ---------------- scent families ---------------- */
  function renderFamilies() {
    var tabs = $("#familyTabs");
    tabs.innerHTML = F.map(function (f, i) {
      return '<button class="tab" role="tab" id="tab-' + f.id + '" aria-controls="familyPanel" aria-selected="' + (i === 0) + '" tabindex="' + (i === 0 ? 0 : -1) + '" data-fam="' + f.id + '">' +
        esc(f.name) + "<small>" + esc(f.mood) + "</small></button>";
    }).join("");
    showFamily(F[0].id);
    tabs.addEventListener("click", function (e) {
      var t = e.target.closest(".tab"); if (t) showFamily(t.dataset.fam, true);
    });
    tabs.addEventListener("keydown", function (e) {
      var keys = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
      if (!keys[e.key] && e.key !== "Home" && e.key !== "End") return;
      e.preventDefault();
      var list = $$(".tab", tabs), i = list.indexOf(document.activeElement);
      i = e.key === "Home" ? 0 : e.key === "End" ? list.length - 1 : (i + keys[e.key] + list.length) % list.length;
      showFamily(list[i].dataset.fam, true);
    });
  }
  function showFamily(id, focus) {
    var f = F.filter(function (x) { return x.id === id; })[0];
    $$(".tab").forEach(function (t) {
      var on = t.dataset.fam === id;
      t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1;
      if (on && focus) t.focus();
    });
    var matches = P.filter(function (p) { return p.families.indexOf(id) > -1; });
    var panel = $("#familyPanel");
    panel.setAttribute("aria-labelledby", "tab-" + id);
    panel.innerHTML = '<h3><em>' + esc(f.mood) + '</em>' + esc(f.name) + '</h3><p>' + esc(f.blurb) + '</p>' +
      '<div class="mini-list">' + matches.map(function (p, i) {
        return '<button class="mini" type="button" data-open="' + p.id + '" style="' + grad(p) + ';animation-delay:' + (i * 70) + 'ms" aria-label="' + esc(p.name) + ', ' + esc(p.family) + ', view details">' +
          '<div class="thumb" style="background:linear-gradient(145deg,var(--a1),var(--a2),var(--a3))"><img src="' + esc(p.image) + '" alt=""></div>' +
          '<b>' + esc(p.name) + '</b><span>' + esc(p.mood) + " &middot; " + esc(p.audience.replace("For ", "")) + '</span></button>';
      }).join("") + '</div>';
  }

  /* ---------------- story + reviews (placeholder content) ---------------- */
  function renderStory() {
    var s = PH.story;
    $("#storyEyebrow").textContent = s.eyebrow;
    var t = s.title.split(". ");
    $("#storyTitle").innerHTML = esc(t[0]) + ".<br><em>" + esc(t.slice(1).join(". ")) + "</em>";
    $("#storyBody").innerHTML = s.paragraphs.map(function (x) { return "<p>" + esc(x) + "</p>"; }).join("");
    $("#pillars").innerHTML = s.pillars.map(function (x) {
      return "<div><dt>" + esc(x.k) + "</dt><dd>" + esc(x.v) + "<small>" + esc(x.note) + "</small></dd></div>";
    }).join("");
  }
  function renderReviews() {
    $("#reviewGrid").innerHTML = PH.reviews.map(function (r) {
      var p = byId[r.product];
      return '<figure class="rev reveal" style="margin:0"><div class="stars" role="img" aria-label="' + r.rating + ' out of 5 stars">' +
        "★".repeat(r.rating) + "☆".repeat(5 - r.rating) + '</div><blockquote>“' + esc(r.text) + '”</blockquote>' +
        '<figcaption><b>' + esc(r.name) + '</b>' + esc(r.location) + (p ? " &middot; " + esc(p.name) : "") + '</figcaption></figure>';
    }).join("");
    $("#reviewsNote").textContent = PH.reviewsNote;
  }

  /* ---------------- newsletter ---------------- */
  function initNewsletter() {
    var form = $("#newsForm"), input = $("#newsEmail"), msg = $("#newsMsg"), btn = $("#newsSubmit");
    var re = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    function say(t, kind) {
      msg.textContent = t; msg.className = "form-msg " + (kind || "");
      form.classList.toggle("invalid", kind === "err");
      input.setAttribute("aria-invalid", kind === "err");
    }
    input.addEventListener("input", function () { if (msg.classList.contains("err")) say(""); });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var v = input.value.trim();
      if (!v) { say("Please enter your email address.", "err"); input.focus(); return; }
      if (!re.test(v)) { say("That email doesn't look right. Check it and try again.", "err"); input.focus(); return; }
      btn.disabled = true; btn.textContent = "Subscribing…"; say("");
      var req = B.newsletterEndpoint
        ? fetch(B.newsletterEndpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: v }) })
            .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); })
        : new Promise(function (res) { setTimeout(res, 600); });   // demo: no backend
      req.then(function () {
        say("Thank you. You're on the list.", "ok"); form.reset();
      }).catch(function () {
        say("We couldn't subscribe you just now. Please try again in a moment.", "err");
      }).then(function () { btn.disabled = false; btn.textContent = "Subscribe"; });
    });
  }

  /* ---------------- hero coverflow ---------------- */
  var cf = { i: 0, n: P.length, drag: false, moved: false };
  var heroEl = $(".hero"), stageEl = $("#cfStage"), panelEl = $("#cfPanel"), dotsEl = $("#cfDots"), motifEl = $("#motif"), statusEl = $("#cfStatus");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var MOTIF_COUNT = 14, revealEl = null;

  function offset(i) {   // shortest signed distance on the loop, in [-n/2, n/2)
    var h = cf.n / 2;
    return ((i - cf.i + h) % cf.n + cf.n) % cf.n - h;
  }
  function pal(p) { var c = p.palette.colors; return "--p1:" + c[0] + ";--p2:" + c[1] + ";--p3:" + c[2]; }

  function buildHero() {
    if (!stageEl) return;
    stageEl.innerHTML = P.map(function (p, i) {
      var mist = "";
      for (var k = 0; k < 10; k++) mist += '<i style="--k:' + k + '"></i>';
      return '<button class="cf-item" type="button" data-i="' + i + '" style="' + pal(p) + '" aria-label="' + esc(p.name) + ", " + esc(p.audience) + '">' +
        '<span class="cf-box"><img src="' + esc(p.image) + '" alt="" width="562" height="832" draggable="false"' + (i < 3 ? "" : ' loading="lazy"') + '></span>' +
        '<span class="cf-bw"><span class="cf-bt"><img src="' + esc(p.bottle) + '" alt="" width="420" height="600" draggable="false"></span>' +
        '<span class="cf-mist" aria-hidden="true">' + mist + '</span></span></button>';
    }).join("");
    dotsEl.innerHTML = P.map(function (p, i) {
      return '<button type="button" class="cf-dot" data-i="' + i + '" aria-label="Show ' + esc(p.name) + '"><span></span></button>';
    }).join("");
    revealEl = document.createElement("div");
    revealEl.className = "cf-reveal"; revealEl.setAttribute("aria-hidden", "true");
    stageEl.parentNode.appendChild(revealEl);
    layout(); panel(); theme(false);
  }

  function layout() {
    $$(".cf-item", stageEl).forEach(function (el, i) {
      var o = offset(i), a = Math.abs(o), on = o === 0;
      el.style.setProperty("--o", o); el.style.setProperty("--ao", a);
      el.classList.toggle("on", on); el.classList.toggle("far", a > 2);
      el.tabIndex = on ? 0 : -1;
      if (on) el.setAttribute("aria-current", "true"); else el.removeAttribute("aria-current");
      el.setAttribute("aria-hidden", a > 2 ? "true" : "false");
    });
    $$(".cf-dot", dotsEl).forEach(function (d, i) { d.setAttribute("aria-current", String(i === cf.i)); });
  }

  function panel() {
    var p = P[cf.i];
    panelEl.innerHTML =
      '<p class="cf-meta"><span>' + esc(p.audience) + '</span><span>' + esc(p.family) + '</span><span>' + esc(p.mood) + '</span></p>' +
      '<h2 class="cf-name">' + esc(p.name) + '</h2>' +
      '<p class="cf-tag">' + esc(p.tagline) + '</p>' +
      sizeChips(p) +
      '<div class="cf-buy">' + priceHTML(p) +
        '<button class="btn btn-gold add" type="button" data-id="' + p.id + '">Add to cart</button>' +
        '<button class="btn btn-ghost" type="button" data-open="' + p.id + '">View notes</button>' +
        '<button class="btn btn-ghost spritz-btn" type="button" data-spritz>Spritz</button>' +
      '</div>';
    $$(".add", panelEl).forEach(syncAddBtn);
    statusEl.textContent = p.name + ", " + p.audience + ". " + (cf.i + 1) + " of " + cf.n + ".";
  }

  function theme(animate) {
    var p = P[cf.i], c = p.palette.colors;
    heroEl.style.setProperty("--a1", c[0]); heroEl.style.setProperty("--a2", c[1]); heroEl.style.setProperty("--a3", c[2]);
    // Rebuild the floating motif only when the theme actually changes.
    var m = (p.theme && p.theme.motif) || "smoke";
    if (motifEl.dataset.m === m && motifEl.childNodes.length) return;
    motifEl.dataset.m = m;
    var html = "";
    for (var k = 0; k < MOTIF_COUNT; k++) {
      // Deterministic spread (no Math.random) so the layout is stable between renders.
      var x = (k * 37 + 11) % 100, s = 0.6 + ((k * 53) % 70) / 100, d = 9 + (k * 7) % 9, dl = -((k * 13) % 14);
      html += '<i style="--x:' + x + '%;--s:' + s.toFixed(2) + ';--d:' + d + 's;--dl:' + dl + 's;--r:' + ((k * 47) % 360) + 'deg"></i>';
    }
    motifEl.innerHTML = html;
  }

  /* Select sequence: the bottle slides out of the box, turns and sprays; the mist lands as three stains
     (top / heart / base notes). `wait` = ms for the carousel to finish moving before the bottle comes out. */
  var rv = { t: [] };
  function clearReveal() {
    rv.t.forEach(clearTimeout); rv.t = [];
    revealEl.classList.remove("show", "still");
    $$(".cf-item.emerge", stageEl).forEach(function (el) { el.classList.remove("emerge"); });
  }
  function buildReveal(p) {
    var n = p.notes || {};
    revealEl.setAttribute("style", pal(p));
    revealEl.innerHTML = [["top", "Top"], ["heart", "Heart"], ["base", "Base"]].map(function (g, k) {
      var list = (n[g[0]] || []).slice(0, window.innerWidth <= 600 ? 2 : 3).map(esc).join(" · ");
      return '<div class="stain s' + (k + 1) + '" style="--n:' + k + '"><b>' + g[1] + '</b><span>' + list + '</span></div>';
    }).join("");
  }
  function aim(el) {   // point every stain's start at the bottle nozzle so it looks sprayed from it
    var nz = $(".cf-mist", el).getBoundingClientRect();
    $$(".stain", revealEl).forEach(function (s) {
      var r = s.getBoundingClientRect();
      s.style.setProperty("--sx", Math.round(nz.left - (r.left + r.width / 2)) + "px");
      s.style.setProperty("--sy", Math.round(nz.top - (r.top + r.height / 2)) + "px");
    });
  }
  function reveal(wait) {
    var el = $(".cf-item.on", stageEl); if (!el || !revealEl) return;
    clearReveal(); buildReveal(P[cf.i]);
    if (reduceMotion.matches) {   // no motion: just show the notes for a few seconds
      revealEl.classList.add("show", "still");
      rv.t.push(setTimeout(function () { revealEl.classList.remove("show", "still"); }, 6000));
      return;
    }
    el.style.setProperty("--d", wait + "ms"); void el.offsetWidth; el.classList.add("emerge");
    rv.t.push(setTimeout(function () { aim(el); revealEl.classList.add("show"); }, wait + 800));
    rv.t.push(setTimeout(function () { el.classList.remove("emerge"); }, wait + 2600));
  }

  function go(i, play) {
    var next = ((i % cf.n) + cf.n) % cf.n;
    if (next === cf.i) { if (play) reveal(0); return; }
    cf.i = next; layout(); panel(); theme(true);
    if (play) reveal(450); else clearReveal();
  }

  function initHero() {
    if (!stageEl) return;
    buildHero();
    $("#cfPrev").addEventListener("click", function () { go(cf.i - 1, true); });
    $("#cfNext").addEventListener("click", function () { go(cf.i + 1, true); });
    dotsEl.addEventListener("click", function (e) { var d = e.target.closest(".cf-dot"); if (d) go(+d.dataset.i, true); });
    panelEl.addEventListener("click", function (e) { if (e.target.closest("[data-spritz]")) reveal(0); });
    setTimeout(function () { reveal(300); }, 600);   // first visit: play it once for the opening fragrance

    // Keyboard: arrows move the carousel; focus follows the centre item.
    stageEl.addEventListener("keydown", function (e) {
      var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (e.key === "Home") d = -cf.i; else if (e.key === "End") d = cf.n - 1 - cf.i;
      if (!d) return;
      e.preventDefault(); go(cf.i + d, true);
      var on = $(".cf-item.on", stageEl); if (on) on.focus({ preventScroll: true });
    });

    // Pointer drag (mouse, touch, pen). Vertical page scroll stays native via touch-action: pan-y.
    var x0 = 0, id = null;
    stageEl.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      id = e.pointerId; x0 = e.clientX; cf.drag = true; cf.moved = false;
    });
    stageEl.addEventListener("pointermove", function (e) {
      if (!cf.drag || e.pointerId !== id) return;
      var dx = e.clientX - x0;
      if (!cf.moved && Math.abs(dx) > 6) { cf.moved = true; stageEl.classList.add("dragging"); try { stageEl.setPointerCapture(id); } catch (_) {} }
      if (cf.moved) stageEl.style.setProperty("--drag", Math.max(-120, Math.min(120, dx * 0.5)) + "px");
    });
    function endDrag(e) {
      if (!cf.drag || e.pointerId !== id) return;
      var dx = e.clientX - x0; cf.drag = false;
      stageEl.classList.remove("dragging"); stageEl.style.setProperty("--drag", "0px");
      if (cf.moved && Math.abs(dx) > 40) go(cf.i + (dx < 0 ? 1 : -1), true);
      setTimeout(function () { cf.moved = false; }, 0);
    }
    stageEl.addEventListener("pointerup", endDrag);
    stageEl.addEventListener("pointercancel", endDrag);

    // Click: a side item comes to the centre; the centre item opens its details. Ignored after a drag.
    stageEl.addEventListener("click", function (e) {
      var it = e.target.closest(".cf-item"); if (!it || cf.moved) return;
      var i = +it.dataset.i;
      if (i === cf.i) openProduct(P[i].id); else go(i, true);
    });

    // Horizontal wheel / trackpad swipe (vertical wheel keeps scrolling the page).
    var wheelLock = 0;
    stageEl.addEventListener("wheel", function (e) {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 8) return;
      e.preventDefault();
      var now = Date.now(); if (now - wheelLock < 420) return;
      wheelLock = now; go(cf.i + (e.deltaX > 0 ? 1 : -1), true);
    }, { passive: false });
  }

  /* ---------------- global events ---------------- */
  document.addEventListener("click", function (e) {
    var t;
    if ((t = e.target.closest("[data-size]"))) { pickSize(t.dataset.size, parseInt(t.dataset.ml, 10)); return; }
    if ((t = e.target.closest(".add"))) {
      var ap = byId[t.dataset.id], ok = add(lineKey(ap.id, curSize(ap).ml), 1);
      if (ok) {
        t.classList.add("done"); t.textContent = "Added ✓";
        toast(ap.name + " added to your cart.");
        setTimeout(function () { t.classList.remove("done"); syncAddBtn(t); }, 1500);
      }
      return;
    }
    if ((t = e.target.closest("[data-open]"))) { openProduct(t.dataset.open); return; }
    if ((t = e.target.closest("[data-inc]"))) { add(t.dataset.inc, 1); return; }
    if ((t = e.target.closest("[data-dec]"))) {
      var id = t.dataset.dec; if ((cart[id] || 0) <= 1) remove(id); else add(id, -1); return;
    }
    if ((t = e.target.closest("[data-rm]"))) { remove(t.dataset.rm); return; }
    if (e.target.closest("[data-close]")) { e.target.closest("dialog").close(); return; }
    if (e.target.tagName === "DIALOG") { e.target.close(); return; }   // backdrop click
    if (e.target.closest("[data-soon]")) { e.preventDefault(); toast("This page is coming soon."); }
  });
  cartBtn.addEventListener("click", openCart);
  $("#clearCart").addEventListener("click", function () { cart = {}; saveCart(); renderCart(); updateCount(); });
  $("#checkoutBtn").addEventListener("click", function () {
    if (!count()) { cartError("Your cart is empty."); return; }
    var num = String(B.whatsappNumber || "").replace(/\D/g, "");
    if (!num) { toast("WhatsApp ordering isn't set up yet. Add the number in js/data.js.", true); return; }
    var sub = 0, ph = false;
    var lines = Object.keys(cart).map(parseKey).filter(Boolean).map(function (it) {
      var q = cart[it.key]; sub += it.s.price * q; if (it.s.priceIsPlaceholder) ph = true;
      return "• " + it.p.name + " (" + it.s.label + ") × " + q + " — " + money(it.s.price * q);
    });
    var msg = "Hello " + B.name + ", I'd like to order:\n" + lines.join("\n") +
      "\n\nSubtotal: " + money(sub) + (ph ? " (prices to be confirmed)" : "") +
      "\n\nName:\nDelivery address:\nCity:";
    var url = "https://wa.me/" + num + "?text=" + encodeURIComponent(msg);
    var w = window.open(url, "_blank", "noopener");
    if (!w) location.href = url;   // popup blocked: navigate instead
  });
  pDlg.addEventListener("close", function () { if (lastFocus && lastFocus.focus) lastFocus.focus(); });

  // Nav: mobile menu, header solid on scroll, active link
  var menuBtn = $("#menuBtn"), nav = $("#nav");
  menuBtn.addEventListener("click", function () {
    var o = menuBtn.getAttribute("aria-expanded") === "true";
    menuBtn.setAttribute("aria-expanded", !o); nav.classList.toggle("open", !o);
    // Nav links precede the button in DOM order, so move focus into the opened menu.
    // (Delayed: the menu is still visibility:hidden on the first frame of its fade-in.)
    if (!o) setTimeout(function () { var first = $("a", nav); if (first) first.focus(); }, 60);
  });
  function closeMenu() { menuBtn.setAttribute("aria-expanded", "false"); nav.classList.remove("open"); }
  nav.addEventListener("click", function (e) { if (e.target.closest("a")) closeMenu(); });
  // Close the mobile menu on an outside click or when the layout switches to desktop.
  document.addEventListener("click", function (e) {
    if (nav.classList.contains("open") && !e.target.closest("#nav, #menuBtn")) closeMenu();
  });
  window.matchMedia("(min-width: 901px)").addEventListener("change", function (m) { if (m.matches) closeMenu(); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && nav.classList.contains("open")) { menuBtn.setAttribute("aria-expanded", "false"); nav.classList.remove("open"); menuBtn.focus(); }
  });
  var header = $(".site-header");
  function onScroll() { header.classList.toggle("solid", window.scrollY > 40); }
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();

  /* ---------------- init ---------------- */
  function observe() {
    var els = $$(".reveal");
    if (!("IntersectionObserver" in window)) { els.forEach(function (el) { el.classList.add("in"); }); return; }
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) {
        if (!x.isIntersecting) return;
        var el = x.target; el.classList.add("in"); io.unobserve(el);
        // Drop the stagger delay once revealed so hover transitions aren't sluggish.
        setTimeout(function () { el.style.transitionDelay = ""; }, 1400);
      });
    }, { threshold: .12, rootMargin: "0px 0px -6% 0px" });
    els.forEach(function (el, i) { el.style.transitionDelay = (el.classList.contains("card") || el.classList.contains("rev") ? (i % 3) * 90 : 0) + "ms"; io.observe(el); });
    var links = $$(".nav a"), secs = links.map(function (a) { return $(a.getAttribute("href")); });
    // Active nav link = last section whose top has passed 35% of the viewport.
    var ticking = false;
    function setActive() {
      ticking = false;
      var line = window.innerHeight * 0.35, cur = "";
      secs.forEach(function (s) { if (s && s.getBoundingClientRect().top <= line) cur = s.id; });
      links.forEach(function (a) { a.classList.toggle("active", a.getAttribute("href") === "#" + cur); });
    }
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; requestAnimationFrame(setActive); }
    }, { passive: true });
    setActive();
  }

  $("#yr").textContent = new Date().getFullYear();
  // Footer WhatsApp icon opens a chat when a number is configured.
  var waNum = String(B.whatsappNumber || "").replace(/\D/g, ""), waLink = $('.social a[aria-label="WhatsApp"]');
  if (waNum && waLink) { waLink.href = "https://wa.me/" + waNum; waLink.target = "_blank"; waLink.rel = "noopener"; }
  $("#footCaution p").textContent = B.caution.join(" ");
  loadCart();
  renderGrid(); initHero(); renderStory(); renderFamilies(); renderReviews(); initNewsletter();
  renderCart(); updateCount(); observe();
})();
