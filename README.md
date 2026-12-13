# Fornello — cinematic scroll site

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Jest + Testing Library

## Run

```bash
npm install
npm run dev        # http://localhost:3000 → redirects to /fa or /en by Accept-Language
npm test           # unit + component tests
npm run build && npm start
```

## What's inside

- **Cinematic scroll**: each section is a tall scroll area with a pinned stage. Scroll progress is written to a `--p` CSS variable (no React re-renders) and `src/app/globals.css` animates from it.
- **Bilingual**: `/fa` (RTL) and `/en` (LTR). Copy lives in `src/lib/dictionaries.ts`; a shared type and a test keep both languages in sync.
- **Dark / light**: header toggle, saved in localStorage, applied before first paint. Dark is the default.
- **Menu page**: `/fa/menu` and `/en/menu`, linked from every menu button, the header and the footer.
- **Accessibility**: visible focus styles; `prefers-reduced-motion` disables the pinned scroll effects.

## Menu page

All dishes are in one typed file, `src/lib/menu.ts`: four categories (pizzas, starters, desserts, drinks), each item with a stable `id`, a name and a description in Persian and English, a price in **Toman** and optional tags (`vegetarian`, `spicy`).

`formatPrice()` shows Persian digits for fa (`۸۹۰٬۰۰۰`) and Latin digits for en.

- To change the menu, edit that file only. Tests check that both languages exist (in the right script), ids are unique and prices are whole numbers in steps of 5,000.
- The page (`MenuPage`) lists every category as a labelled section under a sticky category bar, so the whole menu can be read, printed and indexed without JavaScript. Page copy is in the dictionary (`menu`).
- The current prices are estimates for a wood-fired Italian restaurant in Tehran in autumn 2026; replace them with the real ones.
- **Photos**: put `public/menu/<id>.<ext>` (avif, webp, jpg or png) next to the item's `id` and it is picked up automatically at build time (`getMenuImages`), no code change. A test checks that every file is named after a real id, is under 150 KB and that every dish has a photo. The photos are AI-generated (800x800 WebP); for a real restaurant replace them with photos of the real dishes. Square, 1:1, 800 to 1200 px.
- Pizza names are shared by `id` (`margherita`, `marinara`, `diavola`, `quattro-formaggi`, `capricciosa`, `fornello`), so other parts of the site can reuse them.

### Hover preview on the menu
On a device with a mouse or pen, hovering a dish makes the dish itself, cut out of its photo without any frame, float above the
pointer (`DishPreview`): it pops in and rides a gentle wave up and down over a soft shadow, while the other rows dim so the hovered one
stands out. The dishes photographed from above (the pizzas, bruschetta, arancini, caprese, garlic bread and the calzone) lie flat, tipped towards the
viewer, and spin on their own axis like a turntable (`Turntable`; stacked copies give them thickness, more for tall dishes:
`layerGap`). The three glasses, the tiramisu, the panna cotta and the espresso cup (`motionFor` in `src/lib/float.ts`) were photographed from
the side and only bob (`Float`): turning a side view would show the picture upside down. It goes below the pointer near the top of the window, also shows for
keyboard focus, is dismissed with Esc, drops the motion for reduced motion and does nothing on touch screens. Rows opt in with
`data-dish="<id>"` (`MenuEntry` sets it).

The cutouts are `public/menu/cutout/<id>.webp` (transparent WebP, at most 640 px, read at build time with their size by
`getMenuCutouts`). They are made from the dish photos with `python scripts/make-cutouts.py [ids]` (needs `pip install rembg onnxruntime
pillow numpy opencv-python-headless`; look at the results on a dark and a light background). Everything that turns is put on a square
canvas, centred, and stretched back vertically by a per-dish factor in the script, because the photos are taken at an angle (the pizzas
are straightened into circles instead); the dishes that only bob keep their own proportions (`UPRIGHT` in the script and in
`float.ts`). A dish turns best from a photo taken straight from above: replace a side-view photo with one from above, move the dish
out of `UPRIGHT` and it will spin. Run the script again whenever a photo is replaced.

## Cart and orders
Every menu row has an add control; the header bag opens the order panel (a native `<dialog>`: a side sheet on wide screens on the
reading-end side, so it mirrors in Persian, and a bottom sheet on phones). Both languages, dark and light, keyboard and screen reader
friendly (the focus stays on the "+" button, changes are announced, everything honours reduced motion).
- **State**: `src/lib/cart.ts` (pure reducer, tests). The cart stores only item ids and quantities (at most 20 per dish), so names and
  prices always come from `lib/menu.ts`. It is saved in `localStorage` (`fornello-cart-v1`), cleaned when read and shared between tabs.
- **Photos**: the panel and the add animation use `public/menu/<id>.<ext>` when it exists, otherwise a category icon.
- **Sending an order**: there is no backend and no online payment. The panel builds the order text in the page's language and lets
  people copy it, share it (where the browser supports it) or open WhatsApp or Telegram. Set the restaurant's number in
  `src/lib/site.ts` to get a "Call to order" button and a direct WhatsApp chat. A real checkout needs a backend and a payment gateway.

## Videos (scroll-scrubbed) and photos

All seven scenes (hero, signature, layers, oven, collection, craft, reserve) play a muted video **as you scroll**: scrolling forward plays the clip forward, scrolling back rewinds it. The video stays paused; the scroll position sets the frame.

Files are in `public/videos/` and configured in `src/lib/images.ts` (`sceneVideos`). Remove a slot there to fall back to the photo or built-in SVG artwork.

- `ox` / `oxMobile` set which part of the 16:9 frame stays visible on desktop / mobile (horizontal focus, 0–100%).
- In Persian (RTL), the footage is mirrored so the subject stays on the outer side, opposite the text. The collection clip is not mirrored because it contains printed text.
- The collection clip is a centred, full-width band (`layout="band"`) with pizza names printed inside the video in English only.
- The clip plays across the first 80% of the scene's scroll (`end` in `ScrubVideo`); the last frame holds while the text fades out.
- Reduced-motion users get a still frame instead of scrubbing.

### Preparing videos for smooth scrubbing

Encode new clips with frequent keyframes, no B-frames and no audio. Trim any leading frames that contain unwanted text.

```bash
ffmpeg -i in.mp4 -an -vf "select='gte(n,2)',setpts=N/(24*TB)" -c:v libx264 -preset slow -crf 24 -g 3 -bf 0 -pix_fmt yuv420p -movflags +faststart -r 24 out.mp4
```

The filter `gte(n,2)` drops the first two frames. If the clip starts with a text fade-out, determine when the text disappears and trim past it, for example by using `gte(n,5)`.

Save a poster image from the first frame:

```bash
ffmpeg -i out.mp4 -frames:v 1 poster.jpg
```

### Photo fallbacks

Photos in `public/images/` are the fallback for each scene when its video is removed. The hero photo (`hero-fire.jpg`) is the fallback when the hero video is removed, with animated flame, smoke and sparks.

- Photo scenes stay dark in both themes.
- Without a craft video, `craft` cross-fades from the `craft` photo to `craftEnd` as you scroll (dough ball → ingredients landing).
- Collection pizza names are real text over the image, translated through `dictionaries.ts`, rather than baked into the photo.

The current photos are low-resolution video screenshots, cleaned of baked-in labels and UI, for development only.

## Notes

Footer social links and the reserve CTA are placeholders; replace them with your real URLs.
