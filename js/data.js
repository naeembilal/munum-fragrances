/* ==========================================================================
   MUNUM FRAGRANCES — SITE DATA  (edit this file; no layout code needs to change)

   Sections
   1. BRAND      – name, strings, currency, cart limits
   2. PRODUCTS   – the six Extrait de Parfum fragrances.   [SOURCE: PDF + box photos]
                   Fields marked "EDITORIAL" are derived by us, not in the PDF.
   3. FAMILIES   – scent-family discovery block.              [EDITORIAL]
   4. PLACEHOLDER_CONTENT – reviews, brand copy, prices.      [PLACEHOLDER]
                   Everything here is invented and meant to be replaced.
   ========================================================================== */

/* 1. BRAND ---------------------------------------------------------------- */
window.BRAND = {
  name: "Munum Fragrances",
  wordmark: "MUNUM",
  wordmarkSub: "FRAGRANCES",
  origin: "Made in Pakistan",
  currency: "PKR",            // shown as a prefix, e.g. "PKR 9,500"
  locale: "en-PK",
  maxQtyPerItem: 10,          // cart error handling: per-line limit
  storageKey: "munum.cart.v1",
  // Shown on every product (PDF caution text, verbatim in meaning)
  caution: [
    "Flammable until dry.",
    "Keep away from flames and heat.",
    "Avoid spraying in eyes.",
    "For external use only."
  ],
  // Newsletter: leave empty to use the built-in demo handler (no network).
  // Set to a URL to POST { email } as JSON.
  newsletterEndpoint: "",
  // Checkout = WhatsApp order. Digits only, with country code, no "+" (e.g. "923001234567").
  // Leave empty and Checkout shows a "not connected" message instead.
  whatsappNumber: "923001234567"
};

/* 2. PRODUCTS  [SOURCE: PDF "Munum Perfumes boxes.pdf"] ------------------- */
/* Sizes: each product lists its sizes. `price: null` or `available: false` shows
   "Coming soon" and cannot be ordered. 50 ml prices are the client's final PKR prices
   (Dec 2026); 100 ml is not on sale yet. Set `priceIsPlaceholder: true` on a size to
   label it again. `image` = box front, `bottle` = cut-out. boxAspect / bottleAspect =
   width / height of those files; bottleRatio = bottle height / box height, measured
   from the client's own render of the two together, so they sit at true relative size. */
function SIZES(price) {
  return [
    { ml: 50,  label: "50 ML / 1.7 FL. OZ.",  price: price, priceIsPlaceholder: false, available: true },
    { ml: 100, label: "100 ML / 3.4 FL. OZ.", price: null, priceIsPlaceholder: false, available: false }
  ];
}
/* `theme.motif` picks the animated backdrop in the hero (blossom, fruit, citrus,
   waves, smoke). `bottle` is the real bottle photo shown beside the box.      */
window.PRODUCTS = [
  {
    id: "she-rules",
    name: "She Rules",
    audience: "For Women",
    type: "EXTRAIT DE PARFUM",
    sizes: SIZES(3499),
    image: "assets/she-rules.webp", bottle: "assets/bottles/she-rules.webp", sheet: "assets/sheets/she-rules.webp", gallery: ["assets/gallery/she-rules-1.webp", "assets/gallery/she-rules-2.webp", "assets/gallery/she-rules-3.webp"],
    boxAspect: 0.5878, bottleAspect: 0.6611, bottleRatio: 0.75, theme: { motif: "blossom" },
    // Packaging palette -> card accent (bg = gradient behind the box, ink = text on it)
    palette: { label: "Vivid red, orange & purple", colors: ["#E4352B", "#F7931E", "#6A2C91"] },
    family: "Floral Oriental",                // EDITORIAL (derived from notes)
    families: ["floral", "oriental", "citrus"], // EDITORIAL
    mood: "Commanding",                        // EDITORIAL
    scentProfile: "Unapologetically Her. She Rules is engineered for the ambitious, modern woman who commands every room she enters with effortless authority. Opening with a luminous burst of Italian bergamot, neroli, and crisp orange blossom, the scent radiates brilliant confidence. As it unfolds, a complex floral heart of jasmine sambac meets warm, enveloping amber and Madagascar bourbon vanilla. Grounded in a rich 30% Extrait base of Ambrofix and clean white musk, She Rules leaves an indelible, lingering impression of success and strength.",
    notes: {
      top:   ["Italian Bergamot", "Neroli Bud", "Sparkling Tangerine"],
      heart: ["Orange Blossom Essence", "Jasmine Sambac", "Moss"],
      base:  ["Amber (Ambrofix)", "Bourbon Vanilla", "White Musk", "Benzoin"]
    },
    occasions: ["Executive & Boardroom Presence", "Formal Galas & Evening Wear"],
    tagline: "Signature Daily Power Fragrance",
    ingredients: "Alcohol Denat. (70% Vol.), Parfum (Fragrance), Aqua (Water), Linalool, Limonene, Hydroxycitronellal, Benzyl Salicylate, Coumarin, Geraniol, Citronellol."
  },
  {
    id: "attrax",
    name: "Attrax",
    audience: "For Men",
    type: "EXTRAIT DE PARFUM",
    sizes: SIZES(2999),
    image: "assets/attrax.webp", bottle: "assets/bottles/attrax.webp", sheet: "assets/sheets/attrax.webp", gallery: ["assets/gallery/attrax-1.webp", "assets/gallery/attrax-2.webp"],
    boxAspect: 0.5756, bottleAspect: 0.4914, bottleRatio: 0.9, theme: { motif: "waves" },
    palette: { label: "Pale aqua", colors: ["#BFEAE4", "#7FD6D0", "#F6C58A"] },
    family: "Aquatic Spicy",
    families: ["aquatic", "woody", "citrus"],
    mood: "Magnetic",
    scentProfile: "Electric charisma engineered for raw attraction. Attrax opens with an irresistible burst of juicy aquatic melon and zesty lemon sparked by fresh ginger. The heart unfolds into a fiery, magnetic blend of crunchy cardamom, crisp green apple, and refined lavender. Settling into a seductive base of warm amberwood, tonka bean, and earthy vetiver, Attrax creates a lingering scent bubble that commands close-proximity desire.",
    notes: {
      top:   ["Aquatic Melon (Calone)", "Zesty Lemon", "Fresh Ginger"],
      heart: ["Crunchy Cardamom", "Crisp Green Apple", "French Lavender"],
      base:  ["Warm Amberwood", "Tonka Bean", "Haitian Vetiver", "Smoky Cade"]
    },
    occasions: ["Date Nights & Evening Seduction", "Clubbing & High-Energy Socials"],
    tagline: "Year-Round Signature Nightwear",
    ingredients: "Alcohol Denat. (70% Vol.), Parfum (Fragrance), Aqua (Water), Limonene, Linalool, Coumarin, Citral, Citronellol, Geraniol."
  },
  {
    id: "mavrix",
    name: "Mavrix",
    audience: "For Men",
    type: "EXTRAIT DE PARFUM",
    sizes: SIZES(3999),
    image: "assets/mavrix.webp", bottle: "assets/bottles/mavrix.webp", sheet: "assets/sheets/mavrix.webp", gallery: ["assets/gallery/mavrix-1.webp", "assets/gallery/mavrix-2.webp", "assets/gallery/mavrix-3.webp"],
    boxAspect: 0.6322, bottleAspect: 0.4156, bottleRatio: 0.79, theme: { motif: "citrus" },
    palette: { label: "Dark blue with gold trim", colors: ["#0F2152", "#1B3A86", "#E08A1E"] },
    family: "Citrus Woody",
    families: ["citrus", "woody"],
    mood: "Composed",
    scentProfile: "Timeless sophistication and luminous freshness. Mavrix is engineered for the sharp, executive leader who commands respect through understated elegance. Opening with a brilliant, sparkling burst of Japanese yuzu, lemon verbena, and bergamot, the scent leads with crisp citrus energy. As it unfolds, a tranquil heart of blue lotus, nutmeg, and cinnamon meets a rich 30% Extrait base of earthy Haitian vetiver, sandalwood, and clean musk, delivering exceptional 10+ hour corporate presence.",
    notes: {
      top:   ["Japanese Yuzu", "Tart Lemon", "Bergamot", "Lemon Verbena"],
      heart: ["Blue Lotus", "Fresh Spicy Nutmeg", "Cinnamon", "Bourbon Geranium"],
      base:  ["Haitian Vetiver", "Sandalwood", "Cedarwood", "Amber", "Musk"]
    },
    occasions: ["Executive Boardroom Wear", "Formal Daytime Meetings"],
    tagline: "Clean Professional Signature",
    ingredients: "Alcohol Denat. (70% Vol.), Parfum (Fragrance), Aqua (Water), Limonene, Linalool, Citronellol, Geraniol, Citral, Coumarin, Isoeugenol."
  },
  {
    id: "axion",
    name: "Axion",
    audience: "For Men",
    type: "EXTRAIT DE PARFUM",
    sizes: SIZES(3499),
    image: "assets/axion.webp", bottle: "assets/bottles/axion.webp", sheet: "assets/sheets/axion.webp", gallery: ["assets/gallery/axion-1.webp", "assets/gallery/axion-2.webp", "assets/gallery/axion-3.webp"],
    boxAspect: 0.6489, bottleAspect: 0.4041, bottleRatio: 0.95, theme: { motif: "waves" },
    palette: { label: "Black with neon yellow & blue", colors: ["#0B0B0F", "#C6E21B", "#1E78C8"] },
    family: "Aquatic Fresh",
    families: ["aquatic", "citrus", "woody"],
    mood: "Energised",
    // Text below is transcribed from the Axion box's back panel (photo from the client).
    scentProfile: "An invigorating high-performance aquatic hybrid. Axion captures the fresh ocean breeze and crisp fig leaf of Infinite Aqua, seamlessly elevated by a dark cedarwood, mint, and incense backbone. Formulated at a refined 25% Extrait de Parfum strength, it delivers a magnetic fresh executive sillage built for all-day wear.",
    notes: {
      top:   ["Ocean Breeze", "Crisp Fig Leaf", "Grapefruit", "Zesty Lemon", "Mint"],
      heart: ["Water Lily", "Lavender", "Nutmeg", "Pink Pepper", "Ginger"],
      base:  ["Cedarwood", "Incense", "Labdanum", "Amberwood", "White Musks"]
    },
    occasions: ["Daily Signature Scent", "Gym & Athletic Performance"],
    tagline: "Versatile All-Season Fresh Wear",
    ingredients: "Alcohol Denat. (70% Vol.), Parfum (Fragrance), Aqua (Water), Limonene, Linalool, Coumarin, Citronellol, Alpha Isomethyl Ionone, Citral, Geraniol."
  },
  {
    id: "vexus",
    name: "Vexus",
    audience: "For Men",
    type: "EXTRAIT DE PARFUM",
    sizes: SIZES(3999),
    image: "assets/vexus.webp", bottle: "assets/bottles/vexus.webp", sheet: "assets/sheets/vexus.webp", gallery: ["assets/gallery/vexus-1.webp", "assets/gallery/vexus-2.webp", "assets/gallery/vexus-3.webp"],
    boxAspect: 0.6244, bottleAspect: 0.7134, bottleRatio: 0.8, theme: { motif: "smoke" },
    palette: { label: "Black with vivid blue & purple", colors: ["#0A0A12", "#2F4BFF", "#8B2FE0"] },
    family: "Smoky Oriental",
    families: ["oriental", "woody"],
    mood: "Dominant",
    scentProfile: "Unapologetic, high-octane authority meets intoxicating dark sweetness. Vexus opens with a sharp, magnetic clash of smoky black pineapple, juicy blackcurrant, and crisp bergamot layered over a sweet, addictive burst of wild pear. As it evolves, rich birch smoke and clary sage fuse seamlessly with warm cinnamon and lavender, creating an irresistible aura of power and charm. Settling into a deep base of dark vanilla, rich ambergris, and oakmoss, Vexus is built for the man who dominates every space he walks into.",
    notes: {
      top:   ["Smoky Pineapple", "Wild Pear", "Italian Bergamot", "Blackcurrant"],
      heart: ["Dry Birch Smoke", "Cinnamon Spice", "Clary Sage", "Moroccan Jasmine"],
      base:  ["Dark Vanilla Bean", "Ambergris", "Rich Oakmoss", "Patchouli"]
    },
    occasions: ["High-End Nightlife & VIP Events", "Signature Evening Wear"],
    tagline: "Fall & Winter Statement",
    ingredients: "Alcohol Denat. (70% Vol.), Parfum (Fragrance), Aqua (Water), Limonene, Linalool, Citral, Coumarin, Geraniol."
  },
  {
    id: "so-what",
    name: "So What",
    audience: "For Women",
    type: "EXTRAIT DE PARFUM",
    sizes: SIZES(2999),
    image: "assets/so-what.webp", bottle: "assets/bottles/so-what.webp", sheet: "assets/sheets/so-what.webp", gallery: ["assets/gallery/so-what-1.webp", "assets/gallery/so-what-2.webp", "assets/gallery/so-what-3.webp"],
    boxAspect: 0.6, bottleAspect: 0.6969, bottleRatio: 0.69, theme: { motif: "fruit" },
    palette: { label: "Candy pink & magenta", colors: ["#F4C6DD", "#C2185B", "#E8A3C8"] },
    family: "Fruity Floral",
    families: ["floral", "oriental", "citrus"],
    mood: "Playful",
    // Text below is transcribed from the So What box's back panel (photo from the client).
    scentProfile: "Unapologetically sweet, impossibly charming, and entirely unbothered. So What is engineered for the Gen Z trendsetter who lives life on her own terms. Opening with an addictive, effervescent burst of purple passionfruit, juicy citrus, and Shangri-La peony, the fragrance radiates instant youthful energy. As the vibe deepens, a luxurious heart of solar orange blossom and glowing amber resins, derived from elite celestial perfumery, melts into a high-performance 30% Extrait dry-down of creamy vanilla and clean white musk. A playful statement fragrance that leaves an unforgettable trail.",
    notes: {
      top:   ["Purple Passionfruit", "Shangri-La Peony", "Grapefruit", "Red Berries"],
      heart: ["Solar Orange Blossom", "Vanilla Orchid", "Jasmine Petals"],
      base:  ["Glowing Amber Resins", "Bourbon Vanilla", "Sunlit Woods", "White Musk"]
    },
    occasions: ["Social Hangouts & Content Days", "High-Energy Daytime Wear", "Casual Nights Out"],
    tagline: "Playful Statement Fragrance",
    ingredients: "Alcohol Denat. (70% Vol.), Parfum (Fragrance), Aqua (Water), Limonene, Linalool, Benzyl Salicylate, Citronellol, Geraniol, Alpha-Isomethyl Ionone."
  }
];

/* 3. FAMILIES  [EDITORIAL — mapped from each product's notes] ------------- */
window.FAMILIES = [
  { id: "citrus",   name: "Citrus",   mood: "Bright & Awake",
    blurb: "Bergamot, yuzu, lemon and tangerine open most of the collection with clean, sparkling energy. Choose citrus for mornings, meetings and a sharp first impression." },
  { id: "aquatic",  name: "Aquatic",  mood: "Cool & Effortless",
    blurb: "Ocean breeze, water lily and aquatic melon. Fresh, airy and easy to wear all season, from the gym to the weekend." },
  { id: "woody",    name: "Woody",    mood: "Grounded & Composed",
    blurb: "Vetiver, sandalwood, cedarwood and amberwood give structure and a long, quiet finish. Understated authority." },
  { id: "floral",   name: "Floral",   mood: "Radiant & Poised",
    blurb: "Jasmine sambac, neroli and orange blossom. A luminous heart with warmth beneath it." },
  { id: "oriental", name: "Oriental", mood: "Deep & Magnetic",
    blurb: "Amber, bourbon vanilla, ambergris and warm spice. Rich, resinous and made for the evening." }
];

/* 4. PLACEHOLDER_CONTENT  [PLACEHOLDER — replace before launch] ----------- */
window.PLACEHOLDER_CONTENT = {
  // Short brand-story paragraphs. Facts taken from the PDF: Made in Pakistan,
  // Extrait de Parfum, 30% Extrait base, 70% vol. alcohol, 50 ml.
  story: {
    eyebrow: "The House",
    title: "Engineered with intent. Crafted in Pakistan.",
    paragraphs: [
      "Every Munum fragrance begins with a person and an entrance: the executive, the host, the one who walks in and changes the room. We build each scent around that moment, then refine it until it holds.",
      "Our Extrait de Parfum compositions are built on a rich 30% Extrait base and presented in an elegant flacon, composed to last from the first spray to the last handshake.",
      "Crafted by Munum Fragrances, Made in Pakistan."
    ],
    pillars: [
      { k: "30%", v: "Extrait strength", note: "Across the range" },
      { k: "50 ml", v: "Extrait de Parfum", note: "100 ml arriving soon" },
      { k: "6", v: "Signature scents", note: "Two for her, four for him" }
    ]
  },
  // Clearly fictional sample reviews.
  reviews: [
    { name: "Sample Reviewer A.", location: "Karachi", product: "mavrix", rating: 5,
      text: "Clean, sharp, and it stays through a full day of meetings. The citrus opening is exactly what I wanted." },
    { name: "Sample Reviewer S.", location: "Lahore", product: "she-rules", rating: 5,
      text: "Warm vanilla underneath, bright on top. I get compliments every time I wear it to the office." },
    { name: "Sample Reviewer H.", location: "Islamabad", product: "vexus", rating: 5,
      text: "Dark, smoky and sweet. This is my winter evening scent now, and it fills a room without shouting." },
    { name: "Sample Reviewer Z.", location: "Dubai", product: "axion", rating: 4,
      text: "Fresh and versatile. Works for the gym and still feels polished enough for dinner." }
  ],
  reviewsNote: "Sample testimonials: placeholder content, not real customers.",
  shipping: "Complimentary delivery on orders over PKR 15,000 (placeholder policy)."
};
