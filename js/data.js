/* ==========================================================================
   MUNUM FRAGRANCES: content loader.

   All editable content now lives in /content/*.json and is edited through the
   admin panel at /admin (Sveltia CMS, saves to this GitHub repo). You can also
   edit the JSON files by hand.

     content/settings.json  brand strings, currency, WhatsApp number, newsletter
     content/site.json      page copy: hero, section headings, story, reviews, footer
     content/products.json  the fragrances (names, prices, notes, images, gallery)
     content/families.json  scent-family discovery block

   This file fetches them, builds the globals the page code expects
   (BRAND, PRODUCTS, FAMILIES, PLACEHOLDER_CONTENT, SITE), then starts js/app.js.
   ========================================================================== */
(function () {
  "use strict";
  var FILES = ["settings", "site", "products", "families"];

  function get(name) {
    if (window.__pre && window.__pre[name]) return window.__pre[name];   // started early by a script in index.html
    // no-cache = always revalidate, so an edit shows up on the next visit
    return fetch("content/" + name + ".json", { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error(name + ".json: HTTP " + r.status);
      return r.json();
    });
  }

  // The admin stores uploaded pictures as "/assets/uploads/x.png" (leading slash). This site is served
  // from a sub-path, so make every such path relative to the page.
  function relPaths(v) {
    if (typeof v === "string") return /^\/assets\//.test(v) ? v.slice(1) : v;
    if (Array.isArray(v)) return v.map(relPaths);
    if (v && typeof v === "object") { Object.keys(v).forEach(function (k) { v[k] = relPaths(v[k]); }); }
    return v;
  }

  function fail(err) {
    if (window.console) console.error("Content failed to load:", err);
    var box = document.createElement("p");
    box.style.cssText = "padding:2rem;text-align:center;font-family:sans-serif";
    box.textContent = "Sorry, the collection could not be loaded. Please refresh the page. If you opened this file directly from disk, serve the folder over http instead.";
    document.body.insertBefore(box, document.body.firstChild);
  }

  Promise.all(FILES.map(get)).then(function (d) {
    d = relPaths(d);
    var settings = d[0], site = d[1];
    window.BRAND = Object.assign({ storageKey: "munum.cart.v1" }, settings);
    window.SITE = site;
    window.PRODUCTS = d[2].products;
    window.FAMILIES = d[3].families;
    window.PLACEHOLDER_CONTENT = {
      story: site.story,
      reviews: (site.reviews && site.reviews.items) || [],
      reviewsNote: (site.reviews && site.reviews.note) || "",
      shipping: settings.shipping || ""
    };
    var seo = site.seo || {};
    if (seo.title) document.title = seo.title;
    [["meta[name=description]", seo.description], ["meta[property='og:title']", seo.ogTitle || seo.title],
     ["meta[property='og:description']", seo.ogDescription || seo.description]].forEach(function (m) {
      var el = document.querySelector(m[0]);
      if (el && m[1]) el.setAttribute("content", m[1]);
    });
    /* Structured data for search engines, built from the live content so it never drifts from the page. */
    try {
      var abs = function (u) { return new URL(u, document.baseURI).href; }, home = abs("."), cur = settings.currency || "PKR";
      var social = ((site.footer && site.footer.social) || []).map(function (x) { return x.url; }).filter(Boolean);
      var org = { "@type": "Organization", "@id": home + "#org", name: settings.name || "Munum Fragrances", url: home, logo: abs("assets/logo-mark.png") };
      if (social.length) org.sameAs = social;
      if (settings.whatsappNumber) org.contactPoint = { "@type": "ContactPoint", telephone: "+" + settings.whatsappNumber, contactType: "customer service" };
      var items = d[2].products.map(function (p) {
        var sizes = (p.sizes || []).filter(function (z) { return z.available && z.price; });
        if (!sizes.length) return null;
        return { "@type": "Product", name: p.name, description: p.tagline + ". " + p.type.charAt(0) + p.type.slice(1).toLowerCase() + ", " + p.audience.toLowerCase() + ".", sku: p.id, image: abs(p.image), brand: { "@id": home + "#org" }, category: p.family,
          offers: sizes.map(function (z) { return { "@type": "Offer", name: z.ml + " ml", price: z.price, priceCurrency: cur, availability: "https://schema.org/InStock", itemCondition: "https://schema.org/NewCondition", url: home + "#collection" }; }) };
      }).filter(Boolean);
      var tag = document.getElementById("ldData");
      if (tag) tag.textContent = JSON.stringify({ "@context": "https://schema.org", "@graph": [org].concat(items) });
    } catch (e) { /* structured data is optional */ }
    var s = document.createElement("script");
    s.src = "js/app.js?v=20261214c";
    // Shop-admin features (menus, banners, redirects, contact form) load after the page is ready, and only matter when orderApiUrl is set.
    if (settings.orderApiUrl) s.onload = function () { var x = document.createElement("script"); x.src = "js/shop.js?v=20261214c"; x.onload = function () { var y = document.createElement("script"); y.src = "js/shop-extras.js?v=20261214c"; document.body.appendChild(y); }; document.body.appendChild(x); };
    document.body.appendChild(s);
  }).catch(fail);
})();
