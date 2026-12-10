# Munum admin panel

Everything on the site is edited at **https://naeembilal.github.io/munum-fragrances/admin/**
(Sveltia CMS). Each save is a commit to this repo and the live site updates in about a minute.

## What you can edit
- **Fragrances**: names, prices, availability, pictures, gallery, notes, occasions, ingredients. Add, remove or reorder products.
- **Scent families**: the "Choose by mood" groups.
- **Page text**: hero, section headings, brand story, reviews, newsletter, footer links.
- **Shop settings**: WhatsApp number, newsletter address, shipping note, caution lines.

Text tips: `*word*` makes gold italic, a new line makes a line break.

## Logging in
Sign in at `/admin/` with the **username and password** an admin created for you
(Sveltia CMS Additions, a free Cloudflare Worker at `https://sveltia-cms-additions.naeem-billal.workers.dev`).
No GitHub account or token is needed. On first sign-in you choose your own password (12+ characters).

### Admin tasks (repo owner)
- First time only: open `/admin/`, choose **Use Admin Secret**, enter the `ADMIN_SECRET` set when the Worker was deployed,
  create the first admin account, then install the GitHub App on **only** `munum-fragrances`.
- Add an editor: sign in as admin, **Administration > Users > Add User**, role **Editor**, leave "GitHub username" empty,
  copy the temporary password and give it to them.
- Lost secret: set a new `ADMIN_SECRET` in the Cloudflare dashboard (Workers & Pages > sveltia-cms-additions > Settings), then use the wizard's **Start Over**.
- Consider a GitHub ruleset blocking force-push and deletion of `main` (the Administration page links to it).

## Where the data lives
`content/settings.json`, `content/site.json`, `content/products.json`, `content/families.json`.
They can also be edited by hand. `js/data.js` loads them; `admin/config.yml` describes the admin forms.
New pictures are uploaded to `assets/uploads/`.

## Adding a new fragrance
New fragrance form needs the box and bottle pictures plus three size numbers (box width/height,
bottle width/height, bottle height / box height) so the pair is drawn at true proportions.
