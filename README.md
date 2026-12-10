# Munum Fragrances — storefront

Static, dependency-free single-page site (HTML + CSS + vanilla JS). No build step.

## Design direction
Editorial luxury: near-black "ink" and warm ivory, with one signature accent, antique gold.
Cormorant Garamond (display serif) paired with Inter (sans). Hero is a 3D coverflow carousel of the six boxes (drag, arrows, keys, horizontal wheel), each with its real bottle, a themed animated backdrop and a spin-and-mist "Spritz" effect; glass-like cards on the dark sections, soft shadows, scroll-reveal and
hover micro-interactions (all disabled under `prefers-reduced-motion`). Each product card takes
its colour from its packaging: She Rules (red/orange/purple), Attrax (pale aqua), Mavrix (navy/gold),
Axion (white/lime/blue), Vexus (black/blue/purple).

## Run
```powershell
cd munum-fragrances
python -m http.server 8765      # then open http://localhost:8765
```
Opening `index.html` directly also works. Fonts are self-hosted in `assets/fonts/` (Latin subset of Cormorant Garamond and Inter, SIL Open Font License), so no external requests are made.

## Files
| File | Purpose |
|---|---|
| `index.html` | Section markup in required order: hero, collection, story, discover, reviews, newsletter, footer; plus product and cart dialogs |
| `css/styles.css` | Design tokens in `:root`; all styling and breakpoints (900px, 600px) |
| `js/data.js` | **All content and product data. Edit this, not the layout.** |
| `js/app.js` | Rendering, cart, dialogs, scent tabs, newsletter, nav |
| `assets/*.jpg` | Front panel of each box, cropped from the PDF at 120 dpi |

## Customise
- **Brand name / strings / currency / cart limit:** `BRAND` in `js/data.js`. Header and footer wordmark text is in `index.html` (`MUNUM` / `FRAGRANCES`).
- **Colours:** `--ink`, `--ivory`, `--gold` (on dark), `--gold-deep` (on light) in `:root` of `styles.css`. Keep gold-on-light text at 4.5:1 or better.
- **Products:** `PRODUCTS` in `data.js`. Each entry: `id`, `name`, `audience`, `type`, `sizes` (a list: `ml`, `label`, `price`, `priceIsPlaceholder`, `available`; `sizes: SIZES()` gives every product 50 ml and a 100 ml "Soon" slot), `image` (box), `bottle` (bottle photo), `theme.motif` (`blossom`, `fruit`, `citrus`, `waves` or `smoke`), `palette.colors` (three-stop card gradient), `family`, `families` (keys from `FAMILIES`), `mood`, `scentProfile`, `notes.{top,heart,base}`, `occasions`, `tagline`, `ingredients`. Add a product by adding an object; the grid, dialog, discovery block and cart pick it up.
- **Real prices:** set each size's `price` and `priceIsPlaceholder: false` (edit `SIZES()` for all products, or give a product its own `sizes` array). A size with `price: null` or `available: false` shows "Soon" and cannot be ordered. Add a size (30 ml, 100 ml...) by adding a row. Cart lines are keyed `id@ml`. The "Placeholder price" labels and footnotes disappear automatically.
- **Images:** replace `assets/<id>.jpg` (562x832 portrait works best).

## Source vs placeholder content
- **From the PDF:** product names, audience, "EXTRAIT DE PARFUM", scent profiles, notes, occasions, taglines, ingredients, caution text, "Crafted by Munum Fragrances · Made in Pakistan", 30% Extrait and 70% vol. alcohol figures.
- **Editorial (ours):** scent `family`/`families`/`mood`, the `FAMILIES` block, hero headline and tagline.
- **Placeholder (replace):** all prices (PKR 9,500 each), `PLACEHOLDER_CONTENT` (story copy, reviews, shipping line), footer links, social URLs (`href="#"`).

### PDF corrections made
- The PDF's text layer has clipped first letters: "EART NOTES" is shown as **Heart**, "lcohol Denat." as **Alcohol Denat.**
- Size labels read `50 ML / 1.7 FL. OZ.` (the PDF renders the separator as a glyph that extracts as "E", probably the estimated-quantity sign ℮). Change `label` in `SIZES()` if you want that symbol.
- Axion and So What copy is transcribed from photos of the real box back panels. Extrait strength is 30% range-wide (decided; Axion's box back panel prints 25%, so the box art will need reprinting or confirming). The third-party fragrance name was removed from Axion's copy. The So What and Axion box images are crops from sofa photos; swap in flat artwork when available.
- The "bottle" images are photos on a sofa shown in an arch frame. A true cut-out or multi-angle bottle (for a real 360° spin) needs new photos.

## Cart behaviour and error handling
- State in `localStorage` (`BRAND.storageKey`); corrupt or foreign data is discarded, unknown product ids are dropped, quantities clamped.
- Max `BRAND.maxQtyPerItem` per fragrance, with an inline alert and toast if exceeded.
- If storage is unavailable (private mode, quota), the cart still works for the session and the user is told it won't persist.
- Checkout is a WhatsApp order: "Order on WhatsApp" opens `wa.me` with the cart pre-filled. Set `BRAND.whatsappNumber` in `js/data.js` (digits with country code, e.g. `923001234567`). While it is empty the button shows a "not set up" message. No payment is taken on the site.

## Newsletter
Client-side validation (empty, malformed) with `aria-invalid`, inline messages, and failure handling. With `BRAND.newsletterEndpoint = ""` it runs a demo success path; set a URL to POST `{ "email": "..." }` as JSON (non-2xx or network error shows the retry message).

## Accessibility
Skip link, landmarks, native `<dialog>` (focus trap, Esc, focus return), ARIA tabs with arrow-key support in the discovery block, live regions for cart and form messages, visible focus rings, reduced-motion support. Text colour pairs are chosen for WCAG AA (ink/ivory about 16:1, gold-deep on ivory about 5.4:1, light-muted on ink about 9:1).

## Security note
`app.js` builds markup from `data.js` via template strings; every value is passed through `esc()`. Keep `data.js` as trusted, developer-edited content. If product data ever comes from an untrusted API, keep `esc()` on every interpolation.

## Safety caution (from the PDF)
Shown in each product dialog and in the footer: Flammable until dry. Keep away from flames and heat. Avoid spraying in eyes. For external use only. Edit once in `BRAND.caution`.

## Shop admin features (only when `orderApiUrl` is set)
With `content/settings.json` `orderApiUrl` pointing at the shop admin, `js/shop.js` adds menus, banners, redirects, the contact form and visit counts,
and `js/shop-extras.js` adds: reviews and "You may also like" in the product dialog, pre-order and digital-download notes, pickup or delivery,
discount / gift card / referral codes at checkout (no address asked for digital-only carts), a "Send payment proof" link in the footer,
and a journal (blog) section. Each is switched on or off in the admin under Settings, and everything fails quietly if the admin is unreachable.
The shop admin must list this site's address in its `STOREFRONT_ORIGINS`. Leave `orderApiUrl` empty to keep the WhatsApp-only site.
