# Brightness Mapule Masilela — Developer Portfolio

A handcrafted, editorial portfolio for **Brightness Mapule Masilela**, a Software Developer and Software Developer Intern, and a Computer Science student at Tshwane University of Technology. The site pairs warm editorial typography with a bespoke interactive Three.js sculpture, case-study project write-ups and a full credentials archive.

The delivered `index.html` is **completely self-contained**: styles, self-hosted fonts, JavaScript, Three.js, images, the CV and all certificate PDFs are embedded inside it. Open it directly from disk, preview it on its own, or upload that single file to any static host — it works.

---

## Highlights

- **Editorial visual identity** — warm off-white paper, charcoal ink and burnt terracotta, with Instrument Serif display type, Manrope body text and IBM Plex Mono for technical labels. Fonts are self-hosted.
- **Bespoke 3D hero sculpture** — *Interlock, 2026*, built from scratch in Three.js: three superellipse-section ribbons (bone, graphite and terracotta) swept along closed 3D curves, lit by a procedural studio environment. It responds gently to pointer movement and can be dragged to rotate with inertia.
- **Graceful degradation** — if WebGL or Three.js is unavailable, a custom SVG illustration takes its place. With `prefers-reduced-motion`, the sculpture renders as a still image and all motion is switched off.
- **Editorial About section** — real portrait, supplied biography, education details and experience summary, arranged in a split 12-column layout.
- **Experience & Education section** — the current Software Developer Intern role with its responsibilities, the Tshwane University of Technology / Computer Science education card, and a career-availability panel listing the roles Brightness is open to.
- **Skills as a design statement** — three staggered panels (Frontend Development, Backend and Data, Tools and Workflow) with pointer-reactive light and careful hover states. Backend and Data includes Java, Python, PHP, Node.js and MySQL.
- **Projects as case studies** — Ezasekasi Spaza Shop Management System, To-Do List Application and University Event Management System, each with features, stack, links and an authentic product visual.
- **Credentials archive** — all five real certificates with previews rendered from the original PDFs, plus working View and Download links.
- **Contact section** — strong editorial closing, direct contact links and a validated contact form.
- **Accessible & responsive** — semantic landmarks, skip link, visible focus styles, keyboard-trapped mobile menu with Escape support, labelled forms, reduced-motion support, and layouts tested from 360 px phones to 1920 px desktops.
- **Single-file build** — `index.html` also embeds the CV and certificate PDFs, so every View / Download button keeps working even when the file is opened alone with `file://`.

---

## Project structure

```text
.
├── index.html                        # GENERATED standalone build — upload / open this
├── src/
│   └── index.template.html           # Readable HTML source (edit this, not index.html)
├── tools/
│   └── build.py                      # Bundles the template + assets into index.html
├── css/
│   └── style.css                     # Complete design system and responsive rules
├── js/
│   ├── script.js                     # Navigation, reveals, mobile menu, form and embedded docs
│   └── sculpture.js                  # Three.js hero artwork (vanilla Three.js)
├── assets/
│   ├── Brightness-Masilela-CV.pdf    # Current CV (latest supplied resume)
│   ├── favicon.svg
│   ├── profile.jpg                   # Portrait copy (old placeholder replaced)
│   ├── img/
│   │   └── brightness-mapule-masilela.webp
│   ├── projects/
│   │   ├── ezasekasi.webp
│   │   ├── todo-list.webp
│   │   └── university-events.webp
│   ├── certificates/
│   │   ├── *.pdf                     # Original certificate PDFs (unchanged)
│   │   └── previews/                 # Upright WebP previews rendered from the PDFs
│   ├── fonts/                        # Self-hosted WOFF2 files + OFL licences
│   └── vendor/
│       ├── three.min.js              # Three.js r149 (MIT)
│       └── LICENSE-three.txt
├── profiepic.jpeg                    # Original portrait (kept)
└── README.md
```

The previous particle background script (`js/three-background.js`) was replaced by the sculpture script and removed.

---

## Viewing & running locally

**Easiest:** double-click the root `index.html`. Because everything is embedded, it opens with the intended fonts, images, 3D artwork and working PDF buttons even from `file://`. No server is required.

For a hosted-style preview or further development:

```bash
python -m http.server 8000
# then open http://localhost:8000
```

> The root `index.html` is the built, self-contained version. The files in `css/`, `js/` and `assets/` are the readable sources used by the build script.

---

## Editing the site

1. Edit the readable sources:
   - `src/index.template.html` — all text, links, sections and metadata
   - `css/style.css` — colours, fonts, spacing and responsive rules
   - `js/script.js` — navigation, reveals, mobile menu, contact form and document handling
   - `js/sculpture.js` — hero 3D artwork (curves, materials, lights, pointer motion)
   - `assets/` — images, fonts, PDFs and previews
2. Rebuild the standalone page:

   ```bash
   python tools/build.py
   ```

   The script needs only the Python standard library. It inlines the CSS, fonts, Three.js, site scripts, images, favicon, CV and certificate PDFs into `index.html`.

3. Refresh or re-upload `index.html`.

Do **not** edit the generated root `index.html` directly — the next build overwrites it.

### Design tokens

All colours, fonts and spacing tokens live at the top of `css/style.css` under `:root` and are embedded into the built page at build time.

### Editing guide

- **Text and links** — edit `src/index.template.html`; each section is clearly commented. Rebuild afterwards.
- **Hero 3D artwork** — edit `js/sculpture.js`. Curves are defined by `knotCurve`, `orbitCurve` and `clayCurve`; sizes, twist and taper are options passed to `ribbonGeometry`; materials and lights sit just above the sculpture.
- **Animations** — hero load classes use `hero-anim--1` … `hero-anim--9`; scroll reveals use `.reveal` plus `IntersectionObserver` in `js/script.js`.
- **Adding a project** — copy an `<article class="case">` block in `src/index.template.html`, add a compressed WebP under `assets/projects/`, rebuild.
- **Replacing the CV or a certificate PDF** — replace the file in `assets/` with the same filename (or update the `DOCS` map at the top of `tools/build.py`), then rebuild so the embedded copy is refreshed.

---

## Deploying

Upload the root `index.html` to any static host; nothing else is required for the site to function.

- **Netlify / Vercel / Cloudflare Pages** — drag-and-drop `index.html`, or connect the repository with no build command and publish directory `.`.
- **GitHub Pages** — push `index.html` to the branch/root you publish from.
- **cPanel / shared hosting** — upload `index.html` into `public_html` via File Manager or FTP.

You may upload the whole folder if you also want the readable sources and assets online; the extra files do not affect the page. All links inside the page are either embedded or absolute external URLs, so it works from the domain root or any subfolder.

### After deployment

- Update the `og:image` meta tag in `src/index.template.html` to an absolute URL (for example `https://your-domain.co.za/assets/img/brightness-mapule-masilela.webp`), then rebuild. Social crawlers need an absolute image URL; attach `assets/img/brightness-mapule-masilela.webp` when sharing if you upload only `index.html`.
- Add your custom domain to the JSON-LD `Person` block if desired.

---

## Contact form

The form is intentionally honest: it never claims a message was sent unless it actually was.

### Default mode — opens the visitor's email app

With no configuration, `data-endpoint` is empty. On submit, the page validates the fields and opens a pre-filled email to `brightnessmapule996@gmail.com` in the visitor's default mail app. The UI says this clearly, and the status message offers the direct email address if no mail app opens.

No messages are stored or transmitted by the website itself in this mode.

### Direct sending mode — connect a form endpoint

To send messages directly from the page, connect a form backend such as [Formspree](https://formspree.io/) (free tier available) or any service that accepts a JSON `POST`:

1. Create a form at the provider and copy its endpoint URL, e.g. `https://formspree.io/f/your-id`.
2. In `src/index.template.html`, find the `#contact-form` element and set `data-endpoint` (and optionally `action` as a no-JS fallback):

   ```html
   <form
     class="contact__form reveal"
     id="contact-form"
     action="https://formspree.io/f/your-id"
     method="POST"
     novalidate
     data-endpoint="https://formspree.io/f/your-id">
   ```

3. Optional: update the `.form__hint` sentence below the button so visitors know the message is sent directly.
4. Run `python tools/build.py` to rebuild `index.html`.
5. Test one submission from the deployed site and confirm it arrives in the Formspree dashboard / your inbox.

The script sends JSON with `name`, `email`, `message`, `_subject` (`Portfolio enquiry from <name>`) and `_gotcha` (honeypot). It handles loading, success and error states and resets the form only after a successful response.

---

## Content & asset notes

Every piece of personal, experience and education information comes from the supplied portfolio, CV and the updates provided for this revision. Nothing was invented; only wording flow and layout were refined.

| Item | Source |
| --- | --- |
| Hero & intro | Supplied copy: Software Developer \| Software Developer Intern |
| About text | Supplied copy (three paragraphs), split across the editorial layout |
| Experience | Software Developer Intern, August 2026 — Present, with the six supplied responsibilities |
| Education | Tshwane University of Technology · Computer Science · Currently studying |
| Career availability | Open to employment opportunities as a Junior Software Developer, Software Developer or Web Developer (supplied copy) |
| Location | Johannesburg, Gauteng (from the supplied CV) |
| Projects & links | Supplied projects, GitHub and live URLs |
| Certificates | Supplied PDFs; issuing organisations checked against the certificates themselves |
| CV | `assets/Brightness-Masilela-CV.pdf` (latest supplied resume, `Brightness_Mapule_Masilela_Resume.pdf` — replace it when an updated CV is available) |

### Project visuals

- **Ezasekasi** — screenshot of the live dashboard at `ezasekasisystem.onrender.com`, captured using the demo staff account published in the project's README.
- **To-Do List** — screenshot of the live app at `mapulebuilds.github.io/To-do-list/`, populated with sample tasks in the browser's local storage so the grouped task view is visible.
- **University Event Management System** — the project's Java Swing source was compiled and run locally with the repository's sample `events.txt`; the captured window was then cropped inside a custom desktop frame.

All three are real product visuals, not fabricated mockups. File sizes were optimised to WebP.

### Certificate previews

The original PDFs are preserved byte-for-byte with their original filenames. Some were supplied sideways or scanned on a full page; the preview images in `assets/certificates/previews/` were rendered upright and, for the Top Senior certificate, cropped to the certificate sheet for readability. Clicking **View** always opens the untouched original PDF; **Download** saves it under a clean filename.

| Certificate | Original file |
| --- | --- |
| IBM Z Datathon 2025 Participation Certificate | `assets/certificates/IBM Z Datathon 2025 Participation Certificate_Mapule Brightness Masilela.pdf` |
| Data Science 101 | `assets/certificates/data science 101 certificate (1).pdf` |
| Data Science Tools | `assets/certificates/data science tools certificate (1).pdf` |
| Top Senior Certificate | `assets/certificates/top senior.pdf` |
| MAISH Certificate 2023 | `assets/certificates/maish2023.pdf` |

In the standalone build, these PDFs (and the CV) are embedded as base64 and exposed to the page as in-memory Blob URLs at load time, so the buttons work without any sibling files. The readable fallback `href`s still point to the relative `assets/...` paths.

### Portrait

`profiepic.jpeg` is preserved, and a real copy now lives at `assets/profile.jpg` (the old 57-byte placeholder has been fixed). The optimised site image is `assets/img/brightness-mapule-masilela.webp`.

---

## Accessibility & performance details

- Skip-to-content link, semantic `header`, `nav`, `main`, `section`, `article`, `figure` and `footer` elements.
- Single `h1`; logical heading order; each section linked to its heading with `aria-labelledby`.
- Mobile menu: `aria-expanded`, `aria-controls`, `inert` when closed, Escape to close, focus returned to the toggle, and Tab/Shift+Tab trapped between the toggle and menu links.
- All meaningful images have descriptive `alt` text; decorative artwork is hidden from assistive technology.
- External links open in a new tab with `rel="noopener noreferrer"` and accessible labels that announce this.
- Form fields have persistent visible labels (not placeholder-only), inline errors linked with `aria-describedby`, `aria-invalid` states and a live status region.
- `prefers-reduced-motion` disables the 3D animation, auto-playing cues, parallax-like effects and smooth scrolling.
- Images use `decoding="async"`; below-the-fold images use `loading="lazy"` and are embedded as compact WebP data URIs.
- The 3D render loop pauses when the hero is off-screen or the tab is hidden, and caps device pixel ratio at 2.
- No third-party network requests at runtime — fonts, Three.js, images and documents are all inside `index.html`.

---

## Browser support

Tested in current Chromium (Chrome/Edge). Uses modern CSS (`clamp()`, `aspect-ratio`, `text-wrap`, `svh` units, `:focus-visible`) and JavaScript (`IntersectionObserver`, `ResizeObserver`, `fetch`, `inert`, Blob URLs) supported by current Firefox, Safari and Chrome. Older browsers receive a clean, readable fallback layout.

---

## Credits & licences

- **Instrument Serif** — © The Instrument Serif Project Authors, SIL Open Font License 1.1 (`assets/fonts/OFL-InstrumentSerif.txt`).
- **Manrope** — © The Manrope Project Authors, SIL Open Font License 1.1 (`assets/fonts/OFL-Manrope.txt`).
- **IBM Plex Mono** — © IBM Corp., SIL Open Font License 1.1 (`assets/fonts/OFL-IBMPlexMono.txt`).
- **Three.js r149** — MIT licence (`assets/vendor/LICENSE-three.txt`).
- Design, layout, custom 3D sculpture and front-end code created for this portfolio.

---

## Quick QA checklist

- [x] `html-validate` passes on the readable template with no errors.
- [x] No console errors or library warnings, from both `http://` and `file://`.
- [x] Single-file `index.html` tested alone in an empty folder: styling, fonts, images and 3D artwork all render.
- [x] CV and certificate View / Download buttons tested in single-file mode (Blob URLs).
- [x] All external links are the real supplied project/profile URLs.
- [x] Contact form validates, falls back to a pre-filled email, and supports a JSON endpoint.
- [x] 3D hero responds to pointer movement and drag; fallback SVG renders when WebGL/Three.js is blocked.
- [x] Responsive checks at 360, 390, 768, 1024, 1440 and 1920 px with no horizontal overflow.
