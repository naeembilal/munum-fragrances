/* Mun'um Fragrances — app logic. Reads window.BRAND / PRODUCTS / FAMILIES /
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
  var cart = {};   // { productId: qty }
  var storageOK = true;

  function loadCart() {
    try {
      var raw = localStorage.getItem(B.storageKey);
      if (!raw) return;
      var data = JSON.parse(raw);
      if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("bad shape");
      Object.keys(data).forEach(function (id) {
        var q = parseInt(data[id], 10);
        if (byId[id] && q > 0) cart[id] = Math.min(q, B.maxQtyPerItem);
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

  function add(id, qty) {
    var p = byId[id];
    if (!p) { toast("Sorry, that product is no longer available.", true); return false; }
    qty = qty || 1;
    var next = (cart[id] || 0) + qty;
    if (next > B.maxQtyPerItem) {
      var msg = "You can order up to " + B.maxQtyPerItem + " of each fragrance.";
      cartError(msg); toast(msg, true); return false;
    }
    if (next < 1) { delete cart[id]; } else { cart[id] = next; }
    cartError("");
    saveCart(); renderCart(); updateCount(true);
    return true;
  }
  function remove(id) { delete cart[id]; cartError(""); saveCart(); renderCart(); updateCount(); }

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
  function priceHTML(p) {
    return '<span class="price">' + money(p.price) + (p.priceIsPlaceholder ? "<small>Placeholder price*</small>" : "") + "</span>";
  }
  function syncAddBtn(btn) {
    if (btn.classList.contains("done")) return;
    var n = cart[btn.dataset.id] || 0;
    btn.textContent = n >= B.maxQtyPerItem ? "Limit reached (" + n + ")" : n ? "Add another (" + n + ")" : "Add to cart";
  }

  function renderGrid() {
    $("#productGrid").innerHTML = P.map(function (p) {
      return '<article class="card reveal" style="' + grad(p) + '" data-id="' + p.id + '">' +
        '<button class="card-media" type="button" data-open="' + p.id + '" aria-label="View details for ' + esc(p.name) + '">' +
          '<span class="badge">' + esc(p.audience) + '</span>' +
          '<img src="' + esc(p.image) + '" alt="' + esc(p.name) + ' ' + esc(p.type.toLowerCase()) + ' box, ' + esc(p.palette.label.toLowerCase()) + '" width="562" height="832" loading="lazy">' +
        '</button>' +
        '<div class="card-body">' +
          '<div class="card-top"><h3>' + esc(p.name) + '</h3>' +
            '<span class="swatch" role="img" aria-label="Packaging palette: ' + esc(p.palette.label) + '">' +
            p.palette.colors.map(function (c) { return '<i style="background:' + c + '"></i>'; }).join("") + '</span></div>' +
          '<p class="family">' + esc(p.family) + " &middot; " + esc(p.type) + '</p>' +
          '<p class="tag">' + esc(p.tagline) + '</p>' +
          '<p class="size">' + esc(p.size) + '</p>' +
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
        '<div class="pd-media"><img src="' + esc(p.image) + '" alt="' + esc(p.name) + ' box" width="562" height="832"></div>' +
        '<div class="pd-info">' +
          '<p class="pd-type">' + esc(p.type) + " &middot; " + esc(p.audience) + '</p>' +
          '<h2 id="pdName">' + esc(p.name) + '</h2>' +
          '<p class="pd-family">' + esc(p.family) + " &middot; " + esc(p.size) + '</p>' +
          '<h4>Scent profile</h4><p class="profile">' + esc(p.scentProfile) + '</p>' +
          '<h4>Fragrance notes</h4><dl class="pyramid">' + rows.map(function (r) {
            return "<div><dt>" + r[0] + "</dt><dd>" + r[1].map(esc).join(", ") + "</dd></div>";
          }).join("") + '</dl>' +
          '<h4>Wearing occasions</h4><ul class="occ">' + p.occasions.map(function (o) { return "<li>" + esc(o) + "</li>"; }).join("") + '</ul>' +
          '<p class="profile pd-tagline">' + esc(p.tagline) + '</p>' +
          '<h4>Ingredients</h4><p class="ingr">' + esc(p.ingredients) + '</p>' +
          '<div class="caution"><b>Caution</b><p>' + B.caution.map(esc).join(" ") + '</p></div>' +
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
        var p = byId[id], q = cart[id], line = p.price * q; sub += line; if (p.priceIsPlaceholder) ph = true;
        return '<div class="line-item" style="' + grad(p) + '">' +
          '<div class="th" style="background:linear-gradient(145deg,var(--a1),var(--a2),var(--a3))"><img src="' + esc(p.image) + '" alt=""></div>' +
          '<div><b>' + esc(p.name) + '</b><small>' + esc(p.size) + '</small>' +
            '<div class="qty"><button type="button" data-dec="' + id + '" aria-label="Decrease quantity of ' + esc(p.name) + '">&minus;</button>' +
            '<span aria-live="polite">' + q + '</span>' +
            '<button type="button" data-inc="' + id + '" aria-label="Increase quantity of ' + esc(p.name) + '">+</button></div></div>' +
          '<div class="line-end">' + money(line) + '<button class="rm" type="button" data-rm="' + id + '" aria-label="Remove ' + esc(p.name) + ' from cart">Remove</button></div></div>';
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

  /* ---------------- global events ---------------- */
  document.addEventListener("click", function (e) {
    var t;
    if ((t = e.target.closest(".add"))) {
      var ok = add(t.dataset.id, 1);
      if (ok) {
        t.classList.add("done"); t.textContent = "Added ✓";
        toast(byId[t.dataset.id].name + " added to your cart.");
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
    var lines = Object.keys(cart).filter(function (id) { return byId[id]; }).map(function (id) {
      var p = byId[id], q = cart[id]; sub += p.price * q; if (p.priceIsPlaceholder) ph = true;
      return "• " + p.name + " (" + p.size + ") × " + q + " — " + money(p.price * q);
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
  renderGrid(); renderStory(); renderFamilies(); renderReviews(); initNewsletter();
  renderCart(); updateCount(); observe();
})();
