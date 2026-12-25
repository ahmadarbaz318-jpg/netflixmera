# CampusStream — Modern OTT Entertainment Hub & PWA

> A cinematic, installable Progressive Web App (PWA) OTT streaming hub built with **React 19**, **TypeScript**, **Vite**, and **Tailwind CSS v4** — engineered with Apple TV+ glassmorphism, Netflix-grade playback flows, and instant social sharing.

**Live Production App:** [https://netflixmera.vercel.app](https://netflixmera.vercel.app)

---

## Key Features

### Playback & Streaming Reliability
- **Unified Video & YouTube Player:** Seamless playback for direct HTML5 streams (`.mp4`), YouTube videos (`embed` with `enablejsapi`), and full YouTube playlists.
- **Smart Video Error Boundary & Broken-Link Fallback:** Automatically detects unavailable or embed-restricted YouTube videos and broken streams, presenting a dark frosted-glass fallback card with one-tap **Watch on YouTube** and **Play Next Recommended** actions.
- **Auto-Play Next Episode & Resume Watching:** Tracks per-video and per-episode timestamps in `localStorage`, restores playback progress, and shows a 5-second **Next Episode** countdown overlay when an episode finishes.
- **Theatre Mode, Ambient Glow & Floating Mini-Player:** Dynamic background color aura behind the player frame, draggable Picture-in-Picture mini-player, sleep timer, and full keyboard shortcuts (`Space`, `M`, `F`, `Esc`, `ArrowLeft`/`ArrowRight`).

### Social Sharing & Deep Linking
- **One-Tap Share to WhatsApp & Web Share API:** Share movies, series, playlists, **Campus Wrapped** cards, and exact playback timestamps directly to WhatsApp (`https://wa.me/?text=...`) or native mobile share sheets (`navigator.share`).
- **Deep-Link Auto-Open (`?watch=<id>&t=<seconds>`):** Opening shared links automatically launches the target movie or episode in the player and seeks straight to the shared timestamp.
- **Timestamp Moment Bookmarks:** Save custom notes at exact timestamps and share scene deep links directly to WhatsApp or clipboard.
- **Watch Party Rooms:** Real-time play/pause sync and floating emoji reactions across browser tabs/windows via `BroadcastChannel`.

### Personalization & Cinematic UI
- **Living Obsidian Aurora UI & Blurred Poster Morphing:** Animated dark mesh gradient with subtle CSS film-grain texture, frosted glassmorphism surfaces, and dynamic blurred backdrop cross-fades on card hover.
- **3D Tilt Parallax Cards & Performance Image Fallbacks:** Hardware-accelerated 3D cursor tilt on desktop with lazy-loaded thumbnails and automatic multi-step `onError` poster fallbacks.
- **"Who's Watching?" Multi-Profile Selector:** Switchable local profiles with custom avatars, optional 4-digit PIN locks, and per-profile Watchlists, Continue Watching, Upvotes, and Moment Bookmarks.
- **Mood Vibe Theme Switcher:** Instant CSS-variable themes (*Midnight Red*, *Cyberpunk Neon*, *Cinema Gold*, *Rainy Lo-Fi*).
- **Interactive Discovery:** **Surprise Me!** animated roulette wheel, **Mood Vibe Check**, **Voice Search** (Web Speech API), **Campus Wrapped** vertical story stats, and an in-app **+ Add Video** YouTube oEmbed importer (zero manual JSON editing).

### Offline-First PWA Architecture
- **Network-First Catalog Caching (`public/sw.js`):** Fetches fresh `/data/movies.json` updates immediately while caching static shell assets and posters for offline browsing with an **Offline Ready** status indicator.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8
- **Styling:** Tailwind CSS v4, custom CSS variables, glassmorphism & CSS keyframe animations
- **Icons:** Lucide React + custom vector icons
- **Browser APIs:** Service Worker API (PWA), `BroadcastChannel` API, Web Share API, Web Speech API (`SpeechRecognition`), Fullscreen API, `localStorage`
- **Deployment:** Vercel (static SPA + `public/data/movies.json` dynamic catalog)

---

## Local Setup & Development

1. **Clone the repository:**
   ```bash
   git clone <your-repo-url>
   cd campusstream
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start the development server:**
   ```bash
   npm run dev
   ```
   The app runs on `http://localhost:3000`.

4. **Type-check and build for production:**
   ```bash
   npm run lint
   npm run build
   ```

---

## Deploying to Vercel

1. Push your code to a GitHub repository.
2. Import the repository in [Vercel](https://vercel.com/new).
3. Keep the default **Vite** preset:
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Deploy — `vite.config.ts` uses `base: '/'` so PWA manifests, service workers (`/sw.js`), and `/data/movies.json` resolve cleanly from the root domain.

### Updating the Catalog
Edit `public/data/movies.json` and push to GitHub, or add videos instantly inside the live app using the **+ Add Video** button in the navbar.
