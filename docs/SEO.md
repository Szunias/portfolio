# Search visibility

The site is `https://igorszuniewicz.com/`. Every public page has one canonical
address, a title, a description, a link picture and structured data that says
what Igor did there. All of it comes from `site.config.cjs`; do not keep a second
copy elsewhere. The person and the website are described in `scripts/build/seo.cjs`.

`npm run build` checks the rendered metadata, links, assets, robots directives
and sitemap. `npm test` checks identities, credits, distinct titles and
descriptions, and the redirects. Sitemap dates come from committed changes of
the content, not from the day of the deploy.

## Rules

- A description sums up what is on the page. No clients, availability, reply
  times or numbers that change, such as the count of tracks.
- No keyword lists, hidden paragraphs, invented reviews or speculative markup.
- `noindex` pages and the 404 page stay out of the sitemap. They are still public.
- Frankenstahl has a `schemaVideo`: keep film, poster, length and first
  publication date true to what the page plays.

## Old addresses

Links from older sites, CVs and search results must keep working.

`LEGACY_PATHS` in `site.config.cjs` maps each confirmed old address to a small
document in `src/static/redirects/`, published both as `.html` and as a folder:

| Old address | Leads to |
| --- | --- |
| `/projects/` | `/projects.html` |
| `/about/` | `/about.html` |
| `/projects/shadow_frames` | `/shadowframes.html` |
| `/projects/not_today_darling` | `/nottoday.html` |
| `/projects/transientica_audiolab` | `/transientica.html` |
| `/projects/audioq` | `/audioq.html` |
| `/projects/amorak` | `/amorak.html` |
| `/projects/sound-design` | `/sounddesign.html` |
| `/projects/ray_animation` | `/ray.html` |
| `/projects/middleware-optimization` | `/wwiseprojects.html` |
| `/projects/akantilado` | `/akantilado.html` |
| `/projects/richter` | `/richter.html` |
| `/projects/gradwork`, `/gradwork` | `/ai-audio-research.html` |
| `/projects/pause_and_deserve` | `/pausedeserve.html` |

`/projects.html` and `/about.html` are pages, so only their folder form redirects.
`/projects/wwise_unreal_fixer` and `/projects/unreal_engine_rebuilder` have no
successor and stay a real 404, as does every unknown address.

A redirect document has an instant meta refresh, a canonical and an ordinary
link. It must stay crawlable (no `noindex`, no robots rule, no script) and out of
the sitemap. GitHub Pages cannot send an HTTP 301; Google treats an instant
refresh as a [permanent redirect](https://developers.google.com/search/docs/crawling-indexing/301-redirects).
`curl -I` therefore shows 200.

The CV is also published at `/cv/Igor_Szuniewicz_CV.pdf` and
`/old/public/cv/Igor_Szuniewicz_CV.pdf`. New links use `/Igor_Szuniewicz_CV.pdf`.
The home page of the previous site had sections at `/#work`, `/#about` and
`/#contact`. Those links now open the top of the home page.

## Hosting

On 5 September 2026 all public addresses, `robots.txt`, `sitemap.xml` and the 404
answered as intended, and HTTP and the GitHub address led to the HTTPS domain.
`www.igorszuniewicz.com` had no valid certificate because its CNAME pointed at
the bare domain. It should point at `szunias.github.io`, with
`igorszuniewicz.com` kept as the custom domain in GitHub Pages
([instructions](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site#configuring-a-subdomain)).
This has not been checked again since.

## After a deploy, in Google Search Console

1. Check that the sitemap was read.
2. Inspect the home page, contact and the main projects: is the canonical Google
   chose the declared one? Do the same for one old address.
3. Request indexing for pages that changed a lot.
4. Look for public pages that are excluded. `noindex` pages are meant to be.
5. Compare like with like in Performance, and keep searches for the name apart
   from searches for the work.

Google decides what it indexes and how it ranks it. Clear pages and links from
collaborators help more than repeated keywords.
