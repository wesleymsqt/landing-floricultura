# Flower Shop · Ouro Verde Floricultura

**[View live](https://wesleymsqt.github.io/landing-floricultura/)**

Landing page for **Ouro Verde Floricultura**, a flower shop in Sobral and Ibiapina (Ceará, Brazil). The hero is a hand-tied bouquet built in Three.js: red and white roses, baby's breath and solidago, wrapped in white paper with a gold-foil edge and a gold ribbon, with rose petals drifting across the screen. The bouquet turns toward the cursor (or finger) and spins as you scroll.

The site copy is in Brazilian Portuguese. Every call to action sends the visitor to WhatsApp with a pre-filled message, or to the shop's catalog.

| Desktop | Mobile |
| --- | --- |
| ![Hero on desktop](assets/preview-desktop.jpg) | ![Hero on mobile](assets/preview-mobile.jpg) |

## Sections

1. **Interactive 3D hero**: the shop's tagline, "Pedir pelo WhatsApp" and "Ver catálogo" buttons, and three highlights (delivery, hand-made, gift wrapping).
2. **Occasions**: birthday, love, proposals, mother, graduation and "just because". Each card opens WhatsApp with a message for that occasion.
3. **Bouquets**: the shop's signature styles, with "Sob consulta" (price on request) and a "Pedir este" button per bouquet.
4. **Add-ons**: card message, chocolates, plush toy or balloon.
5. **Delivery**: Sobral (Centro) and Ibiapina (Sítio Ouro).
6. **How to order**: 4 steps with a scroll-driven progress line.
7. **Clients and behind the scenes**: a gallery linking to Instagram, plus a hidden testimonials block for real reviews.
8. **FAQ** and an **order form** that writes the WhatsApp message for the customer (occasion, flowers, date, city, card text).

## Visual identity

- **Palette:** ivory `#fffaf4`, blush `#f8e9e4`, rose red `#a3102a`, deep green `#1f4a2c` / `#13321e`, gold foil `#c39343` → `#e3c174`.
- **Typography:** Playfair Display (headings) and Jost (body).
- **Logo:** the shop's logo redrawn as clean SVG (`assets/logo.svg`, `logo-horizontal.svg`, `logo-light.svg` for dark backgrounds, `favicon.svg`).
- **3D metaphor:** the shop's own product, a red and white rose bouquet in white and gold paper.

## Techniques

- Fully procedural scene (no GLB). Each rose is 23 curved petals laid out on a golden-angle spiral around a closed bud, merged into one geometry and drawn with `InstancedMesh` (one mesh for red roses, one for white).
- Petals are bent planes: a cup that follows the layer's radius, an outward roll at the tip and vertex colors that darken toward the base.
- Velvety petals with `MeshPhysicalMaterial` sheen (plain `MeshStandardMaterial` in lite mode).
- Baby's breath (up to 1,100 florets) and solidago plumes are instanced icosahedrons placed in seeded clusters, so the bouquet is identical on every load.
- The flowers sit inside the wrap: the head of the bouquet sinks into the mouth of a truncated paper cone, a dark green dome behind the roses fills the gaps like foliage, and a bundle of stems comes out below the gold ribbon.
- Wrapping paper: two layers of pointed cone panels generated from a grid, with a canvas texture whose gold band uses a `metalnessMap`, reflecting a `RoomEnvironment`.
- Falling petals: one `InstancedMesh` with per-instance colors.
- Transparent renderer over a CSS gradient, `NeutralToneMapping` to keep the reds true.
- Composition via `camera.setViewOffset`: the bouquet sits to the right of the text on desktop and below it on mobile.
- Lenis synced with ScrollTrigger and a single render loop on `gsap.ticker`.

## Performance and accessibility

- `pixelRatio` capped at 2 (1.5 on mobile or on CPUs with 4 cores or fewer); no antialiasing, fewer petal segments, fewer florets and fewer falling petals in lite mode; no shadow maps.
- Rendering pauses when the hero leaves the viewport or the tab is hidden.
- `prefers-reduced-motion`: no Lenis, no scroll animations, no falling petals, and the scene renders only when something changes.
- Illustrated SVG bouquet as a fallback when WebGL is unavailable.
- `dispose()` of geometries, materials, textures, instanced meshes and renderer, `ScrollTrigger.kill()` and `lenis.destroy()` on `pagehide`.
- All text is real HTML. The order form, the FAQ (`<details>`) and the flower picker work with the keyboard.

## Content to fill in

Everything the shop needs to edit is in [`main.js`](main.js) (`CONFIG`) and [`index.html`](index.html).

| What | Where | Status |
| --- | --- | --- |
| WhatsApp number | `CONFIG.whatsapp` | `5588992830488`, taken from the "Fale Conosco" link on bio.site. Confirm with the shop. |
| Catalog link | `CONFIG.catalogo` | Canva catalog linked on bio.site. |
| Instagram | `CONFIG.instagram`, `CONFIG.instagramIbiapina` | `@floriculturaouroverde_` and `@floriculturaouroverde_ibiapina`. |
| Prices | `index.html`, `.price` | "Sob consulta" on purpose. Add prices only if the shop wants them public. |
| Add-ons | `index.html`, "Adicionais" section | Placeholder (card, chocolates, plush/balloon). Confirm what the shop really offers. |
| Testimonials | `index.html`, `.quotes` block | Hidden. Only use real reviews, with the client's permission, then remove `hidden`. |
| Photos | `assets/fotos/` | See below. |

### Photos

The cards and the gallery show illustrated bouquets until real photos are added. Export the photos from the shop's Instagram (or ask the shop for the originals), save them in `assets/fotos/` with these names, then set `CONFIG.photos = true` in `main.js`:

| File | Used in | Suggested photo |
| --- | --- | --- |
| `buque-rosas-vermelhas.jpg` | Bouquets, "Rosas vermelhas com solidago" | red roses with solidago |
| `buque-vermelhas-e-brancas.jpg` | Bouquets, "Vermelhas e brancas" | red and white roses with baby's breath |
| `buque-rosas-brancas.jpg` | Bouquets, "Rosas brancas" | white roses with baby's breath |
| `rosa-individual.jpg` | Bouquets, "Rosa individual" | single wrapped red rose |
| `galeria-1.jpg` | Gallery, large tile | best bouquet shot (portrait) |
| `galeria-2.jpg` … `galeria-4.jpg` | Gallery, small tiles | deliveries, clients, behind the scenes (square) |

Use JPGs around 1200 px on the long side (portrait 4:5 for bouquets). A photo that is missing keeps the illustration.

## Running locally

There is no build step. Serve the repository folder with any static server:

```bash
npx serve .
# or
python3 -m http.server 8080
```

Open `http://localhost:8080/` (or the port `serve` prints). Libraries load from jsDelivr with pinned versions (three 0.170.0, gsap 3.12.5, lenis 1.1.13).

## Deploying to GitHub Pages

In **Settings → Pages**, choose *Deploy from a branch*, branch `main`, folder `/ (root)`. The site will be at `https://wesleymsqt.github.io/landing-floricultura/`.

## License

Code under the [MIT License](LICENSE). The Ouro Verde Floricultura name, logo and photos belong to the shop.
