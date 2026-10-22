# Orthogonal North

Company website for **Orthogonal North LLC**: a single static page (`index.html`) with no build step and no dependencies beyond Google Fonts.

## What's on the page

- **Hero compass.** A compass rose drawn in SVG with a small 3D projection in JavaScript. It tips back while turning 45°, lines rise from N and S into a right triangle, a vector rises from the center to the apex, and the triangle fades. Click it to replay.
- **Split-flap tagline.** A departures-board row of tiles that flips between the "ON" taglines. The teal "ON" tiles step to their new position on each change. Edit the `lines` array in the split-flap `<script>` to change the messages.
- Sections for About, Who we build for, Projects (Whicked Smaht) and Contact.
- Light and dark themes follow the visitor's system setting. Animations respect `prefers-reduced-motion`.

## Preview locally

Open `index.html` in a browser, or run:

```sh
python3 -m http.server 8000
```

## Publish with GitHub Pages

Settings → Pages → Deploy from a branch → `main` / root. To use a custom domain, add a `CNAME` file containing the domain and point your DNS at GitHub Pages.

## Contact form

The form posts to a third-party form service, so your email address never appears in the page source. Until it's connected, the form runs in demo mode and only shows the success message.

1. Create a form at [Formspree](https://formspree.io) (free tier) and copy its endpoint, e.g. `https://formspree.io/f/abcdwxyz`.
2. In `index.html`, set `const FORM_ENDPOINT = 'https://formspree.io/f/abcdwxyz';`.
3. Submit a test message and confirm the email arrives.
