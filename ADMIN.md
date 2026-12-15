# Editing the site

The site's wording, scent notes, prices and availability are edited in the shop admin at
**https://admin.munumfragrances.com/admin** (Laravel). The old `/admin/` editor (Sveltia CMS) was retired; it is
in git history if ever needed.

## Where to change things
- **Website wording** (homepage, story, pages such as FAQ and shipping, footer links, buttons, store details, search text):
  Settings > **Website content**.
- **Scent notes, mood, colours, occasions, ingredients, size labels**: Settings > Website content > **Products**.
- **Name, tagline, description, pictures, prices, availability**: **Products** in the admin.
- Saving updates the website in about a minute: the admin commits the changed `content/*.json` file to this repo
  and GitHub Pages republishes. Price and availability changes publish by themselves a few seconds after saving.

## How it fits together
`content/settings.json`, `site.json`, `pages.json`, `families.json` and `products.json` are what `js/data.js` loads.
The admin keeps editable copies and writes them back with a GitHub token limited to this repo (Contents: read and write,
set as `GITHUB_CONTENT_TOKEN` on the admin server; it expires, so renew it when saves report "website was not updated").
The files can still be edited by hand in git, but then run `php artisan content:import --force` on the server so the
admin copy matches, or the next admin save will overwrite the hand edit.

## Not in the admin yet
- **Adding or removing a fragrance and uploading its pictures.** Add the product in the admin (Products), put the box,
  bottle, sheet and gallery images in `assets/` in this repo, and add its entry (with the three aspect numbers: box
  width/height, bottle width/height, bottle height / box height) to `content/products.json`, then re-import as above.
