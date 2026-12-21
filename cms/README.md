# vitalreit.com CMS (Strapi 5)

## Content model

Schemas live in code: `src/api/<type>/content-types/<type>/schema.json` and `src/components/<category>/<name>.json`. Change them through a pull request, not in the admin's Content-Type Builder (it is read-only on Strapi Cloud production). After a schema change, run `npx strapi ts:generate-types` (or `npm run develop`, which does it automatically) and commit `types/generated/`.

Every type has Draft & Publish and Internationalization (i18n) turned on. Text fields are translated per language; dropdowns, dates and most images are shared across languages.

| Type | Kind | Used for |
| --- | --- | --- |
| Page | Collection | Every fixed URL except `/` and `/contact`, found by its `path` (e.g. `/investors/governance`). Built from sections (see below). Its `template` says what data the page shows besides its sections: **Sections** (none), Leadership, Property search, News listing, Reports and filings, Glossary, Legal, Search results. `lastUpdated` is the "Current as of" date on legal pages; `intro` is the short summary used in search results. |
| Homepage | Single | `/`, built from sections |
| Contact | Single | `/contact`, built from sections (contact form, Investor Relations contact, map) |
| Global | Single | Site name; the main menu (items with sub-links open a dropdown and show a sub-menu bar on their pages), footer (legal) and external menus; tagline; social links; copyright line; the newsletter sign-up text; two shared blocks used by the "Site-wide block" section (Investor Relations contact, leasing and tenant support cards); the default "View latest supplemental schedule" link for property pages; default SEO |
| Key figures | Single | Headline stats (AUM, property count, gross leasable area), the two donut charts (segments must add up to 100%), the region cards and the "figures as at" note in the footer. Update once a quarter; every page showing them updates together. |
| Person | Collection | `/about/leadership-board/[slug]`; includes a LinkedIn URL |
| Leadership Group | Collection | Groups on the Leadership & Trustees page; members are shown in the order set in the group |
| Property | Collection | `/portfolio/[slug]`. Stage "Completed" lists it under Our Properties; any other stage under Developments. Slugs `our-properties` and `developments` are reserved. Details page: property type (used by the listing filter), address, gross leasable area in sq. ft. (a whole number; the site formats it), overview text (`description`) and image, the carousel (`images`), "Location & Connectivity" rows, and its own supplemental schedule link (falls back to the one in Global when empty). |
| News & Events | Collection | `/investors/news-events/[slug]`. Type (Press release or Company update, the listing filter), one or more topics, summary, hero image, and a body built from article parts: text, image or video with caption, quote, callout box. Related news shares at least one topic. |
| News Topic | Collection | Topics for news (Distributions, Financial Results…), shown above headlines. Staff add new topics here. |
| Investor Event | Collection | Results calls, conferences and investor events: title, start, optional end, description, webcast link. For a results call, the results year and quarter let "Latest results" find its webcast. Shown by the "Investor events" section; no page of its own. |
| Report / Filing | Collection | One document in the `/investors/reports-filings` table: title, document type (the row), year (the column), period (Q1–Q4 or Annual), release date, and an uploaded file (preferred: the site shows its type and size) or an external URL. Strapi refuses a period that doesn't suit the type and a second document for the same type, year and period; publishing needs a type. |
| Report Type | Collection | The rows of the Reports & Filings table (name, Quarterly or Annual, order). Staff can add or rename rows. |
| Glossary Term | Collection | `/glossary` |
| Healthcare Partner | Collection | Logos in logo walls (name, logo, website). Entered once, picked on any page. |

| Component | Used for |
| --- | --- |
| `shared.seo` | Meta title, description, share image, noindex |
| `shared.link` | One link (label, URL, open in new tab), in menus and sections |
| `shared.menu-item` | A main menu item: a link plus optional sub-links (`shared.link`) |

Slugs and page paths must be lowercase letters, numbers and hyphens. Strapi only enforces this when an entry is published, so drafts can be saved while they are being fixed.

### Page sections

Page, Homepage and Contact have a `sections` field: staff add sections from a menu, fill them in and drag them into order. Each section matches a block in the wireframes.

| Section | What it is | Wireframe examples |
| --- | --- | --- |
| Hero | Heading, intro, image, a link, optional quick-link cards | Top of most pages; homepage quick links |
| Card grid | Cards in one of three layouts: Cards, Columns beside heading, List | ESG "Applied across the portfolio", Investor resources, "Why invest" |
| List with image | A list of items beside one image | About "Our focus", Portfolio "Located where care connects" |
| Featured items | Image + title + text rows or a carousel; items can point at a property. Source "Properties in development" lists every property not yet Completed | Featured properties, Developments, Partnership in action |
| Latest news | The newest news items | Homepage, Investors |
| Downloads | An optional highlighted document plus titled groups of files or links | ESG reports and policies, Governance |
| FAQ | Questions and answers | About, Investors, Unit information |
| Call to action | Heading, text, button; Plain or Boxed | Careers banner, Legacy SEDAR filings |
| Logo wall | Chosen Healthcare Partners, in the order picked | Portfolio, Healthcare Partners |
| Rich text | Free text | Legal pages |
| Key figures | Stats and charts from the Key figures type; tick which to show | Homepage, About, Portfolio, Investors |
| Site-wide block | One shared block from Global: Investor Relations contact, or Leasing and tenant support | Investors pages, Contact, homepage |
| Contact form | "Get in touch" heading, intro, image beside the form, button text, thank-you message. The fields are fixed; where messages go is set on the website, not in Strapi | Contact |
| Map | A Google map marking one office: heading, address, phone, latitude/longitude (right-click the spot in Google Maps to copy them), zoom | Contact head office |
| Investor events | From the Investor Event type. **Calendar**: the next event (with add-to-calendar and webcast buttons) and past events. **Webcasts**: past events that have a webcast link. Count sets how many | Unit Information |
| Latest results | "Q3 2026 Results": rows that each pick a document type (or the webcast); the site fills them from the latest quarter with documents | Investors |
| Tables | Text, then label/value tables (the first shown, the rest folded under the "more" label) and an optional card beside them | Unit Information tax block |
| Analyst coverage | Firm, analyst, logo, optional link | Analyst Coverage |

Sections are built from small parts in `src/components/elements/` (card, feature item, download, download group, highlighted document, FAQ item, stat, chart, region figures, social link, newsletter, contact card, detail row, results row, table, analyst). News bodies use the parts in `src/components/article/` (text, image or video, quote, callout).

### Admin labels and layout

Friendly field labels, help text, list columns and entry headings for the Content Manager live in `src/admin-layout/layout.json` and are applied automatically every time Strapi starts (locally and on every Strapi Cloud deploy); nobody runs anything. Labels not listed there are made from the field name (`irContact` → "Investor Relations contact").

The rule is **fill, don't overwrite**: a setting is only changed if it is still Strapi's default or still what this step set last time. Anything a Super Admin changes by hand in **Configure the view** is kept, and the startup log lists it (`Admin layout: kept …`). To change a label for everyone, edit `layout.json` in a pull request. Rich-text fields can't be list columns.

The same step fills the Key figures **Admin heading** with "Key figures" if it is empty, so the entry never shows its internal ID.

### Save checks

`src/document-checks/` holds checks that run on every save and publish, from the admin, the REST API or the seed. `report-filing.ts` keeps each cell of the Reports & Filings table to one document (see Report / Filing above).

### Database migrations

`database/migrations/*.js` run once per database when Strapi starts (locally and on Strapi Cloud), before the schema is synced, and are recorded in the `strapi_migrations` table. Use one when a schema change would leave existing entries invalid, e.g. renamed dropdown values. `2026.12.07T00.00.00.page-templates-from-wireframes.js` moves pages from the sitemap templates to the ones above. `2026.12.08T00.00.00.wireframe-urls.js` moves `/careers` to `/about/careers` and `/capital-solutions` to `/healthcare-partners` (renamed Healthcare Partners), and updates every link pointing at the old URLs.

# 🚀 Getting started with Strapi

Strapi comes with a full featured [Command Line Interface](https://docs.strapi.io/dev-docs/cli) (CLI) which lets you scaffold and manage your project in seconds.

### `develop`

Start your Strapi application with autoReload enabled. [Learn more](https://docs.strapi.io/dev-docs/cli#strapi-develop)

```
npm run develop
# or
yarn develop
```

### `start`

Start your Strapi application with autoReload disabled. [Learn more](https://docs.strapi.io/dev-docs/cli#strapi-start)

```
npm run start
# or
yarn start
```

### `build`

Build your admin panel. [Learn more](https://docs.strapi.io/dev-docs/cli#strapi-build)

```
npm run build
# or
yarn build
```

## Publishing updates and previews

- **Publish → website:** a webhook (Settings → Webhooks) calls the website's `/api/revalidate` on Entry publish, unpublish and delete, with the header `x-revalidate-secret` set to the website's `REVALIDATE_SECRET`. The website then shows the change on the next visit. Without the webhook, changes still appear within a few minutes. While the Vercel site is behind Vercel Authentication, add a second header, `x-vercel-protection-bypass`, with the secret from Vercel's *Protection Bypass for Automation*.
- **Preview button:** set `CLIENT_URL` (the website's address) and `PREVIEW_SECRET` (the same value as the website's). `config/admin.ts` decides which page each content type opens: its own page (Page, Property, News & Events, Person), the listing that shows it (Report / Filing → Reports & Filings…), or the homepage (Global, Key figures). With either variable missing, Preview stays off.

## ⚙️ Deployment

Strapi gives you many possible deployment options for your project including [Strapi Cloud](https://cloud.strapi.io). Browse the [deployment section of the documentation](https://docs.strapi.io/dev-docs/deployment) to find the best solution for your use case.

```
yarn strapi deploy
```

## 📚 Learn more

- [Resource center](https://strapi.io/resource-center) - Strapi resource center.
- [Strapi documentation](https://docs.strapi.io) - Official Strapi documentation.
- [Strapi tutorials](https://strapi.io/tutorials) - List of tutorials made by the core team and the community.
- [Strapi blog](https://strapi.io/blog) - Official Strapi blog containing articles made by the Strapi team and the community.
- [Changelog](https://strapi.io/changelog) - Find out about the Strapi product updates, new features and general improvements.

Feel free to check out the [Strapi GitHub repository](https://github.com/strapi/strapi). Your feedback and contributions are welcome!

## ✨ Community

- [Discord](https://discord.strapi.io) - Come chat with the Strapi community including the core team.
- [Forum](https://forum.strapi.io/) - Place to discuss, ask questions and find answers, show your Strapi project and get feedback or just talk with other Community members.
- [Awesome Strapi](https://github.com/strapi/awesome-strapi) - A curated list of awesome things related to Strapi.

---

<sub>🤫 Psst! [Strapi is hiring](https://strapi.io/careers).</sub>
