/* Munum Fragrances — app logic. Reads window.BRAND / PRODUCTS / FAMILIES /
   PLACEHOLDER_CONTENT from data.js. No build step, no dependencies. */
(function () {
  "use strict";
  document.documentElement.classList.add("js");

  var B = window.BRAND, P = window.PRODUCTS, F = window.FAMILIES, PH = window.PLACEHOLDER_CONTENT;
  var L = Object.assign({"addToCart": "Add to cart", "addAnother": "Add another", "limit": "Limit reached", "comingSoon": "Coming soon", "soon": "Soon", "viewNotes": "View notes", "view": "View", "spritz": "Spritz", "remove": "Remove", "added": "added to your cart.", "addedBtn": "Added ✓", "top": "Top", "heart": "Heart", "base": "Base", "family": "Family", "occasions": "Occasions", "mood": "Mood", "scentProfile": "Scent profile", "notes": "Fragrance notes", "gallery": "Gallery", "sheet": "Fragrance sheet", "wearing": "Wearing occasions", "ingredients": "Ingredients", "caution": "Caution", "size": "Size", "cartTitle": "Your cart", "subtotal": "Subtotal", "clearCart": "Clear cart", "placeholderPrices": "Includes placeholder prices.", "checkout": "Order on WhatsApp", "cartEmpty": "Your cart is empty.", "subscribe": "Subscribe", "subscribing": "Subscribing…", "pageSoon": "This page is coming soon.", "cartNoSave": "Cart can't be saved on this device. It will reset when you leave.", "unavailable": "Sorry, that fragrance or size isn't available.", "waNotSet": "WhatsApp ordering isn't set up yet.", "waIntro": "Hello {name}, I'd like to order:", "waSubtotal": "Subtotal", "waPending": "(prices to be confirmed)", "waFooter": "Name:\nDelivery address:\nCity:"}, (window.SITE && window.SITE.ui) || {});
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
    return "--a1:" + c[0] + ";--a2:" + c[1] + ";--a3:" + c[2] + ";" + bv(p);
  }
  // Real proportions: box width/height, bottle width/height, bottle height as a share of box height.
  function bv(p) {
    return "--bxa:" + p.boxAspect + ";--ba:" + p.bottleAspect + ";--r:" + p.bottleRatio +
      ";--bwp:" + (p.bottleRatio * p.bottleAspect / p.boxAspect).toFixed(4);
  }
  function bxd(p) { return 'width="' + Math.round(900 * p.boxAspect) + '" height="900"'; }
  function btd(p) { return 'width="' + Math.round(800 * p.bottleAspect) + '" height="800"'; }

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
      if (storageOK) { storageOK = false; toast(L.cartNoSave, true); }
    }
  }
  function count() { return Object.keys(cart).reduce(function (n, id) { return n + cart[id]; }, 0); }

  function cartError(msg) {
    var el = $("#cartError");
    el.textContent = msg; el.hidden = !msg;
  }

  /* Third-party analytics (Google Analytics / Meta Pixel): a no-op unless data.js loaded one from the IDs in settings.json. */
  function track(ev, o) {
    try {
      if (window.gtag && o.ga) window.gtag("event", ev, o.ga);
      if (window.fbq && o.fb) window.fbq("track", o.fb, o.fbp || {});
    } catch (e) { /* analytics must never break the shop */ }
  }
  function curCode() { return "PKR"; }
  function cartValue() {
    var v = 0; Object.keys(cart).forEach(function (k) { var it = parseKey(k); if (it) v += it.s.price * cart[k]; }); return v;
  }

  function add(key, qty) {
    var it = parseKey(key);
    if (!it) { toast(L.unavailable, true); return false; }
    key = it.key; qty = qty || 1;
    var next = (cart[key] || 0) + qty;
    if (next > B.maxQtyPerItem) {
      var msg = "You can order up to " + B.maxQtyPerItem + " of each fragrance.";
      cartError(msg); toast(msg, true); return false;
    }
    if (next < 1) { delete cart[key]; } else { cart[key] = next; }
    cartError("");
    saveCart(); renderCart(); updateCount(true);
    if (qty > 0 && window.munumTrack) window.munumTrack("add_to_cart");
    if (qty > 0) track("add_to_cart", { ga: { currency: curCode(), value: it.s.price * qty, items: [{ item_id: it.p.id, item_name: it.p.name, item_variant: it.s.ml + " ml", price: it.s.price, quantity: qty }] },
      fb: "AddToCart", fbp: { content_ids: [it.p.id], content_name: it.p.name, value: it.s.price * qty, currency: curCode() } });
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
    syncSticky();
  }

  /* ---------------- product cards ---------------- */
  function priceInner(p) {
    var s = curSize(p);
    return orderable(s) ? money(s.price) + (s.priceIsPlaceholder ? "<small>Placeholder price*</small>" : "") : L.comingSoon;
  }
  function priceHTML(p) { return '<span class="price" data-price-for="' + p.id + '">' + priceInner(p) + "</span>"; }
  function sizeChips(p) {
    var cur = curSize(p).ml;
    var shown = p.sizes.filter(orderable); if (!shown.length) shown = p.sizes;   // sizes not on sale yet stay out of sight
    return '<div class="sizes" role="group" aria-label="Size for ' + esc(p.name) + '">' + shown.map(function (s) {
      var ok = orderable(s);
      return '<button class="chip" type="button" data-size="' + p.id + '" data-ml="' + s.ml + '" aria-pressed="' + (s.ml === cur) + '"' + (ok ? "" : " disabled") + ">" +
        s.ml + " ml" + (ok ? "" : "<small>" + esc(L.soon) + "</small>") + "</button>";
    }).join("") + "</div>";
  }
  function syncAddBtn(btn) {
    if (btn.classList.contains("done")) return;
    var p = byId[btn.dataset.id], s = curSize(p);
    if (!orderable(s)) { btn.disabled = true; btn.textContent = L.comingSoon; return; }
    btn.disabled = false;
    var n = cart[lineKey(p.id, s.ml)] || 0;
    btn.textContent = n >= B.maxQtyPerItem ? L.limit + " (" + n + ")" : n ? L.addAnother + " (" + n + ")" : L.addToCart;
  }
  function pickSize(id, ml) {
    var p = byId[id]; if (!p) return;
    selSize[id] = ml;
    $$('[data-size="' + id + '"]').forEach(function (c) { c.setAttribute("aria-pressed", String(parseInt(c.dataset.ml, 10) === curSize(p).ml)); });
    $$('[data-price-for="' + id + '"]').forEach(function (el) { el.innerHTML = priceInner(p); });
    $$('.add[data-id="' + id + '"]').forEach(syncAddBtn);
  }

  /* ---------------- "The look" reel: slow-zoom stills of each fragrance in its setting ---------------- */
  function initReel() {
    var reel = $("#reel"); if (!reel) return;
    var P2 = P.filter(function (p) { return p.gallery; }), cur = 0, timer = null, still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    reel.innerHTML = P2.map(function (p, i) {
      return '<div class="rs' + (i ? "" : " on") + '"><img src="' + esc(p.gallery[0]) + '" alt="' + esc(p.name) + ' in its setting"' + (i ? ' loading="lazy"' : "") + ' width="720" height="960"></div>';
    }).join("") + '<span class="reel-mark" aria-hidden="true">MUNUM</span><div class="reel-cap"><b id="reelName"></b><span id="reelFam"></span></div><div class="reel-dots">' +
      P2.map(function (p, i) { return '<button type="button" aria-label="Show ' + esc(p.name) + '"></button>'; }).join("") + '</div>';
    var slides = $$(".rs", reel), dots = $$(".reel-dots button", reel), more = $("#reelMore");
    function show(i) {
      cur = (i + P2.length) % P2.length;
      slides.forEach(function (s, k) { s.classList.toggle("on", k === cur); });
      dots.forEach(function (d, k) { d.setAttribute("aria-current", String(k === cur)); });
      $("#reelName").textContent = P2[cur].name; $("#reelFam").textContent = P2[cur].family;
      if (more) { more.dataset.open = P2[cur].id; more.textContent = L.view + " " + P2[cur].name; }
    }
    function run(on) { clearInterval(timer); timer = null; if (on && !still) timer = setInterval(function () { show(cur + 1); }, 5200); }
    dots.forEach(function (d, k) { d.addEventListener("click", function () { show(k); run(true); }); });
    show(0);
    if ("IntersectionObserver" in window) new IntersectionObserver(function (en) { run(en[0].isIntersecting); }, { threshold: .35 }).observe(reel);
  }

  function renderGrid() {
    $("#productGrid").innerHTML = P.map(function (p) {
      return '<article class="card reveal" style="' + grad(p) + '" data-id="' + p.id + '">' +
        '<button class="card-media" type="button" data-open="' + p.id + '" aria-label="View details for ' + esc(p.name) + '">' +
          '<span class="badge">' + esc(p.audience) + '</span>' +
          '<img src="' + esc(p.image) + '" alt="' + esc(p.name) + ' ' + esc(p.type.toLowerCase()) + ' box, ' + esc(p.palette.label.toLowerCase()) + '" ' + bxd(p) + ' loading="lazy">' +
          '<span class="bt"><img src="' + esc(p.bottle) + '" alt="" ' + btd(p) + ' loading="lazy"></span>' +
        '</button>' +
        '<div class="card-body">' +
          '<div class="card-top"><h3>' + esc(p.name) + '</h3>' +
            '<span class="swatch" role="img" aria-label="Packaging palette: ' + esc(p.palette.label) + '">' +
            p.palette.colors.map(function (c) { return '<i style="background:' + c + '"></i>'; }).join("") + '</span></div>' +
          '<p class="family">' + esc(p.family) + " &middot; " + esc(p.type) + '</p>' +
          '<p class="tag">' + esc(p.tagline) + '</p>' +
          sizeChips(p) +
          '<button class="link-more" type="button" data-open="' + p.id + '">' + esc(L.viewNotes) + '</button>' +
          '<div class="card-foot">' + priceHTML(p) +
            '<button class="btn add" type="button" data-id="' + p.id + '">' + esc(L.addToCart) + '</button></div>' +
        '</div></article>';
    }).join("");
    $("#priceNote").hidden = !P.some(function (p) { return p.priceIsPlaceholder; });
  }

  /* ---------------- product dialog ---------------- */
  var pDlg = $("#productDialog"), lastFocus, pdCur = null;
  function openProduct(id) {
    var p = byId[id]; if (!p) return;
    lastFocus = document.activeElement; pDlg.classList.remove("scrolled");
    var rows = [[L.top, p.notes.top], [L.heart, p.notes.heart], [L.base, p.notes.base]];
    $("#productBody").innerHTML =
      '<div class="pd" style="' + grad(p) + (p.gallery ? ";--ls:url(../" + p.gallery[0] + ")" : "") + '">' +
        '<div class="pd-media">' + (p.video
          ? '<div class="pd-stack pd-vstack"><video class="pd-vid" muted playsinline preload="auto" poster="' + esc(p.poster || "") + '" src="' + esc(p.video) + '" aria-label="' + esc(p.name) + ' reveal film"></video></div>'
          : '<div class="pd-stack"><img src="' + esc(p.image) + '" alt="' + esc(p.name) + ' box" ' + bxd(p) + '>' +
            '<span class="bt"><img src="' + esc(p.bottle) + '" alt="' + esc(p.name) + ' bottle" ' + btd(p) + '></span></div>') + '</div>' +
        '<div class="pd-info">' +
          '<p class="pd-type">' + esc(p.type) + " &middot; " + esc(p.audience) + '</p>' +
          '<h2 id="pdName">' + esc(p.name) + '</h2>' +
          '<p class="pd-family">' + esc(p.family) + '</p>' +
          '<h4>' + esc(L.scentProfile) + '</h4><p class="profile">' + esc(p.scentProfile) + '</p>' +
          '<h4>' + esc(L.notes) + '</h4><dl class="pyramid">' + rows.map(function (r) {
            return "<div><dt>" + r[0] + "</dt><dd>" + r[1].map(esc).join(", ") + "</dd></div>";
          }).join("") + '</dl>' +
          (p.gallery ? '<h4>' + esc(L.gallery) + '</h4><div class="gal" tabindex="0" aria-label="' + esc(p.name) + ' photo gallery">' + p.gallery.map(function (g, gi) {
            return '<img src="' + esc(g) + '" alt="' + esc(p.name) + (gi === 0 ? " in its setting" : gi === 1 ? " bottle and box together" : " bottle on stone") + '" loading="lazy">';
          }).join("") + '</div>' : '') +
          (p.sheet ? '<h4>' + esc(L.sheet) + '</h4><figure class="sheet"><img src="' + esc(p.sheet) + '" alt="' + esc(p.name) + ' fragrance sheet: main accords and fragrance pyramid" width="864" height="1152" loading="lazy"></figure>' : '') +
          '<h4>' + esc(L.wearing) + '</h4><ul class="occ">' + p.occasions.map(function (o) { return "<li>" + esc(o) + "</li>"; }).join("") + '</ul>' +
          '<p class="profile pd-tagline">' + esc(p.tagline) + '</p>' +
          '<h4>' + esc(L.ingredients) + '</h4><p class="ingr">' + esc(p.ingredients) + '</p>' +
          '<div class="caution"><b>' + esc(L.caution) + '</b><p>' + B.caution.map(esc).join(" ") + '</p></div>' +
          '<h4>' + esc(L.size) + '</h4>' + sizeChips(p) +
          '<div class="pd-buy">' + priceHTML(p) + '<button class="btn btn-line" type="button" data-fx-replay>' + esc(L.spritz) + '</button>' +
            '<button class="btn btn-ink add" type="button" data-id="' + p.id + '">' + esc(L.addToCart) + '</button></div>' +
          (B.paymentNote ? '<p class="pay-note">' + esc(B.paymentNote) + '</p>' : '') +
        '</div></div>';
    $$(".add", pDlg).forEach(syncAddBtn);
    if (!pDlg.open) pDlg.showModal();
    $("#productBody").scrollTop = 0;
    pdCur = p; revealDialog(p, 0);
    document.dispatchEvent(new CustomEvent("munum:product", { detail: { id: p.id } }));
    var vs = curSize(p);
    track("view_item", { ga: { currency: curCode(), value: vs.price, items: [{ item_id: p.id, item_name: p.name, price: vs.price }] },
      fb: "ViewContent", fbp: { content_ids: [p.id], content_name: p.name, value: vs.price, currency: curCode() } });
  }
  window.munumOpenProduct = openProduct;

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
          '<div class="line-end">' + money(line) + '<button class="rm" type="button" data-rm="' + id + '" aria-label="Remove ' + nm + ' from cart">' + esc(L.remove) + '</button></div></div>';
      }).join("");
    }
    $("#cartSubtotal").textContent = money(sub);
    $("#cartPriceNote").hidden = !ph;
    var dn = $("#cartDeliveryNote"); dn.textContent = B.deliveryNote || ""; dn.hidden = !B.deliveryNote;
    var pn = $("#cartPayNote"); pn.textContent = B.paymentNote || ""; pn.hidden = !B.paymentNote;
    $("#checkoutBtn").disabled = !ids.length;
    $("#clearCart").hidden = !ids.length;
  }
  var pageDlg = $("#pageDialog");
  function openPage(id) {
    var pg = (window.PAGES || []).filter(function (x) { return x.id === id; })[0]; if (!pg) return;
    $("#pageTitle").textContent = pg.title || pg.label;
    var h = (pg.body || []).map(function (x) { return "<p>" + esc(x).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>") + "</p>"; }).join("");
    if (id === "contact") {
      var num = String(B.whatsappNumber || "").replace(/\D/g, "");
      var links = (num ? [{ label: "WhatsApp", url: "https://wa.me/" + num }] : []).concat(((SITE.footer || {}).social || []).filter(function (x) { return x.url; }));
      h += '<ul class="contact-links">' + links.map(function (x) { return '<li><a href="' + esc(x.url) + '" target="_blank" rel="noopener">' + esc(x.label) + "</a></li>"; }).join("") + "</ul>";
    }
    $("#pageBody").innerHTML = h;
    lastFocus = document.activeElement; pageDlg.showModal();
  }
  pageDlg.addEventListener("close", function () { if (lastFocus && lastFocus.focus) lastFocus.focus(); });
  function openCart() { cartError(""); renderCart(); if (!cDlg.open) cDlg.showModal(); }

  /* ---------------- scent finder: three questions, one match ---------------- */
  var qDlg = $("#quizDialog"), qAns = [];
  var QUIZ_WHEN = [
    { id: "work", label: "Work & meetings", sub: "Boardroom, client days", kw: ["boardroom", "executive", "professional", "meeting"] },
    { id: "night", label: "Evenings & nights out", sub: "Dinners, dates, events", kw: ["evening", "night", "date", "clubbing", "vip", "gala", "seduction"] },
    { id: "day", label: "Everyday & active", sub: "Daily wear, gym, hangouts", kw: ["daily", "gym", "athletic", "daytime", "hangout", "content", "casual"] }
  ];
  function quizSteps() {
    return [
      { title: "Who is it for?", opts: [{ v: "women", l: "For her" }, { v: "men", l: "For him" }, { v: "all", l: "Show me everything" }] },
      { title: "Pick a mood.", opts: F.map(function (f) { return { v: f.id, l: f.mood, s: f.name }; }) },
      { title: "Where will you wear it most?", opts: QUIZ_WHEN.map(function (w) { return { v: w.id, l: w.label, s: w.sub }; }) }
    ];
  }
  function quizRank() {
    var aud = qAns[0], mood = qAns[1], when = QUIZ_WHEN.filter(function (w) { return w.id === qAns[2]; })[0];
    return P.map(function (p, i) {
      var mine = aud === "women" ? /women/i.test(p.audience || "") : /\bmen\b/i.test(p.audience || "");
      if (aud !== "all" && !mine) return null;
      if (!orderable(curSize(p))) return null;
      var k = (p.families || []).indexOf(mood), moodHit = k > -1;
      var hits = when ? (p.occasions || []).filter(function (o) { return when.kw.some(function (w) { return o.toLowerCase().indexOf(w) > -1; }); }).length : 0;
      return { p: p, i: i, moodHit: moodHit, whenHit: hits > 0, score: (moodHit ? Math.max(1, 3 - k) : 0) + Math.min(hits, 2) * 2 };
    }).filter(Boolean).sort(function (a, b) { return b.score - a.score || a.i - b.i; });
  }
  function renderQuiz() {
    var steps = quizSteps(), n = qAns.length, body = $("#quizBody");
    if (n < steps.length) {
      $("#quizStep").textContent = "Question " + (n + 1) + " of " + steps.length;
      $("#quizTitle").textContent = steps[n].title;
      body.innerHTML = '<div class="quiz-opts">' + steps[n].opts.map(function (o) {
        return '<button type="button" class="quiz-opt" data-quiz-pick="' + esc(o.v) + '"><b>' + esc(o.l) + "</b>" + (o.s ? "<small>" + esc(o.s) + "</small>" : "") + "</button>";
      }).join("") + "</div>" + (n ? '<button type="button" class="link-more" data-quiz-back>Back</button>' : "");
    } else {
      var r = quizRank(), top = r[0];
      $("#quizStep").textContent = "Your match";
      $("#quizTitle").textContent = top ? top.p.name : "No match yet";
      if (!top) { body.innerHTML = '<p>Nothing is available to order right now.</p>'; }
      else {
        var p = top.p, fam = F.filter(function (f) { return f.id === qAns[1]; })[0], when = QUIZ_WHEN.filter(function (w) { return w.id === qAns[2]; })[0], why = [];
        if (top.moodHit && fam) why.push((/^[aeiou]/i.test(fam.name) ? "an " : "a ") + fam.name.toLowerCase() + " scent (" + fam.mood.toLowerCase() + ")");
        if (top.whenHit && when) why.push("made for " + when.label.toLowerCase());
        body.innerHTML =
          '<div class="quiz-result" style="' + grad(p) + '">' +
            '<img class="qr-img" src="' + esc(p.bottle) + '" alt="' + esc(p.name) + ' bottle" ' + btd(p) + ">" +
            "<div>" +
              '<p class="qr-fam">' + esc(p.family) + " &middot; " + esc(p.type) + "</p>" +
              '<p class="qr-tag">' + esc(p.tagline) + "</p>" +
              (why.length ? '<p class="qr-why">Why: ' + esc(why.join(", ")) + ".</p>" : '<p class="qr-why">The closest fit in the collection.</p>') +
              '<div class="card-foot">' + priceHTML(p) + '<button class="btn add" type="button" data-id="' + p.id + '">' + esc(L.addToCart) + "</button></div>" +
              '<button class="link-more" type="button" data-open="' + p.id + '">' + esc(L.viewNotes) + "</button>" +
            "</div></div>" +
          (r.length > 1 ? '<p class="qr-also">Also consider: ' + r.slice(1, 3).map(function (x) { return '<button type="button" data-open="' + x.p.id + '">' + esc(x.p.name) + "</button>"; }).join(", ") + "</p>" : "") +
          '<button type="button" class="link-more" data-quiz-restart>Start again</button>';
        $$(".add", body).forEach(syncAddBtn);
      }
    }
    $("#quizTitle").focus();
  }
  function openQuiz() { qAns = []; lastFocus = document.activeElement; renderQuiz(); if (!qDlg.open) qDlg.showModal(); $("#quizTitle").focus(); }
  qDlg.addEventListener("close", function () { if (lastFocus && lastFocus.focus) lastFocus.focus(); });

  /* ---------------- sticky bar on phones: cart summary or the scent finder, plus a WhatsApp shortcut ---------------- */
  var sticky = $("#stickyCta"), stMain = $("#stickyMain"), stHeroOut = false, stFootIn = false;
  function syncSticky() {
    if (!sticky) return;
    var n = count();
    stMain.textContent = n ? "View cart · " + n + " · " + money(cartValue()) : "Find my scent";
    sticky.hidden = !(stHeroOut && !stFootIn);
    document.body.classList.toggle("has-sticky", !sticky.hidden);
  }
  function initSticky() {
    if (!sticky) return;
    var num = String(B.whatsappNumber || "").replace(/\D/g, ""), wa = $("#stickyWa");
    if (num) { wa.href = "https://wa.me/" + num; wa.hidden = false; }
    stMain.addEventListener("click", function () { if (count()) openCart(); else openQuiz(); });
    if ("IntersectionObserver" in window) {
      var hero = $(".hero"), foot = $(".site-footer");
      if (hero) new IntersectionObserver(function (en) { stHeroOut = !en[0].isIntersecting; syncSticky(); }).observe(hero);
      if (foot) new IntersectionObserver(function (en) { stFootIn = en[0].isIntersecting; syncSticky(); }).observe(foot);
    } else { stHeroOut = true; }
    syncSticky();
  }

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
    if (!PH.reviews.length) { hideSection("#reviews"); return; }   // no real reviews yet: hide the section and its links
    $("#reviewGrid").innerHTML = PH.reviews.map(function (r) {
      var p = byId[r.product];
      return '<figure class="rev reveal" style="margin:0"><div class="stars" role="img" aria-label="' + r.rating + ' out of 5 stars">' +
        "★".repeat(r.rating) + "☆".repeat(5 - r.rating) + '</div><blockquote>“' + esc(r.text) + '”</blockquote>' +
        '<figcaption><b>' + esc(r.name) + '</b>' + esc(r.location) + (p ? " &middot; " + esc(p.name) : "") + '</figcaption></figure>';
    }).join("");
    $("#reviewsNote").textContent = PH.reviewsNote;
  }

  /* ---------------- newsletter ---------------- */
  function hideSection(sel) {
    var s = $(sel); if (s) s.hidden = true;
    Array.prototype.forEach.call(document.querySelectorAll('a[href="' + sel + '"]'), function (a) { a.hidden = true; });
  }
  function initNewsletter() {
    if (!B.orderApiUrl && !B.newsletterEndpoint) {   // nowhere to send e-mail sign-ups: offer a WhatsApp opt-in if it is configured, else hide the section
      var optNum = String(B.whatsappNumber || "").replace(/\D/g, ""), optMsg = String(B.whatsappOptIn || "").trim();
      if (!optNum || !optMsg) { hideSection("#newsletter"); return; }
      var nf = $("#newsForm"), ns = $("#newsletter .sec-sub");
      if (ns) ns.textContent = "New releases and private offers, straight to WhatsApp. No noise.";
      nf.outerHTML = '<div class="news-form optin"><a class="btn btn-ink" id="optinBtn" href="https://wa.me/' + esc(optNum) + "?text=" + encodeURIComponent(optMsg) +
        '" target="_blank" rel="noopener">Join on WhatsApp</a><p class="fine">One tap opens WhatsApp with the message ready to send. Reply STOP at any time.</p></div>';
      return;
    }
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
      btn.disabled = true; btn.textContent = L.subscribing; say("");
      // The shop admin takes sign-ups when it is connected; otherwise the old endpoint (or demo mode).
      var ep = B.orderApiUrl ? String(B.orderApiUrl).replace(/\/+$/, "") + "/api/subscribe" : B.newsletterEndpoint;
      var req = ep
        ? fetch(ep, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ email: v, source: "website", website: form.elements.website ? form.elements.website.value : "" }) })
            .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); })
        : new Promise(function (res) { setTimeout(res, 600); });   // demo: no backend
      req.then(function () {
        say("Thank you. You're on the list.", "ok"); form.reset();
      }).catch(function () {
        say("We couldn't subscribe you just now. Please try again in a moment.", "err");
      }).then(function () { btn.disabled = false; btn.textContent = L.subscribe; });
    });
  }

  /* ---------------- hero coverflow ---------------- */
  var cf = { i: 0, n: P.length, drag: false, moved: false };
  var heroEl = $(".hero"), stageEl = $("#cfStage"), panelEl = $("#cfPanel"), dotsEl = $("#cfDots"), motifEl = $("#motif"), statusEl = $("#cfStatus");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var MOTIF_COUNT = 14;

  function offset(i) {   // shortest signed distance on the loop, in [-n/2, n/2)
    var h = cf.n / 2;
    return ((i - cf.i + h) % cf.n + cf.n) % cf.n - h;
  }
  function pal(p) { var c = p.palette.colors; return "--p1:" + c[0] + ";--p2:" + c[1] + ";--p3:" + c[2] + ";" + bv(p); }

  function buildHero() {
    if (!stageEl) return;
    stageEl.innerHTML = P.map(function (p, i) {
      return '<button class="cf-item" type="button" data-i="' + i + '" style="' + pal(p) + '" aria-label="' + esc(p.name) + ", " + esc(p.audience) + '">' +
        '<span class="cf-box"><img src="' + esc(p.image) + '" alt="" ' + bxd(p) + ' draggable="false"' + (i < 3 ? "" : ' loading="lazy"') + '></span>' +
        '<span class="cf-bw"><span class="cf-bt"><img src="' + esc(p.bottle) + '" alt="" ' + btd(p) + ' draggable="false"></span>' + '</span></button>';
    }).join("");
    dotsEl.classList.remove("cf-ghost"); dotsEl.removeAttribute("aria-hidden");
    dotsEl.innerHTML = P.map(function (p, i) {
      return '<button type="button" class="cf-dot" data-i="' + i + '" aria-label="Show ' + esc(p.name) + '"><span></span></button>';
    }).join("");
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
    panelEl.classList.remove("cf-ghost"); panelEl.removeAttribute("aria-hidden");
    panelEl.innerHTML =
      '<p class="cf-meta"><span>' + esc(p.audience) + '</span><span>' + esc(p.family) + '</span><span>' + esc(p.mood) + '</span></p>' +
      '<h2 class="cf-name">' + esc(p.name) + '</h2>' +
      '<p class="cf-tag">' + esc(p.tagline) + '</p>' +
      sizeChips(p) +
      '<div class="cf-buy">' + priceHTML(p) +
        '<button class="btn btn-gold add" type="button" data-id="' + p.id + '">Add to cart</button>' +
        '<button class="btn btn-ghost" type="button" data-open="' + p.id + '">' + esc(L.viewNotes) + '</button>' +
        '<button class="btn btn-ghost spritz-btn" type="button" data-spritz>' + esc(L.spritz) + '</button>' +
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

  /* ---------------- full-screen spray ----------------
     Hero: the real box lifts off the carousel to centre stage, the real bottle slides out of it and a fine mist fills the
     whole screen. The mist settles as stains that spell out the fragrance's details.
     Product dialog: a full-screen stage that plays the same box -> bottle -> mist, then inks the details in. */
  var fx = null, fxT = [], fxSrc = null, fxY = 0, fxRaf = 0, fxGen = 0;
  // Stain centres as % of the viewport: kept to the margins and corners on wide screens.
  var FX_POS = {
    wide:  [[10, 22], [90, 17], [10, 66], [90, 60], [13, 90], [88, 88]],
    mid:   [[12, 10], [76, 10], [27, 10], [76, 22]],   // tablet: one row in the dialog's image band, clear of the text
    heroMid: [[19, 32], [81, 32], [19, 50], [81, 50]],   // tablet hero: the carousel's side zones, clear of the headline and the buy row
    small: [[22, 14], [78, 30], [24, 55], [76, 76]],
    heroSmall: [[19, 0.33], [81, 0.33], [19, 0.78], [81, 0.78]]   // phone hero: x in %, y as a fraction of the carousel's height, so it clears the headline on any screen height
  };
  function fxEl() {
    if (fx) return fx;
    fx = document.createElement("div");
    fx.className = "fx"; fx.setAttribute("aria-hidden", "true");
    if (hasPopover) fx.setAttribute("popover", "manual");   // top layer: sits above the open <dialog>
    document.body.appendChild(fx);
    return fx;
  }
  function clearFx() {
    fxT.forEach(clearTimeout); fxT = [];
    fxGen++; if (fxRaf) { cancelAnimationFrame(fxRaf); fxRaf = 0; }
    if (fxSrc) { fxSrc.classList.remove("emerge"); fxSrc = null; }
    if (!fx) return;
    if (fx.getAnimations) { try { fx.getAnimations({ subtree: true }).forEach(function (a) { a.cancel(); }); } catch (e) {} }
    fx.classList.remove("show", "still"); fx.innerHTML = "";
    if (hasPopover) { try { if (fx.matches(":popover-open")) fx.hidePopover(); } catch (e) {} }
  }
  function buildFx(p) {
    var w = window.innerWidth, pos = w <= 600 ? FX_POS.small : w <= 900 ? (pDlg.open ? FX_POS.mid : FX_POS.heroMid) : FX_POS.wide, n = p.notes || {};
    if (w <= 600 && !pDlg.open && stageEl) {   // phone hero: anchor the rows to the carousel
      var sr = stageEl.getBoundingClientRect();
      pos = FX_POS.heroSmall.map(function (a) { return [a[0], (sr.top + sr.height * a[1]) / window.innerHeight * 100]; });
    }
    var items = [[L.top, n.top], [L.heart, n.heart], [L.base, n.base], [L.family, [p.family]], [L.occasions, p.occasions], [L.mood, [p.audience + " · " + p.mood]]];
    var html = "", k;
    for (k = 0; k < pos.length; k++) {
      var list = (items[k][1] || []).slice(0, k < 3 && w > 600 ? 3 : 2).map(esc).join(" · ");
      html += '<div class="stain" style="--x:' + pos[k][0] + '%;--y:' + pos[k][1] + '%;--n:' + k + '"><b>' + items[k][0] + '</b><span>' + list + '</span></div>';
    }
    fx.setAttribute("style", pal(p));
    fx.innerHTML = html;
  }
  function hexRgb(h) {
    h = String(h).replace("#", ""); if (h.length === 3) h = h.replace(/./g, "$&$&");
    var v = parseInt(h, 16); return [v >> 16 & 255, v >> 8 & 255, v & 255];
  }
  // Fine mist: soft additive puffs that expand and thin out, plus a few bright droplets that arc and fall.
  function mistRun(cv, nx, ny, rgb, dur, smoke) {   // smoke: slow, wide, faint drift instead of a spray
    var gen = fxGen;
    var W = window.innerWidth, H = window.innerHeight, phone = W <= 600, dpr = Math.min(window.devicePixelRatio || 1, phone ? 1.5 : 2);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    var ctx = cv.getContext("2d"); ctx.scale(dpr, dpr);
    var spr = document.createElement("canvas"); spr.width = spr.height = 64;
    var sc = spr.getContext("2d"), c = rgb.join(","), g = sc.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(" + c + ",1)"); g.addColorStop(.35, "rgba(" + c + ",.45)"); g.addColorStop(1, "rgba(" + c + ",0)");
    sc.fillStyle = g; sc.fillRect(0, 0, 64, 64);
    var ps = [], acc = 0, t0 = performance.now(), last = t0, S = Math.max(W, H), cap = phone ? 420 : 900, per = smoke ? 2 : phone ? 12 : 22;
    function rnd(a, b) { return a + Math.random() * (b - a); }
    function emit() {
      if (smoke) { var sa = -Math.PI / 2 + (Math.random() - .5) * 2.4; ps.push({ x: nx + rnd(-W * .16, W * .16), y: ny + rnd(-8, 8), vx: Math.cos(sa) * rnd(.02, .09) * S, vy: Math.sin(sa) * rnd(.02, .07) * S, m: true, s: rnd(54, 110), life: rnd(3.4, 5.4), age: 0, a: rnd(.07, .15) }); return; }
      var wide = Math.random() < .2, a = -Math.PI / 2 + (Math.random() + Math.random() + Math.random() - 1.5) * (wide ? 1.9 : 1.05), mist = Math.random() < .88;
      var sp = mist ? rnd(.35, 1.35) * S : rnd(.6, 1.5) * S;
      ps.push({ x: nx + rnd(-3, 3), y: ny, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, m: mist, s: mist ? rnd(14, 38) : rnd(1.5, 3.4), life: mist ? rnd(1.8, 3.4) : rnd(.7, 1.5), age: 0, a: mist ? rnd(.2, .45) : rnd(.7, 1) });
    }
    function frame(now) {
      if (gen !== fxGen) return;
      var dt = Math.min(.05, (now - last) / 1000), el = now - t0, i, p, k, u, f, s;
      last = now;
      if (el < dur) {
        if (smoke) { acc += 22 * dt; while (acc >= 1) { acc--; emit(); } }   // time-based, so a fast display does not pile up and burn out to white
        else for (i = 0; i < per && ps.length < cap; i++) emit();
      }
      ctx.clearRect(0, 0, W, H); ctx.globalCompositeOperation = smoke ? "source-over" : "lighter";   // smoke must never add up to white
      for (i = ps.length - 1; i >= 0; i--) {
        p = ps[i]; p.age += dt;
        if (p.age >= p.life) { ps.splice(i, 1); continue; }
        k = Math.exp(-(p.m ? 2.6 : 1.4) * dt);
        p.vx *= k; p.vy = p.vy * k + (p.m ? -14 : 260) * dt;   // mist drifts up a touch, droplets fall
        p.x += p.vx * dt; p.y += p.vy * dt;
        u = p.age / p.life; f = Math.min(1, p.age / .12) * Math.pow(1 - u, 1.4);
        ctx.globalAlpha = p.a * f * (smoke ? .8 : 1);
        if (p.m) { s = p.s * (1 + u * 2.6); ctx.drawImage(spr, p.x - s, p.y - s, s * 2, s * 2); }
        else { ctx.fillStyle = "rgb(255,244,214)"; ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, 6.283); ctx.fill(); }
      }
      if (el < dur || ps.length) fxRaf = requestAnimationFrame(frame); else { fxRaf = 0; ctx.clearRect(0, 0, W, H); }
    }
    fxRaf = requestAnimationFrame(frame);
  }
  function playFx(src, origin, p, wait) {
    if (!src) return;
    clearFx(); fxEl();
    if (!hasPopover) (pDlg.open ? pDlg : document.body).appendChild(fx);
    buildFx(p); fxY = window.scrollY;
    if (hasPopover) { try { fx.showPopover(); } catch (e) {} }
    if (reduceMotion.matches || !fx.animate) {   // no motion: just show the details for a few seconds
      fx.classList.add("show", "still");
      fxT.push(setTimeout(clearFx, 6000));
      return;
    }
    var W = window.innerWidth, H = window.innerHeight, phone = W <= 600;
    var veil = document.createElement("div"), cv = document.createElement("canvas"), st = document.createElement("div");
    veil.className = "fx-veil"; cv.className = "fx-mist"; st.className = "fxs";
    var cx = W / 2, cy = phone ? H * .54 : H * .5, rgb = mistRgb(p), E = "cubic-bezier(.22,.8,.2,1)";
    veil.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1100, delay: wait, easing: "ease-out", fill: "both" });
    fxT.push(setTimeout(function () { if (fxSrc) fxSrc.classList.add("emerge"); }, wait + 80));   // the badge bottle leaves the carousel
    fxSrc = src;
    if (p.video) {   // a filmed reveal for this fragrance: plays in a portrait frame, then the details ink in
      var vh = Math.min(H * (phone ? .4 : .78), 760), vw = vh * 9 / 16;
      if (vw > W * .8) { vw = W * .8; vh = vw * 16 / 9; }
      st.style.cssText = "width:" + vw + "px;height:" + vh + "px;left:" + (cx - vw / 2) + "px;top:" + (cy - vh / 2) + "px";
      st.innerHTML = '<video class="fxv" muted playsinline preload="auto" poster="' + esc(p.poster || "") + '" src="' + esc(p.video) + '"></video>';
      fx.insertBefore(veil, fx.firstChild); fx.appendChild(st);
      var vid = $("video", st); vid.muted = true;
      st.animate([{ opacity: 0, transform: "scale(.94)" }, { opacity: 1, transform: "none" }], { duration: 1000, delay: wait, easing: E, fill: "both" });
      st.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(.96)" }], { duration: 1100, delay: wait + 10800, easing: "ease-in", fill: "forwards" });
      veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1300, delay: wait + 11000, easing: "ease-in", fill: "forwards" });
      fxT.push(setTimeout(function () { try { vid.currentTime = 0; var pr = vid.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {} }, wait + 500));
      fxT.push(setTimeout(function () { fx.classList.add("show"); }, wait + 6000));
      fxT.push(setTimeout(function () { if (fxSrc) fxSrc.classList.remove("emerge"); }, wait + 11600));
      fxT.push(setTimeout(clearFx, wait + 12600));
      return;
    }
    // Drawer reveal: the box lifts to centre stage, its sleeve slides up and away, the bottle rises out of the tray onto a glass plinth, smoke curls, mist sprays.
    var hbx = phone ? H * .26 : Math.min(H * .5, 520), wbx = hbx * p.boxAspect;
    var o = origin(), s0 = Math.min(1.3, o.h / hbx), home = "translate(" + (o.x - cx) + "px," + (o.y - cy) + "px) scale(" + s0 + ")";
    var sm = document.createElement("canvas"); sm.className = "fx-mist";
    st.style.cssText = "width:" + wbx + "px;height:" + hbx + "px;left:" + (cx - wbx / 2) + "px;top:" + (cy - hbx / 2) + "px;" + bv(p);
    st.innerHTML = '<span class="fxplinth"></span><span class="fxtray"></span><span class="fxb"><img src="' + esc(p.bottle) + '" alt=""></span><img class="fxbox" src="' + esc(p.image) + '" alt="">';
    fx.insertBefore(cv, fx.firstChild); fx.insertBefore(sm, fx.firstChild); fx.insertBefore(veil, fx.firstChild); fx.appendChild(st);
    var bt = $(".fxb", st), box = $(".fxbox", st), tray = $(".fxtray", st), pl = $(".fxplinth", st), up = "translateY(-14%) scale(" + Math.max(1, Math.min(1.3, .85 / (p.bottleRatio * .82))).toFixed(3) + ")";
    veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1300, delay: wait + 9200, easing: "ease-in", fill: "forwards" });
    st.animate([   // the box lifts off the carousel to centre stage
      { opacity: 0, transform: home },
      { opacity: 1, offset: .12 },
      { opacity: 1, transform: "none" }], { duration: 1300, delay: wait, easing: E, fill: "both" });
    st.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(.95)" }],
      { duration: 1100, delay: wait + 8600, easing: "ease-in", fill: "forwards" });
    box.animate([   // the sleeve slides up off the tray
      { opacity: 1, transform: "none" },
      { opacity: 1, transform: "translateY(-80%)", offset: .72 },
      { opacity: 0, transform: "translateY(-96%)" }], { duration: 1500, delay: wait + 1300, easing: "cubic-bezier(.6,.05,.2,1)", fill: "both" });
    bt.animate([{ opacity: 0, transform: "scale(.82)" }, { opacity: 1, transform: "scale(.9)" }], { duration: 800, delay: wait + 1300, easing: "ease-out", fill: "both" });
    bt.animate([{ transform: "scale(.9)" }, { transform: up }], { duration: 1500, delay: wait + 2800, easing: E, fill: "both" });   // the bottle rises out of the tray
    tray.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(10%) scale(.96)" }], { duration: 1100, delay: wait + 3100, easing: "ease-in", fill: "both" });
    pl.animate([{ opacity: 0, transform: "scaleX(.5)" }, { opacity: 1, transform: "none" }], { duration: 1200, delay: wait + 3300, easing: E, fill: "both" });
    bt.animate([{ transform: up }, { transform: "translateY(-17%) scale(1.3) rotate(-4deg)" }, { transform: up }], { duration: 520, delay: wait + 4500, easing: "ease-in-out" });
    fxT.push(setTimeout(function () { var r = pl.getBoundingClientRect(); mistRun(sm, r.left + r.width / 2, r.top + r.height * .5, rgb, 5200, true); }, wait + 3300));   // slow smoke around the plinth
    fxT.push(setTimeout(function () { var r = bt.getBoundingClientRect(); mistRun(cv, r.left + r.width / 2, r.top + r.height * .08, rgb, 1300); }, wait + 4650));   // the spritz
    fxT.push(setTimeout(function () { fx.classList.add("show"); }, wait + 5200));
    fxT.push(setTimeout(function () { if (fxSrc) fxSrc.classList.remove("emerge"); }, wait + 9300));
    fxT.push(setTimeout(clearFx, wait + 10800));
  }
  function mistRgb(p) { return hexRgb(p.palette.colors[1]).map(function (v) { return Math.round(v + (255 - v) * .5); }); }

  function reveal(wait) {   // hero carousel
    var el = $(".cf-item.on", stageEl); if (!el) return;
    playFx(el, function () { var r = $(".cf-box", el).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, h: r.height }; }, P[cf.i], wait);
  }
  function revealDialog(p, wait) {   // product details: box and bottle play in, mist sprays, then the details ink in
    var pd = $(".pd", pDlg); if (!pd) return;
    clearFx();
    $$(".pd-info > *", pd).forEach(function (el, i) { el.style.setProperty("--i", i); });
    pd.classList.remove("play");
    if (reduceMotion.matches) return;
    void pd.offsetWidth; pd.classList.add("play");
    var pv = $(".pd-vid", pd);
    if (pv) { try { pv.currentTime = 0; var pr = pv.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {} }
    fxEl(); fx.setAttribute("style", pal(p));
    if (!hasPopover) pDlg.appendChild(fx);
    var cv = document.createElement("canvas"); cv.className = "fx-mist"; fx.appendChild(cv);
    if (hasPopover) { try { fx.showPopover(); } catch (e) {} }
    fxT.push(setTimeout(function () {
      var b = $(".pd-stack .bt", pd); if (!b) return;
      var r = b.getBoundingClientRect();
      mistRun(cv, r.left + r.width / 2, r.top + r.height * .08, mistRgb(p), 1300);
    }, wait + 2500));
    fxT.push(setTimeout(clearFx, wait + 6500));
  }
  window.addEventListener("scroll", function () {   // hero spray: drop it once the hero has scrolled away
    if (fx && fxSrc && !pDlg.open && Math.abs(window.scrollY - fxY) > 80) clearFx();
  }, { passive: true });

  function go(i, play) {
    var next = ((i % cf.n) + cf.n) % cf.n;
    if (next === cf.i) { if (play) reveal(0); return; }
    cf.i = next; layout(); panel(); theme(true);
    if (play) reveal(450); else clearFx();
  }

  function initHero() {
    if (!stageEl) return;
    buildHero();
    $("#cfPrev").addEventListener("click", function () { go(cf.i - 1, true); });
    $("#cfNext").addEventListener("click", function () { go(cf.i + 1, true); });
    dotsEl.addEventListener("click", function (e) { var d = e.target.closest(".cf-dot"); if (d) go(+d.dataset.i, true); });
    panelEl.addEventListener("click", function (e) { if (e.target.closest("[data-spritz]")) reveal(0); });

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
        t.classList.add("done"); t.textContent = L.addedBtn;
        toast(ap.name + " " + L.added);
        setTimeout(function () { t.classList.remove("done"); syncAddBtn(t); }, 1500);
      }
      return;
    }
    if (e.target.closest("[data-fx-replay]")) { if (pdCur) revealDialog(pdCur, 0); return; }
    if ((t = e.target.closest("[data-open]"))) { openProduct(t.dataset.open); return; }
    if ((t = e.target.closest("[data-inc]"))) { add(t.dataset.inc, 1); return; }
    if ((t = e.target.closest("[data-dec]"))) {
      var id = t.dataset.dec; if ((cart[id] || 0) <= 1) remove(id); else add(id, -1); return;
    }
    if ((t = e.target.closest("[data-rm]"))) { remove(t.dataset.rm); return; }
    if (e.target.closest("[data-quiz]")) { openQuiz(); return; }
    if ((t = e.target.closest("[data-quiz-pick]"))) { qAns.push(t.dataset.quizPick); renderQuiz(); return; }
    if (e.target.closest("[data-quiz-back]")) { qAns.pop(); renderQuiz(); return; }
    if (e.target.closest("[data-quiz-restart]")) { qAns = []; renderQuiz(); return; }
    if (e.target.closest("[data-close]")) { clearFx(); e.target.closest("dialog").close(); return; }
    if (e.target.tagName === "DIALOG") { clearFx(); e.target.close(); return; }   // backdrop click
    var pl = e.target.closest("[data-page]");
    if (pl) { e.preventDefault(); if (!(B.orderApiUrl && pl.getAttribute("data-page") === "contact")) openPage(pl.getAttribute("data-page")); return; }   // with the shop admin on, shop.js shows its own contact form
    if (e.target.closest("[data-soon]")) { e.preventDefault(); toast(L.pageSoon); }
  });
  cartBtn.addEventListener("click", openCart);
  $("#clearCart").addEventListener("click", function () { cart = {}; saveCart(); renderCart(); updateCount(); });
  /* ---- Order API: when settings.orderApiUrl is set, orders go to the shop admin instead of WhatsApp ---- */
  var API = String(B.orderApiUrl || "").replace(/\/+$/, "");
  var oDlg = $("#orderDialog"), oForm = $("#orderForm"), oErr = $("#orderError"), oBusy = false;
  if (API) $("#checkoutBtn").textContent = "Place order";
  function orderError(msg) { oErr.textContent = msg; oErr.hidden = !msg; if (msg) oErr.scrollIntoView({ block: "nearest" }); }
  function openOrder() {
    $("#cartDialog").close();
    oForm.hidden = false; $("#orderDone").hidden = true; orderError("");
    oDlg.showModal();
    if (window.munumTrack) window.munumTrack("checkout_start");
    catalogue().then(function (cat) {   // lets the extras hide the address for digital-only carts
      var items; try { items = cartToItems(cat); } catch (e) { items = []; }
      document.dispatchEvent(new CustomEvent("munum:order-open", { detail: { cat: cat, items: items } }));
    }).catch(function () {});
  }
  // Turn the cart into [{sku, qty}] using the shop's own catalogue, so prices and stock are the shop's, not the browser's.
  function cartToItems(cat) {
    var skus = {};
    (cat.products || []).forEach(function (p) { (p.sizes || []).forEach(function (s) { skus[p.id + "@" + s.ml] = s.sku; }); });
    var items = [];
    Object.keys(cart).forEach(function (k) {
      var it = parseKey(k); if (!it) return;
      if (!skus[it.key]) throw new Error(it.p.name + " (" + it.s.label + ") is not available to order online yet.");
      items.push({ sku: skus[it.key], qty: cart[it.key] });
    });
    return items;
  }
  function firstError(body) {
    if (body && body.errors) { var k = Object.keys(body.errors)[0]; if (k) return body.errors[k][0]; }
    return (body && body.message) || "Sorry, we could not place your order. Please try again.";
  }
  // Remember the cart once an email or phone is typed, so the shop can send one reminder if the order is not finished.
  var catPromise;
  function catalogue() { return catPromise || (catPromise = fetch(API + "/api/catalogue", { headers: { Accept: "application/json" } }).then(function (r) { if (!r.ok) throw new Error("catalogue"); return r.json(); })); }
  function captureCart() {
    var f = oForm.elements, email = f.email.value.trim(), phone = f.phone.value.trim();
    if (!count() || !(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || phone.length >= 7)) return;
    catalogue().then(function (cat) {
      return fetch(API + "/api/cart", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ email: email || null, phone: phone || null, name: f.name.value.trim() || null, items: cartToItems(cat) }) });
    }).catch(function () {});   // never bother the customer about this
  }
  if (API) { oForm.elements.email.addEventListener("change", captureCart); oForm.elements.phone.addEventListener("change", captureCart); }
  oForm.addEventListener("submit", function (e) {
    e.preventDefault();
    if (oBusy) return;
    var f = oForm.elements, bad = false;
    ["name", "phone"].forEach(function (n) {
      var empty = !f[n].value.trim(); f[n].setAttribute("aria-invalid", empty); if (empty) bad = true;
    });
    if (bad) { orderError("Please fill in your name and phone."); return; }
    orderError(""); oBusy = true;
    var btn = $("#orderSubmit"); btn.disabled = true; btn.textContent = "Placing order…";
    function done() { oBusy = false; btn.disabled = false; btn.textContent = "Place order"; }
    fetch(API + "/api/catalogue", { headers: { Accept: "application/json" } })
      .then(function (r) { if (!r.ok) throw new Error("catalogue"); return r.json(); })
      .then(function (cat) {
        var items = cartToItems(cat);
        if (!items.length) throw new Error(L.cartEmpty);
        var ex = window.munumOrderExtras ? window.munumOrderExtras(items, cat) : {};   // delivery choice, codes, digital-only
        var needAddress = !ex.noAddress;
        ["city", "address"].forEach(function (n) { f[n].setAttribute("aria-invalid", needAddress && !f[n].value.trim()); });
        if (needAddress && (!f.city.value.trim() || !f.address.value.trim())) throw new Error("Please fill in your city and address.");
        var body = {
          customer: { name: f.name.value.trim(), phone: f.phone.value.trim(), email: f.email.value.trim() || null },
          items: items, payment_method: "cod", note: f.note.value.trim() || null
        };
        if (needAddress) body.address = { line1: f.address.value.trim(), city: f.city.value.trim() };
        Object.keys(ex.fields || {}).forEach(function (k) { body[k] = ex.fields[k]; });
        return fetch(API + "/api/checkout", {
          method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(body)
        });
      })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (b) { return { ok: r.ok, body: b }; }); })
      .then(function (res) {
        done();
        if (!res.ok) { orderError(firstError(res.body)); return; }
        cart = {}; saveCart(); renderCart(); updateCount();
        oForm.hidden = true; oForm.reset(); $("#orderDone").hidden = false;
        var b = res.body, owed = b.toPay != null ? b.toPay : b.total;
        $("#orderDoneMsg").textContent = "Your order " + b.order + " is placed. Total " + money(b.total) +
          (b.paidWithGiftCard ? ", " + money(b.paidWithGiftCard) + " paid by gift card" : "") +
          (owed > 0 ? ". " + money(owed) + " to pay on delivery or pickup" : ". Nothing more to pay") + ". We will contact you to confirm.";
        document.dispatchEvent(new CustomEvent("munum:order-placed", { detail: b }));
        track("purchase", { ga: { transaction_id: b.order, currency: curCode(), value: b.total }, fb: "Purchase", fbp: { value: b.total, currency: curCode() } });
      })
      .catch(function (err) {
        done();
        var m = err && err.message;
        orderError(m && m !== "catalogue" && !/fetch|network/i.test(m) ? m : "We could not reach the shop. Please check your connection and try again" + (String(B.whatsappNumber || "").replace(/\D/g, "") ? ", or order on WhatsApp." : "."));
      });
  });

  $("#checkoutBtn").addEventListener("click", function () {
    if (!count()) { cartError(L.cartEmpty); return; }
    track("begin_checkout", { ga: { currency: curCode(), value: cartValue() }, fb: "InitiateCheckout", fbp: { value: cartValue(), currency: curCode() } });
    if (API) { openOrder(); return; }
    var num = String(B.whatsappNumber || "").replace(/\D/g, "");
    if (!num) { toast(L.waNotSet, true); return; }
    var sub = 0, ph = false;
    var lines = Object.keys(cart).map(parseKey).filter(Boolean).map(function (it) {
      var q = cart[it.key]; sub += it.s.price * q; if (it.s.priceIsPlaceholder) ph = true;
      return "• " + it.p.name + " (" + it.s.label + ") × " + q + " — " + money(it.s.price * q);
    });
    var msg = L.waIntro.replace("{name}", B.name) + "\n" + lines.join("\n") +
      "\n\n" + L.waSubtotal + ": " + money(sub) + (ph ? " " + L.waPending : "") +
      "\n\n" + L.waFooter;
    var url = "https://wa.me/" + num + "?text=" + encodeURIComponent(msg);
    track("whatsapp_order_click", { ga: { currency: curCode(), value: sub }, fb: "Lead", fbp: { value: sub, currency: curCode() } });
    var w = window.open(url, "_blank", "noopener");
    if (!w) location.href = url;   // popup blocked: navigate instead
  });
  $("#productBody").addEventListener("scroll", function () { pDlg.classList.toggle("scrolled", this.scrollTop > 40); }, { passive: true });   // dark fade behind the close button once content scrolls under it
  pDlg.addEventListener("cancel", clearFx);   // Esc
  pDlg.addEventListener("close", function () { clearFx(); if (lastFocus && lastFocus.focus) lastFocus.focus(); });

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

  /* ---------------- editable page copy (content/site.json) ---------------- */
  var SITE = window.SITE || {};
  function sitePath(path) { return path.split(".").reduce(function (o, k) { return o == null ? o : o[k]; }, SITE); }
  // "*word*" becomes <em>, a newline becomes <br>; everything else is escaped.
  function rich(t) { return esc(t).replace(/\*([^*]+)\*/g, "<em>$1</em>").replace(/\n/g, "<br>"); }
  function bindSite() {
    $$("[data-c]").forEach(function (el) {
      var v = sitePath(el.getAttribute("data-c"));
      if (typeof v !== "string") return;
      if (v === "") { el.hidden = true; return; }
      el.innerHTML = rich(v);
    });
    if (API) $("#checkoutBtn").textContent = "Place order";   // the shop takes orders itself, not WhatsApp
    var eb = SITE.hero && SITE.hero.eyebrow;
    if (eb && eb.length) {
      $("#heroEyebrow").innerHTML = eb.map(function (t) { return "<span>" + esc(t) + "</span>"; })
        .join('<span class="sep" aria-hidden="true">&middot;</span>');
    }
    var pn = SITE.collection && SITE.collection.priceNote;
    if (pn) $("#priceNote").textContent = pn;
    var f = SITE.footer || {};
    (f.social || []).forEach(function (x) {
      var a = $('.social a[aria-label="' + x.label + '"]');
      if (a && x.url) { a.href = x.url; a.target = "_blank"; a.rel = "noopener"; a.removeAttribute("data-soon"); }
    });
    $$(".brand-text").forEach(function (bt) {
      if (B.wordmark) bt.querySelector("b").textContent = B.wordmark;
      if (B.wordmarkSub) bt.querySelector("small").textContent = B.wordmarkSub;
    });
    var st = SITE.story || {};
    if (st.image1) $(".plate.p1 img").src = st.image1;
    if (st.image2) $(".plate.p2 img").src = st.image2;
    var ex = $("#footExplore");
    if (ex && f.explore) {
      ex.innerHTML = "<h3>" + rich(f.exploreTitle || "Explore") + "</h3>" + f.explore.filter(function (x) {   // skip links to sections that are switched off
        return !((x.url === "#reviews" && !PH.reviews.length) || (x.url === "#newsletter" && !B.orderApiUrl && !B.newsletterEndpoint && !(B.whatsappOptIn && B.whatsappNumber)));
      }).map(function (x) {
        return '<a href="' + esc(x.url || "#") + '">' + esc(x.label) + "</a>";
      }).join("");
    }
    var care = $("#footCare");
    if (care) {   // pages with text open in a dialog; empty ones stay out of the footer until there is something to say
      var pg = (window.PAGES || []).filter(function (x) { return x.body && x.body.length; }).map(function (x) {
        return '<a href="#' + esc(x.id) + '" data-page="' + esc(x.id) + '">' + esc(x.label) + "</a>";
      });
      var ext = (f.care || []).filter(function (x) { return x.url; }).map(function (x) {
        return '<a href="' + esc(x.url) + '" target="_blank" rel="noopener">' + esc(x.label) + "</a>";
      });
      care.innerHTML = '<h3>' + rich(f.careTitle || "Customer Care") + "</h3>" + pg.concat(ext).join("");
    }
  }
  bindSite();

  $("#yr").textContent = new Date().getFullYear();
  // Footer WhatsApp icon opens a chat when a number is configured.
  var waNum = String(B.whatsappNumber || "").replace(/\D/g, ""), waLink = $('.social a[aria-label="WhatsApp"]');
  var fc = $("#footContact");   // the number, in plain sight, for people who would rather call or message from a phone
  if (fc && waNum) {
    var shown = /^92\d{10}$/.test(waNum) ? "0" + waNum.slice(2, 5) + " " + waNum.slice(5) : "+" + waNum;
    fc.innerHTML = 'WhatsApp <a href="https://wa.me/' + esc(waNum) + '" target="_blank" rel="noopener">' + esc(shown) + "</a>"; fc.hidden = false;
  }
  if (waNum && waLink) { waLink.href = "https://wa.me/" + waNum; waLink.target = "_blank"; waLink.rel = "noopener"; waLink.removeAttribute("data-soon"); }
  $("#footCaution p").textContent = B.caution.join(" ");
  loadCart();
  renderGrid(); initHero(); initReel(); renderStory(); renderFamilies(); renderReviews(); initNewsletter();
  renderCart(); updateCount(); observe(); initSticky();
})();
