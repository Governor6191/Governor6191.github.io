# Sylvester Arhin Mensah’s portfolio

## Edit and preview

The editable project runs with Node.js 20 or newer. The site uses native browser modules and local fonts. A regular build needs no package installation.

1. Edit the [profile and work data](src/content/site.json). Save as UTF-8. The `availability` field updates the headline status and footer across the site.
2. From this folder, run `npm run build` and `npm test`. The build rewrites the HTML, sitemap and old CV download. The tests check internal links, bookmarks, key data and basic privacy patterns.
3. Refresh [the local preview](http://127.0.0.1:4848/). If it is offline, run `npm start` here. Stop a foreground server with Ctrl+C. Use `node preview.mjs 4850` for an alternate port.

## Where to make changes

| Change                                                                                                               | Source                                                                        |
| -------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Bio, headline, education, experience, skills, availability, teaching, public contacts, work descriptions and metrics | [site.json](src/content/site.json)                                            |
| Homepage selection, page summaries, project filters, figures, traffic parameters, paper references                   | [pages.json](src/content/pages.json)                                          |
| Academic and professional CV copy                                                                                    | [cv.json](src/content/cv.json) and shared records in site.json                |
| Counts in the Math Hub example                                                                                       | [catalog.json](src/content/catalog.json)                                      |
| LWR paper guide                                                                                                      | [paper.json](src/content/paper.json)                                          |
| Comparison charts and radar scenes                                                                                   | [results.js](src/explorer/results.js) and [scenes.js](src/explorer/scenes.js) |

To add a project, copy a record in `projects`, give it a unique lowercase ID with hyphens and update its fields. Keep existing IDs so saved URLs still work. Add the ID to the relevant filters in `pages.json`. To feature a project, put its ID in `featured`. Use `featuredResearch` for the research gallery. Keep these lists separate to avoid duplicate bookmarks. The generator creates the detail route automatically. Shared layout is in `src/layout.mjs` and page templates are in `build.mjs`. HTML edits are overwritten on rebuild.

## Appearance and interaction

- Choose the lead project in [pages.json](src/content/pages.json) by setting `spotlight` to an ID in `featured`. Put it first in that list and in the projects array in [site.json](src/content/site.json) to lead both galleries. The other featured projects remain beneath it.
- The [Treasury explorer](http://127.0.0.1:4848/projects/treasury-pca/) reads [treasury.json](src/content/treasury.json). To refresh the study, download `results/daily.csv` and `results/summary.json` from the same revision of the [source study](https://github.com/Governor6191/treasury-pca). Run `node src/treasury/prepare.mjs path/to/daily.csv path/to/summary.json COMMIT_SHA` with its full commit ID. The importer checks each series against the study, then writes the 2026 observations. Review the dates and figures in the project copy, captions and tests if the sample changes. Run `npm run build` and `npm test` to check the update. The cover uses the largest absolute error of the ordinary three-factor model. The daily data loads only on the case study page.

- The globe on the homepage and About page uses the two `education[].place` records in [site.json](src/content/site.json). Edit the city, latitude, longitude and short school label there, then run `node build.mjs`. Keep each `id` stable for existing education links. The plane illustrates the connection between the two schools. [globe.js](src/globe.js) handles rotation, city selection, keyboard controls and pause. [earth.js](src/earth.js) draws the sphere using a local sample of [Natural Earth land data](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/). The static illustration in [graphics.mjs](src/graphics.mjs) is used for print and browsers without JavaScript.
- To change a moving card, edit its SVG in [graphics.mjs](src/graphics.mjs) or [art.mjs](src/art.mjs), then rebuild. The `scenes` table in [illustrations.js](src/illustrations.js) sets the cycle length in seconds for each illustration. Drag horizontally to seek or focus the playback button and use the left and right arrows. Home resets the animation. A tap on the picture opens the study. Offscreen animations stop, and reduced motion starts each card paused. The illustrated routes, traffic and PCA points are schematic.
- The two-tone circle in the header lets visitors pin Deep blue or Pearl white. Auto follows each visitor’s device clock. A smooth curve brightens the page from deep blue at 5 AM to pearl white at noon, then dims it back to deep blue by 8 PM. The site samples the local clock every 30 seconds while visible and when a tab returns to view. It needs no location permission or external service. Manual selections persist until visitors choose Auto. Reduced motion follows the same curve, skips animated transitions and starts the visualizations paused.
- Set `dawn`, `peak` and `dusk` in [color.js](src/color.js) in ascending order using 24-hour local time. If the peak moves away from noon, update the theme menu note in `src/navigation.js` and rebuild. The `duration` setting controls manual fades, currently five seconds for the full range. The `inkDuration` setting controls the text transition in milliseconds, currently 2,200. Smaller text uses two contrasting colors with a moving boundary. Before changing `--mid-blue` or `--mid-glass`, check both black and white lettering against the rendered surfaces at the midpoint. Colors live at the top of [studio.css](src/studio.css). The wave and Lorenz controls are in [motion.js](src/motion.js). The Graph lab uses [surface.js](src/surface.js).
- The full studio photograph is `assets/images/sylvester-arhin-mensah.jpg`. To change it, use a public-safe image with the same proportions or change the dimensions in `src/layout.mjs`. Check the photograph for private metadata.
- Edit the gallery art in [art.mjs](src/art.mjs) and [graphics.mjs](src/graphics.mjs). The route drawings, sample network, principal axes and academic journey are illustrations. The academic and project text comes from `site.json`.
- [GitHub](https://icons.getbootstrap.com/icons/github/) and [LinkedIn](https://icons.getbootstrap.com/icons/linkedin/) logos are from Bootstrap Icons. The SVG files and [MIT license](src/identity/bootstrap-icons-license.txt) are stored locally.

## Replace a CV

Use only public information in both JSON files. To regenerate the PDFs, use Python 3.10 or newer with ReportLab, FontTools and Brotli.

```sh
python -m pip install reportlab fonttools brotli
python src/content/build_cv.py
npm run build
npm test
```

You can also replace `assets/cv/professional.pdf` and `assets/cv/academic.pdf` directly with reviewed public PDFs, then rebuild. Check visible text, embedded links, file metadata and attachments. The old `/cv/sylvester-arhin-mensah-cv.pdf` always serves the professional edition.

## Review and hosting

- Test [flood maps](http://127.0.0.1:4848/projects/flood-demo.html), [traffic](http://127.0.0.1:4848/research/lwr/#simulation) and [calibration](http://127.0.0.1:4848/projects/skin-lesion-uncertainty/#compare) with a phone and keyboard. Open Graph lab on the homepage. Inside it, arrow keys rotate, Enter inspects the markers, Escape clears and Home resets.
- The flood viewer uses saved project figures. The optional intensity tool reads GeoTIFFs in memory. It has no connection to a hosted model. The email form opens a draft in the visitor’s mail app.
- After review, the generated pages are compatible with GitHub Pages at the domain root. Keep the existing folder structure and the runtime JS, CSS, fonts, images and PDFs. No push or deployment is part of the build. The preview server binds only to the local computer.
- If changing the identity, recapture `/og/og-card.html` at 1200 × 630 with reduced motion for `og/og-image.png`. The mark and locally hosted OFL font licenses are in `src/identity/`.
