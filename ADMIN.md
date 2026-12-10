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
1. The person editing needs a GitHub account with **write access** to `naeembilal/munum-fragrances`
   (repo owner: Settings > Collaborators > Add people).
2. Open `/admin/`, choose **Sign In Using Access Token**.
3. Create a fine-grained token at https://github.com/settings/personal-access-tokens/new:
   repository access = only `munum-fragrances`; permission **Contents: Read and write**.
4. Paste it. It is kept in that browser only. Revoke it on GitHub if a device is lost.

(For a client who should not handle tokens, set up the optional OAuth sign-in:
Sveltia CMS Authenticator on Cloudflare Workers, then add `base_url` under `backend:` in `admin/config.yml`.)

## Where the data lives
`content/settings.json`, `content/site.json`, `content/products.json`, `content/families.json`.
They can also be edited by hand. `js/data.js` loads them; `admin/config.yml` describes the admin forms.
New pictures are uploaded to `assets/uploads/`.

## Adding a new fragrance
New fragrance form needs the box and bottle pictures plus three size numbers (box width/height,
bottle width/height, bottle height / box height) so the pair is drawn at true proportions.
