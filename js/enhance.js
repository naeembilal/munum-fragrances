/* Munum Fragrances: storefront extras.
   Saved fragrances, share links, recently viewed, a short promise strip, a trust line on every
   fragrance and an optional gift message at checkout. Works on its own: needs only window.BRAND
   and window.PRODUCTS, plus js/app.js (window.munumOpenProduct). No new promises are made here:
   every line comes from facts the shop already states (cash on delivery, WhatsApp, made in Pakistan). */
(function () {
  "use strict";
  var B = window.BRAND || {}, P = window.PRODUCTS || [], byId = {};
  P.forEach(function (p) { byId[p.id] = p; });
  if (!P.length) return;

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function load(k) { try { var v = JSON.parse(localStorage.getItem(k)); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  function put(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode: lists last for this visit only */ } }
  function known(list) { return list.filter(function (id) { return byId[id]; }); }
  function toast(msg) { if (window.munumToast) window.munumToast(msg); }

  var WL = "munum.saved.v1", RV = "munum.recent.v1";
  var saved = known(load(WL)), recent = known(load(RV)), onlySaved = false;
  var HEART = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.600-7.500 10.200-7.500 10.200z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>';

  function isSaved(id) { return saved.indexOf(id) > -1; }
  function toggleSaved(id) {
    var i = saved.indexOf(id);
    if (i > -1) saved.splice(i, 1); else saved.push(id);
    put(WL, saved);
    toast(byId[id].name + (i > -1 ? " removed from your saved list." : " saved."));
    paintSaved();
  }

  /* ---------- saved hearts on cards, the "Saved" filter, and the buttons in the open fragrance ---------- */
  function decorateCards() {
    $$("#productGrid .card").forEach(function (c) {
      if (c.querySelector(".wl")) return;
      var b = document.createElement("button");
      b.type = "button"; b.className = "wl"; b.dataset.wl = c.dataset.id; b.innerHTML = HEART;
      c.appendChild(b);
    });
    paintSaved();
  }
  function paintSaved() {
    $$("[data-wl]").forEach(function (b) {
      var on = isSaved(b.dataset.wl), name = byId[b.dataset.wl].name;
      b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false");
      b.setAttribute("aria-label", (on ? "Remove " : "Save ") + name + (on ? " from" : " to") + " your saved list");
      var lab = b.querySelector(".wl-t"); if (lab) lab.textContent = on ? "Saved" : "Save";
    });
    var tg = $("[data-saved-toggle]");
    if (tg) {
      tg.hidden = !saved.length && !onlySaved;
      tg.querySelector("b").textContent = saved.length;
      tg.setAttribute("aria-pressed", onlySaved ? "true" : "false");
    }
    if (onlySaved && !saved.length) onlySaved = false;
    $$("#productGrid .card").forEach(function (c) { c.hidden = onlySaved && !isSaved(c.dataset.id); });
  }
  function addToggle() {
    var bar = $(".quiz-cta"); if (!bar || $("[data-saved-toggle]")) return;
    var b = document.createElement("button");
    b.type = "button"; b.className = "btn btn-line saved-toggle"; b.dataset.savedToggle = "1"; b.hidden = true;
    b.innerHTML = HEART + '<span>Saved <b>0</b></span>';
    bar.appendChild(b);
  }

  /* ---------- share links: #p=she-rules opens that fragrance ---------- */
  function linkFor(id) { return location.origin + location.pathname + "#p=" + id; }
  function share(id) {
    var p = byId[id], url = linkFor(id), text = p.name + " by " + (B.name || "Munum Fragrances");
    if (navigator.share) { navigator.share({ title: text, url: url }).catch(function () {}); return; }
    var done = function () { toast("Link copied. Paste it in any chat."); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, function () { window.prompt("Copy this link", url); });
    else window.prompt("Copy this link", url);
  }

  /* ---------- the open fragrance: save, share, trust line; remember it; keep the link in the address bar ---------- */
  document.addEventListener("munum:product", function (e) {
    var id = e.detail.id, root = $("#productBody .pd-info");
    recent = [id].concat(recent.filter(function (x) { return x !== id; })).slice(0, 6); put(RV, recent);
    try { history.replaceState(null, "", "#p=" + id); } catch (err) { /* file:// or sandbox */ }
    if (!root || root.querySelector(".pd-trust")) return;
    var anchor = root.querySelector(".pay-note") || root.querySelector(".pd-buy");
    var wa = String(B.whatsappNumber || "").replace(/\D/g, "");
    var box = document.createElement("div");
    box.className = "pd-more";
    box.innerHTML =
      '<div class="pd-actions">' +
        '<button type="button" class="pd-act" data-wl="' + esc(id) + '">' + HEART + '<span class="wl-t">Save</span></button>' +
        '<button type="button" class="pd-act" data-share="' + esc(id) + '"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 15V4m0 0L8 8m4-4 4 4M5 13v6h14v-6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Share</span></button>' +
      '</div>' +
      '<ul class="pd-trust">' +
        '<li>We confirm every order by phone or WhatsApp</li>' +
        (wa ? '<li>Questions about this scent? <a href="https://wa.me/' + wa + '?text=' + encodeURIComponent("Hello Munum, I have a question about " + byId[id].name + ".") + '" target="_blank" rel="noopener">Ask us on WhatsApp</a></li>' : "") +
      '</ul>';
    anchor.insertAdjacentElement("afterend", box);
    paintSaved();
  });
  var pDlg = $("#productDialog");
  if (pDlg) pDlg.addEventListener("close", function () {
    if (/^#p=/.test(location.hash)) { try { history.replaceState(null, "", location.pathname + location.search); } catch (err) {} }
    paintRecent();
  });

  /* ---------- recently viewed ---------- */
  function paintRecent() {
    var host = $("#recentViewed"), grid = $("#productGrid");
    if (!grid) return;
    recent = known(recent);
    if (recent.length < 2) { if (host) host.remove(); return; }
    if (!host) {
      host = document.createElement("div"); host.id = "recentViewed"; host.className = "recent";
      grid.insertAdjacentElement("afterend", host);
    }
    host.innerHTML = '<h3>Recently viewed</h3><div class="recent-row">' + recent.map(function (id) {
      var p = byId[id];
      return '<button type="button" class="recent-item" data-open="' + esc(id) + '"><img src="' + esc(p.bottle || p.image) + '" alt="" loading="lazy"><span>' + esc(p.name) + '</span></button>';
    }).join("") + '</div>';
  }

  /* ---------- a short strip of promises under the first screen ---------- */
  function addStrip() {
    var coll = $("#collection"); if (!coll || $("#promiseStrip")) return;
    var wa = String(B.whatsappNumber || "").replace(/\D/g, "");
    var items = [
      ["Cash on delivery", "Pay when it reaches you"],
      [B.origin || "Made in Pakistan", "Extrait de Parfum, made with care"],
      ["Add a gift message", "Written in your own words at checkout"]
    ];
    if (wa) items.push(["Help on WhatsApp", "Ask about any scent before you buy"]);
    var s = document.createElement("section");
    s.id = "promiseStrip"; s.className = "promise"; s.setAttribute("aria-label", "Why shop with us");
    s.innerHTML = '<ul class="wrap">' + items.map(function (i) { return "<li><b>" + esc(i[0]) + "</b><span>" + esc(i[1]) + "</span></li>"; }).join("") + "</ul>";
    coll.insertAdjacentElement("beforebegin", s);
  }

  /* ---------- optional gift message at checkout: joins the order note ---------- */
  function addGift() {
    var form = $("#orderForm"); if (!form || form.querySelector(".gift-box")) return;
    var note = form.elements.note; if (!note) return;
    var box = document.createElement("div");
    box.className = "gift-box";
    box.innerHTML =
      '<label class="gift-check"><input type="checkbox" name="is_gift"> <span>This is a gift</span></label>' +
      '<label class="gift-msg" hidden>Gift message (optional)<input name="gift_message" maxlength="200" placeholder="Written on a card with the order"></label>';
    note.closest("label").insertAdjacentElement("afterend", box);
    var base = "";
    note.addEventListener("input", function () { base = note.value; });
    box.querySelector("[name=is_gift]").addEventListener("change", function (e) {
      box.querySelector(".gift-msg").hidden = !e.target.checked;
    });
    // Runs before the shop's own submit handler, and rebuilds the note from what the customer typed, so a retry never doubles it.
    form.addEventListener("submit", function () {
      var gift = box.querySelector("[name=is_gift]").checked, msg = box.querySelector("[name=gift_message]").value.trim();
      var parts = [];
      if (gift) parts.push("GIFT" + (msg ? ": " + msg : " (no message)"));
      if (base.trim()) parts.push(base.trim());
      note.value = parts.join(" | ").slice(0, 500);
    }, true);
    document.addEventListener("munum:order-placed", function () {
      base = ""; box.querySelector("[name=is_gift]").checked = false; box.querySelector(".gift-msg").hidden = true; box.querySelector("[name=gift_message]").value = "";
    });
  }

  /* ---------- clicks ---------- */
  document.addEventListener("click", function (e) {
    var t;
    if ((t = e.target.closest("[data-wl]"))) { e.preventDefault(); toggleSaved(t.dataset.wl); return; }
    if ((t = e.target.closest("[data-share]"))) { share(t.dataset.share); return; }
    if (e.target.closest("[data-saved-toggle]")) { onlySaved = !onlySaved; paintSaved(); if (onlySaved) { var g = $("#productGrid"); if (g) g.scrollIntoView({ block: "start", behavior: "smooth" }); } }
  });

  /* ---------- round two: at a glance, notify me, notes on cards, enlarge pictures, help button ---------- */
  function orderable(s) { return s.available !== false && s.price != null; }
  function waUrl(msg) { var wa = String(B.whatsappNumber || "").replace(/\D/g, ""); return wa ? "https://wa.me/" + wa + "?text=" + encodeURIComponent(msg) : ""; }

  function addCardNotes() {
    $$("#productGrid .card").forEach(function (c) {
      if (c.querySelector(".card-notes")) return;
      var p = byId[c.dataset.id], tag = c.querySelector(".tag");
      if (!p || !tag || !p.notes || !p.notes.top || !p.notes.top.length) return;
      var n = document.createElement("p"); n.className = "card-notes";
      n.innerHTML = "<b>Opens with</b> " + p.notes.top.slice(0, 3).map(esc).join(", ");
      tag.insertAdjacentElement("afterend", n);
    });
  }

  function addGlance(id, root) {
    var p = byId[id], fam = root.querySelector(".pd-family");
    if (!p || !fam || root.querySelector(".glance")) return;
    var sold = (p.sizes || []).filter(orderable).map(function (s) { return s.ml + " ml"; }).join(" · ");
    var cells = [["Mood", p.mood], ["Wear it for", (p.occasions || []).slice(0, 1).join("")], ["Strength", p.type], ["On sale", sold]]
      .filter(function (c) { return c[1]; });
    if (!cells.length) return;
    var d = document.createElement("dl"); d.className = "glance";
    d.innerHTML = cells.map(function (c) { return "<div><dt>" + esc(c[0]) + "</dt><dd>" + esc(c[1]) + "</dd></div>"; }).join("");
    fam.insertAdjacentElement("afterend", d);
  }

  function addNotify(id, box) {
    var p = byId[id]; if (!p) return;
    var soon = (p.sizes || []).filter(function (s) { return !orderable(s); });
    if (!soon.length || !waUrl("x")) return;
    var para = document.createElement("p"); para.className = "pd-notify";
    para.innerHTML = soon.map(function (s) {
      return esc(s.ml + " ml") + ' is not on sale yet. <a href="' + waUrl("Hello Munum, please tell me when " + p.name + " " + s.ml + " ml is available.") + '" target="_blank" rel="noopener">Tell me when it is</a>';
    }).join("<br>");
    box.insertBefore(para, box.querySelector(".pd-trust"));
  }
  document.addEventListener("munum:product", function (e) {
    var id = e.detail.id, root = $("#productBody .pd-info"); if (!root) return;
    addGlance(id, root);
    var box = root.querySelector(".pd-more"); if (box && !box.querySelector(".pd-notify")) addNotify(id, box);
  });

  /* enlarge a picture from the gallery or the fragrance sheet */
  var lb = null, lbSet = [], lbAt = 0;
  function lbShow() {
    var im = lbSet[lbAt]; if (!im) return;
    lb.querySelector("img").src = im.currentSrc || im.src; lb.querySelector("img").alt = im.alt || "";
    lb.querySelector(".lb-count").textContent = lbSet.length > 1 ? (lbAt + 1) + " / " + lbSet.length : "";
    lb.querySelectorAll(".lb-nav").forEach(function (b) { b.hidden = lbSet.length < 2; });
  }
  function openLightbox(img) {
    if (!lb) {
      lb = document.createElement("dialog"); lb.className = "lightbox"; lb.setAttribute("aria-label", "Enlarged picture");
      lb.innerHTML = '<button type="button" class="lb-x" aria-label="Close picture">&times;</button><button type="button" class="lb-nav lb-prev" aria-label="Previous picture">&#8249;</button><img alt=""><button type="button" class="lb-nav lb-next" aria-label="Next picture">&#8250;</button><p class="lb-count" aria-live="polite"></p>';
      document.body.appendChild(lb);
      lb.addEventListener("click", function (e) {
        if (e.target.closest(".lb-prev")) { lbAt = (lbAt + lbSet.length - 1) % lbSet.length; lbShow(); }
        else if (e.target.closest(".lb-next")) { lbAt = (lbAt + 1) % lbSet.length; lbShow(); }
        else lb.close();
      });
      lb.addEventListener("keydown", function (e) {
        if (lbSet.length < 2) return;
        if (e.key === "ArrowLeft") { lbAt = (lbAt + lbSet.length - 1) % lbSet.length; lbShow(); }
        if (e.key === "ArrowRight") { lbAt = (lbAt + 1) % lbSet.length; lbShow(); }
      });
    }
    var grp = img.closest(".gal, .sheet");
    lbSet = $$("img", grp); lbAt = Math.max(0, lbSet.indexOf(img));
    lbShow(); if (!lb.open) lb.showModal();
  }
  document.addEventListener("click", function (e) {
    var im = e.target.closest("#productBody .gal img, #productBody .sheet img");
    if (im) openLightbox(im);
  });

  /* a help button on large screens (phones already have the bar at the bottom) */
  function addHelp() {
    var u = waUrl("Hello Munum, I have a question."); if (!u || $("#helpBtn")) return;
    var a = document.createElement("a");
    a.id = "helpBtn"; a.className = "help-btn"; a.href = u; a.target = "_blank"; a.rel = "noopener";
    a.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 20l1.3-4.2A8 8 0 1 1 8.3 18.8L4 20z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg><span>Ask us</span>';
    document.body.appendChild(a);
  }

  function boot2() { addCardNotes(); addHelp(); }

  function boot() {
    boot2(); addStrip(); addToggle(); decorateCards(); paintRecent(); addGift();
    var m = /^#p=([\w-]+)$/.exec(location.hash);
    if (m && byId[m[1]] && window.munumOpenProduct) setTimeout(function () { window.munumOpenProduct(m[1]); }, 250);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
