# Phase 2 Performance Baseline

## Baseline status

The following is a diagnostic baseline collected during a local Vite development-browser session. It is not a production benchmark: browser/device/refresh rate, cache, external-network conditions, and CPU load were not controlled. No source changes were made during collection.

## Build and static checks

- `npm run build`: passed; Vite transformed 1,592 modules.
- `npm run lint`: passed. In this repository the script runs `tsc --noEmit`; it is a TypeScript check, not an ESLint rule run.
- Vite emitted a main JavaScript chunk of **1,984.02 kB minified / 583.32 kB gzip**, above its 500 kB warning threshold. Other emitted JavaScript chunks were reported at 202.38 kB, 159.60 kB, and 28.14 kB. The CSS bundle was 27.42 kB.
- The app's page imports are static in `App.tsx`; page-only visualization/export libraries are not deferred at route boundaries.

## Local-browser load and route observations

| Observation | Result | Interpretation / limitation |
|---|---:|---|
| Viewport | 1365 × 768 | Integrated browser session |
| Initial DOM elements | 451 | One snapshot after initial page render |
| Initial canvases | 4 | One route snapshot; canvas count changes by route |
| `DOMContentLoaded` | 2,043 ms | Local development run; cache/device uncontrolled |
| `load` event | 2,520 ms | Includes page resources available to that run |
| Dev-served JS/CSS transfer | 5,858,008 bytes | Development-server resource entries, not production payload |
| QKD boot overlay | 433 DOM elements, 7 canvases, 1 SVG | Underlying dashboard visualizations are already mounted |
| Rapid Dashboard → Pulse transition | Briefly 8 canvases | Outgoing content can overlap the incoming route |

Playwright locator/action-to-visible timings were Software 799 ms, Dashboard 1,114 ms, Pulse 704 ms, Consultancy 505 ms, and Home returns 490/868 ms. They include locator waits, route transitions, and in some cases automatic scrolling; they are not click-to-next-paint timings.

## RAF callback interval sample

Each route sample collected 90 consecutive `requestAnimationFrame` callback intervals. These intervals include browser scheduling and should not be read as FPS or rendered-frame cadence.

| Route/state | Mean | Median | p95 | Intervals >20 ms | Intervals >50 ms | JS heap snapshot |
|---|---:|---:|---:|---:|---:|---:|
| Home after route return | 23.12 ms | 16.7 ms | 49.9 ms | 26/90 | 2/90 | 50,543,116 bytes used; 105,841,224 bytes total |
| QKD Dashboard boot overlay | 28.30 ms | 33.2 ms | 49.9 ms | 52/90 | 1/90 | 60,507,245 bytes used; 106,228,373 bytes total |

The dashboard heap snapshot is about 10 MB higher than the Home snapshot in this run. This does **not** establish a leak: the snapshots were not controlled for garbage collection, browser activity, or identical app state, and they exclude GPU/renderer memory.

## Long tasks and Event Timing

PerformanceObserver was supported in the test browser. Counts are from limited route intervals and identify long tasks (>50 ms), not their source.

| Route/test interval | Long-task count | Maximum long task |
|---|---:|---:|
| Software | 5 | 219 ms |
| Dashboard launch | 3 | 276 ms |
| Pulse | 1 | 92 ms |
| Home returns | — | 176 ms and 143 ms observed |
| Consultancy | 2 | 125 ms |

A small set of recorded click interactions had Event Timing durations between **192 ms and 1,072 ms**, with click event processing portions between **49 ms and 236 ms**. The longest values occurred in navigation tests that included transitions/automatic scrolling. They are not a formal INP score, do not represent a statistically meaningful p75, and are not attributed to a specific handler.

## Network and asset observations

- The production main JavaScript chunk is the largest reported resource; the local development resource transfer included large Three.js, Recharts, React DOM, jsPDF, D3, Framer Motion, and GSAP modules.
- The built HTML retains external Google Fonts, Iconify, and Tailwind CDN scripts. The browser console warned against using the Tailwind CDN in production.
- `public/logo-dark.png` is JPEG-encoded content (204,739 bytes) despite the `.png` extension. `public/logo-light.png` is a 1024×705 PNG (722,455 bytes). The logo component is used in the navbar and footer.
- Product imagery includes remote Unsplash URLs. No controlled request timing or image decode timing was captured.

## What this baseline does not establish

- No Chrome DevTools Performance trace, React Profiler recording, Lighthouse run, real-user INP, device lab comparison, or production profile was collected.
- The RAF interval sample is not a substitute for FPS or presented-frame data.
- Heap snapshots do not measure total tab memory or GPU texture/canvas allocations and do not show whether memory grows over time.
- No browser tab crash was observed or reproduced.
- The local development timings include the integrated browser, Vite development output, external assets, and browser automation overhead. Use a production preview and controlled reference device for before/after decisions.
