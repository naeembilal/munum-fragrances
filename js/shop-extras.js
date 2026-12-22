/* Munum Fragrances: shop-admin extras (reviews, related fragrances, pre-order and digital notes, pickup, codes and gift cards,
   payment proof upload, journal). Runs only when settings.orderApiUrl points at the shop admin, after shop.js.
   Everything fails quietly: if the admin is down or a feature is switched off in Settings, the site looks as it did before.
   All text from the admin is put on the page with textContent, never as HTML. */
(function () {
  "use strict";
  var B = window.BRAND || {};
  var API = String(B.orderApiUrl || "").replace(/\/+$/, "");
  if (!API) return;

  var $ = function (s, r) { return (r || document).querySelector(s); };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function get(path) { return fetch(API + path, { headers: { Accept: "application/json" } }).then(function (r) { if (!r.ok) throw new Error(path + " " + r.status); return r.json(); }); }
  function post(path, body) {
    var isForm = typeof FormData !== "undefined" && body instanceof FormData;
    return fetch(API + path, { method: "POST", headers: isForm ? { Accept: "application/json" } : { "Content-Type": "application/json", Accept: "application/json" }, body: isForm ? body : JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (b) { if (r.status === 429) b = { message: "Too many attempts. Please wait a minute and try again." }; return { ok: r.ok, body: b }; }); });
  }
  function firstError(b) {
    if (b && b.errors) { var k = Object.keys(b.errors)[0]; if (k) return b.errors[k][0]; }
    return (b && b.message) || "Something went wrong. Please try again.";
  }
  function safeUrl(u) { return /^(https?:\/\/|\/)/i.test(String(u || "")) ? String(u) : null; }
  function money(n) { return (B.currency || "PKR") + " " + Number(n).toLocaleString("en-US"); }

  var cat, features = {}, pickup = null;
  function catalogue() { return cat || (cat = get("/api/catalogue")); }
  var cfg = get("/api/config").then(function (c) { features = c.features || {}; pickup = c.pickup || null; window.munumDeals = c.auto_discounts || []; document.dispatchEvent(new CustomEvent("munum:deals")); return c; }).catch(function () { return {}; });

  /* ---------------- checkout: delivery or pickup, discount code, gift card, referral code ---------------- */
  var form = $("#orderForm"), lastDigitalOnly = false;
  var xDelivery, xBox;
  if (form) {
    var anchor = form.querySelector(".fine");
    cfg.then(function () {
      if (pickup) {
        var lab = el("label", null, "How would you like it?");
        xDelivery = el("select"); xDelivery.name = "x_delivery";
        [["delivery", "Deliver to me"], ["pickup", "I will pick it up" + (pickup.address ? " (" + pickup.address + ")" : "")]].forEach(function (o) { var op = el("option", null, o[1]); op.value = o[0]; xDelivery.appendChild(op); });
        lab.appendChild(xDelivery); form.insertBefore(lab, anchor);
        xDelivery.addEventListener("change", syncAddress);
      }
      xBox = el("details", "order-codes");
      xBox.appendChild(el("summary", null, "Have a discount code, gift card or referral code?"));
      [["x_discount", "Discount code", 40], ["x_gift", "Gift card code", 30], ["x_referral", "Friend's referral code", 20]].forEach(function (f) {
        var l = el("label", null, f[1]), i = el("input"); i.name = f[0]; i.maxLength = f[2]; i.autocomplete = "off"; i.setAttribute("autocapitalize", "characters"); l.appendChild(i); xBox.appendChild(l);
      });
      form.insertBefore(xBox, anchor);
    });
  }
  function syncAddress() {
    var hide = lastDigitalOnly || (xDelivery && xDelivery.value === "pickup");
    ["city", "address"].forEach(function (n) { var l = form.elements[n] && form.elements[n].closest("label"); if (l) l.hidden = hide; });
    if (xDelivery) xDelivery.closest("label").hidden = lastDigitalOnly;
  }
  function digitalSet(c) { var s = {}; (c.products || []).forEach(function (p) { (p.sizes || []).forEach(function (z) { if (z.digital) s[z.sku] = true; }); }); return s; }
  document.addEventListener("munum:order-open", function (e) {
    var d = digitalSet(e.detail.cat), items = e.detail.items || [];
    lastDigitalOnly = items.length > 0 && items.every(function (i) { return d[i.sku]; });
    syncAddress();
    var note = $("#digitalNote"); if (note) note.remove();
    if (lastDigitalOnly) { note = el("p", "fine", "This is a digital item: no delivery address is needed. We email your download link once payment is confirmed."); note.id = "digitalNote"; form.insertBefore(note, form.querySelector(".fine")); }
  });
  window.munumOrderExtras = function (items, c) {
    var d = digitalSet(c), digitalOnly = items.length > 0 && items.every(function (i) { return d[i.sku]; });
    var pick = !digitalOnly && xDelivery && xDelivery.value === "pickup", f = {};
    if (pick) f.delivery = "pickup";
    var v = function (n) { return form.elements[n] ? form.elements[n].value.trim() : ""; };
    if (v("x_discount")) f.discount_code = v("x_discount");
    if (v("x_gift")) f.gift_card = v("x_gift");
    if (v("x_referral")) f.referral_code = v("x_referral");
    return { noAddress: digitalOnly || pick, fields: f };
  };
  document.addEventListener("munum:order-placed", function () {
    ["x_discount", "x_gift", "x_referral"].forEach(function (n) { if (form.elements[n]) form.elements[n].value = ""; });
    if (lastDigitalOnly) { var m = $("#orderDoneMsg"); if (m) m.textContent += " Your download link is emailed once payment is confirmed."; }
  });

  /* ---------------- product dialog: notes, related fragrances, reviews ---------------- */
  function stars(n) { return "★".repeat(n) + "☆".repeat(5 - n); }
  document.addEventListener("munum:product", function (e) {
    var id = e.detail.id, root = $("#productBody .pd-info");
    if (!root || root.querySelector(".pd-extra")) return;
    var box = el("div", "pd-extra"); root.appendChild(box);
    catalogue().then(function (c) {
      var p = (c.products || []).filter(function (x) { return x.id === id; })[0]; if (!p) return;
      (p.sizes || []).forEach(function (s) {
        if (s.digital) box.appendChild(el("p", "pd-note", "Digital download: delivered by email once payment is confirmed. No shipping."));
        else if (s.backorder) box.appendChild(el("p", "pd-note", s.ml + " ml is a pre-order" + (s.backorderNote ? ": " + s.backorderNote : ". It ships once new stock arrives.")));
      });
      var known = {}; (window.PRODUCTS || []).forEach(function (x) { known[x.id] = x; });
      var rel = (p.related || []).filter(function (r) { return known[r] && r !== id; }).slice(0, 4);
      if (rel.length) {
        var h = el("h4", null, "You may also like"), row = el("div", "sizes"); box.appendChild(h); box.appendChild(row);
        rel.forEach(function (r) {
          var b = el("button", "chip", known[r].name); b.type = "button";
          b.addEventListener("click", function () { if (window.munumOpenProduct) window.munumOpenProduct(r); });
          row.appendChild(b);
        });
      }
    }).catch(function () {});
    cfg.then(function () { if (features.reviews) reviews(id, box); });
  });

  function reviews(id, box) {
    var sec = el("div", "pd-reviews"); box.appendChild(sec);
    get("/api/reviews?product=" + encodeURIComponent(id)).then(function (r) {
      sec.appendChild(el("h4", null, "Reviews" + (r.summary && r.summary.count ? " (" + r.summary.avg + " of 5, " + r.summary.count + ")" : "")));
      if (!r.reviews.length) sec.appendChild(el("p", "fine", "No reviews yet. Be the first."));
      r.reviews.slice(0, 5).forEach(function (v) {
        var item = el("figure", "pd-rev"), s = el("div", "stars", stars(v.rating)); s.setAttribute("role", "img"); s.setAttribute("aria-label", v.rating + " out of 5 stars");
        item.appendChild(s);
        if (v.title) item.appendChild(el("b", null, v.title));
        item.appendChild(el("p", null, v.body));
        item.appendChild(el("figcaption", null, v.name + (v.verified ? " · verified buyer" : "") + " · " + v.date));
        if (v.reply) item.appendChild(el("p", "pd-reply", "Munum: " + v.reply));
        sec.appendChild(item);
      });
      var open = el("button", "btn btn-line", "Write a review"); open.type = "button"; sec.appendChild(open);
      open.addEventListener("click", function () { open.remove(); sec.appendChild(reviewForm(id)); });
    }).catch(function () { sec.remove(); });
  }
  function reviewForm(id) {
    var f = el("form", "order-form pd-revform"); f.noValidate = true;
    f.innerHTML = '<p class="cart-error" role="alert" hidden></p>' +
      '<label>Rating<select name="rating"><option value="5">5 – Loved it</option><option value="4">4</option><option value="3">3</option><option value="2">2</option><option value="1">1</option></select></label>' +
      '<label>Your name<input name="name" maxlength="80" required></label><label>Email (not shown)<input name="email" type="email" maxlength="190"></label>' +
      '<label>Title (optional)<input name="title" maxlength="120"></label><label>Your review<textarea name="body" rows="4" maxlength="2000" required></textarea></label>' +
      '<input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true"><button class="btn btn-gold" type="submit">Send review</button>';
    var err = $(".cart-error", f), busy = false;
    f.addEventListener("submit", function (e) {
      e.preventDefault(); if (busy) return;
      var x = f.elements;
      if (!x.name.value.trim() || x.body.value.trim().length < 10) { err.textContent = "Please add your name and at least a sentence."; err.hidden = false; return; }
      busy = true; err.hidden = true;
      post("/api/reviews", { product: typeof id === "function" ? id() : id, rating: parseInt(x.rating.value, 10), name: x.name.value.trim(), email: x.email.value.trim() || null, title: x.title.value.trim() || null, body: x.body.value.trim(), website: x.website.value })
        .then(function (r) {
          busy = false;
          if (!r.ok) { err.textContent = firstError(r.body); err.hidden = false; return; }
          var done = el("p", "pd-note", r.body.message || "Thank you. Your review will appear once it has been checked."); f.replaceWith(done);
        }).catch(function () { busy = false; err.textContent = "We could not send your review. Please try again."; err.hidden = false; });
    });
    return f;
  }

  /* ---------------- homepage reviews: latest approved reviews of every fragrance ---------------- */
  // app.js hides #reviews (and its links) while there is nothing curated; it comes back here once the admin answers.
  cfg.then(function () {
    var sec = $("#reviews"), grid = $("#reviewGrid"); if (!sec || !grid || !features.reviews) return;
    get("/api/reviews/recent").then(function (r) {
      var list = r.reviews || [], sum = r.summary || {};
      var line = el("p", "rev-summary", sum.count ? "★ " + sum.avg + " of 5 from " + sum.count + (sum.count === 1 ? " review" : " reviews") : "No reviews yet. Be the first.");
      grid.parentNode.insertBefore(line, grid);
      if (list.length) {
        grid.textContent = ""; grid.classList.add("live");
        list.forEach(function (v) {
          var item = el("figure", "rev"), s = el("div", "stars", stars(v.rating)); s.setAttribute("role", "img"); s.setAttribute("aria-label", v.rating + " out of 5 stars");
          item.appendChild(s);
          if (v.title) item.appendChild(el("b", "rev-title", v.title));
          item.appendChild(el("blockquote", null, v.body));
          if (v.reply) item.appendChild(el("p", "pd-reply", "Munum: " + v.reply));
          var cap = el("figcaption"); cap.appendChild(el("b", null, v.name + (v.verified ? " · verified buyer" : "")));
          cap.appendChild(document.createTextNode(v.productName + " · " + v.date)); item.appendChild(cap);
          grid.appendChild(item);
        });
      }
      var open = el("button", "btn btn-gold rev-write", "Write a review"); open.type = "button"; open.addEventListener("click", openReview);
      grid.parentNode.insertBefore(open, grid.nextSibling);
      sec.hidden = false;
      Array.prototype.forEach.call(document.querySelectorAll('a[href="#reviews"]'), function (a) { a.hidden = false; });
    }).catch(function () {});
  });
  var revDlg;
  function openReview() {
    var products = window.PRODUCTS || []; if (!products.length) return;
    if (!revDlg) {
      revDlg = el("dialog", "drawer order"); revDlg.setAttribute("aria-labelledby", "revDlgTitle");
      revDlg.innerHTML = '<div class="drawer-head"><h2 id="revDlgTitle">Write a review</h2><button class="close" type="button" data-close aria-label="Close">&times;</button></div><div class="drawer-body"></div>';
      revDlg.addEventListener("click", function (e) { if (e.target === revDlg || e.target.closest("[data-close]")) revDlg.close(); });
      document.body.appendChild(revDlg);
    }
    var body = $(".drawer-body", revDlg); body.textContent = "";
    var pick = el("label", "rev-pick", "Which fragrance?"), sel = el("select");
    products.forEach(function (p) { var o = el("option", null, p.name); o.value = p.id; sel.appendChild(o); });
    pick.appendChild(sel);
    var form = reviewForm(function () { return sel.value; });
    form.insertBefore(pick, form.querySelector("label"));
    body.appendChild(form); revDlg.showModal();
  }

  /* ---------------- journal (blog) ---------------- */
  cfg.then(function () {
    if (!features.blog) return;
    get("/api/posts?per_page=3").then(function (r) {
      var posts = r.posts || [], before = $("#newsletter"); if (!posts.length || !before) return;
      var sec = el("section", "section journal"); sec.id = "journal"; sec.setAttribute("aria-labelledby", "journalTitle");
      var wrap = el("div", "wrap"), head = el("header", "sec-head");
      head.appendChild(el("p", "eyebrow", "Journal")); var h = el("h2", null, "From the journal"); h.id = "journalTitle"; head.appendChild(h);
      var grid = el("div", "journal-grid"); wrap.appendChild(head); wrap.appendChild(grid); sec.appendChild(wrap);
      posts.forEach(function (p) {
        var card = el("button", "journal-card"); card.type = "button";
        var cover = p.cover && safeUrl(p.cover); if (cover) { var im = el("img"); im.src = cover; im.alt = ""; im.loading = "lazy"; card.appendChild(im); }
        card.appendChild(el("small", null, p.date)); card.appendChild(el("b", null, p.title)); if (p.excerpt) card.appendChild(el("span", null, p.excerpt));
        card.addEventListener("click", function () { openPost(p.slug); });
        grid.appendChild(card);
      });
      before.parentNode.insertBefore(sec, before);
    }).catch(function () {});
  });
  var postDlg;
  function openPost(slug) {
    if (!postDlg) {
      postDlg = el("dialog", "drawer order"); postDlg.setAttribute("aria-labelledby", "postTitle");
      postDlg.innerHTML = '<div class="drawer-head"><h2 id="postTitle"></h2><button class="close" type="button" data-close aria-label="Close">&times;</button></div><div class="drawer-body post-body"></div>';
      postDlg.addEventListener("click", function (e) { if (e.target === postDlg || e.target.closest("[data-close]")) postDlg.close(); });
      document.body.appendChild(postDlg);
    }
    var body = $(".post-body", postDlg); $("#postTitle", postDlg).textContent = ""; body.textContent = "Loading…"; postDlg.showModal();
    get("/api/posts/" + encodeURIComponent(slug)).then(function (p) {
      $("#postTitle", postDlg).textContent = p.title; body.textContent = "";
      (p.paragraphs || []).forEach(function (t) { body.appendChild(el("p", null, t)); });
    }).catch(function () { body.textContent = "We could not load this article. Please try again."; });
  }

  /* ---------------- payment proof upload (for bank transfers arranged with the shop) ---------------- */
  var proofDlg;
  function openProof(e) {
    if (e) e.preventDefault();
    if (!proofDlg) {
      proofDlg = el("dialog", "drawer order"); proofDlg.setAttribute("aria-labelledby", "proofTitle");
      proofDlg.innerHTML = '<div class="drawer-head"><h2 id="proofTitle">Send payment proof</h2><button class="close" type="button" data-close aria-label="Close">&times;</button></div>' +
        '<form class="drawer-body order-form" novalidate><p class="cart-error" role="alert" hidden></p>' +
        '<label>Order number<input name="number" placeholder="MUN-1001" maxlength="30" required></label>' +
        '<label>Phone number on the order<input name="phone" type="tel" maxlength="30" required></label>' +
        '<label>Receipt or screenshot (JPG, PNG, WebP or PDF, up to 5 MB)<input name="file" type="file" accept=".jpg,.jpeg,.png,.webp,.pdf,image/*,application/pdf" required></label>' +
        '<button class="btn btn-gold block" type="submit">Send</button></form>' +
        '<div class="drawer-body order-done" hidden><h3>Thank you</h3><p></p><button class="btn btn-gold block" type="button" data-close>Close</button></div>';
      document.body.appendChild(proofDlg);
      var pf = $("form", proofDlg), perr = $(".cart-error", proofDlg), pdone = $(".order-done", proofDlg), busy = false;
      proofDlg.addEventListener("click", function (ev) { if (ev.target === proofDlg || ev.target.closest("[data-close]")) proofDlg.close(); });
      pf.addEventListener("submit", function (ev) {
        ev.preventDefault(); if (busy) return;
        var x = pf.elements, file = x.file.files[0], num = x.number.value.trim().toUpperCase();
        if (!/^[A-Z0-9-]{3,30}$/.test(num) || !x.phone.value.trim() || !file) { perr.textContent = "Please give the order number, the phone number on the order and a file."; perr.hidden = false; return; }
        if (file.size > 5 * 1024 * 1024) { perr.textContent = "That file is over 5 MB."; perr.hidden = false; return; }
        busy = true; perr.hidden = true;
        var fd = new FormData(); fd.append("phone", x.phone.value.trim()); fd.append("file", file);
        post("/api/orders/" + encodeURIComponent(num) + "/proof", fd).then(function (r) {
          busy = false;
          if (!r.ok) { perr.textContent = firstError(r.body); perr.hidden = false; return; }
          $("p", pdone).textContent = r.body.message || "Thank you. We will confirm your payment shortly."; pf.hidden = true; pf.reset(); pdone.hidden = false;
        }).catch(function () { busy = false; perr.textContent = "We could not send the file. Please try again."; perr.hidden = false; });
      });
    }
    $("form", proofDlg).hidden = false; $(".order-done", proofDlg).hidden = true; $(".cart-error", proofDlg).hidden = true;
    proofDlg.showModal();
  }
  cfg.then(function () {
    var care = $("#footCare"); if (!care || !features.proof_upload) return;
    var a = el("a", null, "Send payment proof"); a.href = "#payment-proof"; a.addEventListener("click", openProof); care.appendChild(a);
  });
})();
