<div align="center">
  <a href="https://anandtian.top/" target="_blank">
    <img src="./public/logo.png" alt="Anton Website Logo" width="76" height="76" />
  </a>

  <h1>Anton Website · Frontend</h1>

  <p>
    <strong>A refined, living personal digital garden &amp; creative workspace</strong><br />
    Bringing together writing, projects, games &amp; anime shelves, an interactive travel map, online resume, a 13-game built-in arcade, and an RBAC CMS
  </p>

  <p>
    <a href="./README.md">简体中文</a> · <strong>English</strong> · <a href="https://anandtian.top/" target="_blank">Live Site · anandtian.top ↗</a>
  </p>

  <p>
    <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-19.3-149ECA?style=flat-square&logo=react&logoColor=white" alt="React 19" /></a>
    <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-6.0-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 6" /></a>
    <a href="https://vite.dev/"><img src="https://img.shields.io/badge/Vite-8.4-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite 8" /></a>
    <a href="https://tailwindcss.com/"><img src="https://img.shields.io/badge/Tailwind_CSS-4.3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4" /></a>
    <a href="https://mui.com/"><img src="https://img.shields.io/badge/MUI-9.6-007FFF?style=flat-square&logo=mui&logoColor=white" alt="MUI 9" /></a>
    <a href="https://tanstack.com/query"><img src="https://img.shields.io/badge/TanStack_Query-5-FF4154?style=flat-square&logo=reactquery&logoColor=white" alt="TanStack Query 5" /></a>
    <a href="https://zustand-demo.pmnd.rs/"><img src="https://img.shields.io/badge/Zustand-5-443E38?style=flat-square" alt="Zustand 5" /></a>
  </p>
</div>

---

## ✨ Highlights

### 🎨 Cohesive Design System & Micro-interactions
- **Unified Product-Grade UI**: Built around an editorial Bento layout, warm-paper Light & obsidian Dark themes, and a disciplined `4px` radius scale (`12px` cards, `8px` buttons, `16px` dialogs) shared across every public view, reading sheet, status page, and admin console panel.
- **Circular Ripple Theme Switch**: Powered by the native `View Transitions API` + `clip-path: circle()`, expanding smoothly from the exact click origin.
- **Fluid Navigation**: Scroll-morphing frosted glass navbar capsule, spring-sliding active indicator pill, top navigation progress bar, and tactile card hover spotlight.

### 🌌 Visitor Appearance Studio (Persisted Locally)
A built-in **Appearance Popover** in the top bar persists visitor preferences in `localStorage` with zero-flash pre-paint hydration:
- **6 Lazy-Loaded Dynamic Backgrounds**:
  - `Constellation` *(default)* — cursor-attracted particle network with dynamic neighbor links
  - `Live Sky` — real-time solar elevation, sunrise/sunset lighting, and live weather atmosphere (rain, snow, clouds, starfield)
  - `Dot Matrix` — interactive cursor ripple displacement grid
  - `Aurora` — soft drifting northern-lights color veil
  - `Fireflies` — calm floating ambient particles
  - `Clean` — distraction-free static surface
- **Fine-Grained Controls**: Auto sunrise/sunset day-night theme sync, optional background cursor glow, frosted glass cards toggle, and reduced-motion override (synced with system `prefers-reduced-motion`).

### 🖼️ Zero-Dependency FLIP Image Lightbox
- Custom-built **FLIP (First-Last-Invert-Play)** lightbox with seamless in-place zoom open and close transitions.
- Supports **cursor-anchored mouse-wheel zoom (`100%–500%`)**, drag panning, multi-image gallery switching, and keyboard shortcuts (`Esc` / `←` / `→`).

### 🌤️ Live Weather & 7-Day Temperature Trend
- Powered by [Open-Meteo](https://open-meteo.com/), displaying current conditions, sunrise/sunset times, and a smooth **dual-Bezier SVG 7-day high/low temperature chart**.
- **3-Tier Geolocation Strategy**: On-demand GPS precision button → zero-prompt IP geolocation fallback → default city fallback for seamless mobile & privacy-friendly browsing.

### 🗺️ Interactive Footprints Map (`/places`)
- Hand-written inertial pan & zoom tile map featuring adaptive dark-mode tile filtering, photo markers, smooth fly-to camera transitions, and place detail drawers.

### 🕹️ Built-in 13-Game Lazy-Loaded Arcade (`/arcade`)
Every game is code-split and loaded on demand, complete with **Web Audio API synthesized sound effects**, `canvas-confetti` celebrations, and local best score tracking:

<details>
<summary><strong>Expand full list of all 13 built-in games</strong></summary>

| Game | Genre | Technical Highlights |
| :--- | :--- | :--- |
| **Dawn Bay · Coastal Rush** | 3D Racing | WebGPU/WebGL + Rapier physics, 5 tracks / 8 modes / 12-stage campaign, KTX2 textures & decoupled static hosting |
| **2048** | Puzzle | Smooth tile merging, touch gestures & best-score persistence |
| **Neon Snake** | Classic Arcade | Glowing trail Canvas 2D rendering with progressive speed |
| **Minesweeper** | Logic | Multi-difficulty presets, safe first-click & flag counter |
| **Drop Merge** | Physics Casual | Rigid-body physics merge gameplay powered by `matter-js` |
| **Tetris** | Classic Block | Ghost drop preview, next-piece queue & level scaling |
| **Neon Breakout** | Action Brick | Particle shatter feedback & multi-tier brick layouts |
| **Memory Flip** | 3D Memory | CSS 3D perspective card flips & move-count tracking |
| **Reaction Test** | Speed Benchmark | 5-round millisecond sampling with average rating |
| **Gomoku AI** | Board Strategy | 3-tier AI opponent with heuristic offense/defense scoring |
| **Flappy Orb** | Endless Runner | Smooth gravity loop & rhythmic procedural pillars |
| **Sokoban** | Brain Teaser | 12 curated BFS-verified solvable stages + undo stack |
| **Space Invaders** | Retro Shooter | Formation waves, destructible shields & escalating rounds |

</details>

### 📚 Full Content Ecosystem & RBAC Admin Console
- **Complete Content Suite**: Home Bento dashboard, Posts (Tiptap 3 rich text + `lowlight` syntax highlighting), Projects, Games & Anime shelves, and Online Resume (RichText + `react-pdf` viewer & PDF download).
- **Bilingual Routing**: Full Chinese `/` and English `/en/...` localized routes with instant switching.
- **Permission-Gated CMS (`/manage`)**: Fine-grained RBAC management for profile, navigation menu tree, roles, posts, projects, shelves, places, skills, logo marquee, and resume, complete with interactive image cropping.

---

## 🧱 Tech Stack

| Category | Stack |
| :--- | :--- |
| **Core** | React 19.3 · TypeScript 6.0 · Vite 8.4 · React Router 8 |
| **UI & Styling** | MUI 9 (`@mui/material` / `@mui/x-tree-view`) · Tailwind CSS 4 · Emotion |
| **State & Data** | Zustand 5 · TanStack Query 5 · Axios |
| **Content & Docs** | Tiptap 3 · lowlight · marked · react-markdown · DOMPurify · react-pdf (`pdfjs-dist`) |
| **Motion & Interactive** | View Transitions API · Canvas 2D · `matter-js` · `canvas-confetti` · Swiper 14 · `react-easy-crop` |

---

## 🗂️ Project Structure

```text
src/
├── api/                 # Axios client, media URL helper & shared TypeScript types
├── components/
│   ├── arcade/          # Arcade stage shell & 12 lazy-loaded game implementations
│   ├── background/      # 6 dynamic background engines (Constellation / Live Sky / DotGrid / Aurora / Fireflies)
│   ├── manage/          # CMS shared primitives (RecordList / EntryList / MenuTree / ImageQueue / IconPicker)
│   └── *.tsx            # Public UI components (PageHeader / SearchField / ImageLightbox / WeatherNow / PlaceMap, etc.)
├── hooks/               # Permission hook (usePermission) & weather/geolocation hook (useWeather)
├── i18n/                # Bilingual zh/en dictionaries & localized path helpers
├── layouts/             # SiteShell (floating navbar, Appearance popover, theme ripple, global lightbox & footer)
├── pages/
│   ├── manage/          # /manage CMS panels & unified admin sign-in gate
│   └── *.tsx            # Public pages (Home / Posts / Projects / Shelf / Places / Arcade / Resume / 403 / 404)
├── router/              # Bilingual route tree & lazy chunk splitting
├── store/               # Persisted Zustand stores (appearance / arcade / auth / lightbox / notice)
├── styles/              # Global design tokens, font variables, View Transitions & spotlight rules
├── utils/               # Solar elevation math, geolocation, image cropping, Web Audio SFX, paging & formatters
└── providers.tsx        # MUI dual-theme setup, global component overrides & Query/Snackbar providers
```

---

## 🚀 Quick Start

### Prerequisites
- **Node.js** `>= 20` (**pnpm** recommended)
- Companion backend service [`anton-website-backend`](../anton-website-backend) (Express 5 + Prisma + MySQL, listening on `http://127.0.0.1:3000` by default)

### Install & Run

```bash
# 1. Install dependencies
pnpm install

# 2. Start the Vite dev server (port 5173, LAN accessible)
pnpm dev
```

Open `http://localhost:5173` in your browser.

### Development Proxy

[`vite.config.ts`](./vite.config.ts) proxies `/api` and `/uploads` to `http://127.0.0.1:3000` by default. To point to a custom or remote backend, create a local `.env.development` file (untracked by Git):

```env
API_PROXY_TARGET=http://127.0.0.1:3000
# Optional: local directory of the Dawn Bay static bundle (defaults to ../破晓海湾-部署包)
DAWN_BAY_DIR=D:/Study/FrontEndStudy/破晓海湾-部署包
```

| Route | Default Target | Purpose |
| :--- | :--- | :--- |
| `/api` | `http://127.0.0.1:3000` | Backend REST API endpoints |
| `/uploads` | `http://127.0.0.1:3000` | Uploaded images, covers & PDF assets |
| `/games/dawn-bay/` | `../破晓海湾-部署包` *(dev only)* | Zero-copy local mount for the 3D racing bundle (excluded from Git & `dist/`) |

### Scripts

| Command | Description |
| :--- | :--- |
| `pnpm dev` | Start Vite development server with HMR |
| `pnpm build` | Type-check (`tsc -b`) and build production bundle into `dist/` |
| `pnpm preview` | Preview the production build locally |
| `pnpm lint` | Run ESLint across the codebase |

---

## 📦 Build & Deployment

`pnpm build` outputs a static Single-Page Application under `dist/`. Serve `dist/` with **Nginx** and reverse-proxy `/api` and `/uploads` to the PM2-managed Node.js backend:

```nginx
server {
    listen 443 ssl http2;
    server_name anandtian.top;

    root /var/www/anton-website-frontend/dist;
    index index.html;

    location /api/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location /uploads/ {
        proxy_pass http://127.0.0.1:3000;
    }

    # Decoupled hosting for the 3D racing bundle (avoids re-uploading on every frontend deploy)
    location ^~ /games/dawn-bay/ {
        root /var/anton-website-frontend;
        index index.html;
        try_files $uri $uri/ =404;

        location ~* \.wasm$ { types { application/wasm wasm; } expires 30d; }
        location ~* \.ktx2$ { types { image/ktx2 ktx2; } expires 30d; }
        location ~* \.glb$  { types { model/gltf-binary glb; } expires 30d; }
        location ~* \.gltf$ { types { model/gltf+json gltf; } expires 30d; }
        location ~* \.(js|css|png|jpg|bin)$ { expires 7d; }
    }

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

---

<div align="center">
  <p>Crafted with care by <strong>Anton Huang</strong> · <a href="https://anandtian.top/" target="_blank">anandtian.top</a></p>
</div>
