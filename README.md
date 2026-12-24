# Wrld City website

The landing page for [Wrld City](https://costowrld.github.io/wrld-city-play/), a driving game that runs in the browser.

Live at https://wrld-cityy.vercel.app

- `index.html` holds every word on the page
- `src/main.js` moves things with GSAP and ScrollTrigger
- `src/drive.js` is the small driving game, on a map of the real city
- `src/speak.js` reads each part out loud

The pictures are made from the game's own city and cars.

It is plain HTML, CSS and JavaScript, so there is nothing to build. GSAP is in `vendor`, the fonts (SIL Open Font Licence) are in `fonts`.

```
python -m http.server
```
