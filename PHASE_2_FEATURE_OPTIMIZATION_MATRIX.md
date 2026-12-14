# Phase 2 Feature Optimization Matrix

This matrix classifies features by the least disruptive direction. “REMOVE” is reserved for redundant runtime machinery or unused delivery paths, not user-facing capabilities. No changes were made as part of this audit.

| Feature / area | Classification | Evidence and user value | Minimal direction | Priority |
|---|---|---|---|---|
| Global quantum background | **OPTIMIZE** | Full-screen canvas remains active on all routes; 65 particles and up to 2,080 pair candidates per frame. It is a central visual identity element. | Keep the canvas, cap links per particle, use squared distances/spatial buckets, pause while hidden, and render static on heavy dashboard/reduced-motion states. | P1 |
| Footer constellation and waveforms | **SIMPLIFY** | Footer is mounted across routes and continues drawing while off-screen. Its visual effect is decorative and not essential to footer content. | Keep a reduced/static constellation; start the loop only while visible and motion is allowed. | P1 |
| Software / Consultancy particle canvases | **OPTIMIZE** | Each route adds another pairwise particle loop. The page illustration supports the content but need not animate off-screen. | Pause off-screen and on hidden tabs; reduce link candidates and use an explicit connection cap. | P1 |
| Pulse channel visualization | **OPTIMIZE** | Full-width canvas loop has no route-independent value when its page is not active. | Keep animation while visible; suspend on hidden tab, route exit, and reduced motion. | P1 |
| QKD dashboard charts and network | **OPTIMIZE** | Real-time charts and network convey product value. Dashboard mounts under a simulated boot overlay and rerenders on overlapping intervals. | Preserve all tabs; defer costly charts until boot completes, stabilize node props, and update only the visible/data-changed chart. | P1 |
| Dashboard boot overlay | **SIMPLIFY** | Progress/log timers are simulated, while the actual dashboard content already mounts behind the overlay. | Keep the loading affordance but avoid animating hidden dashboard content. Prefer a lightweight skeleton or defer the chart subtree. | P1 |
| Canvas photon particle pool | **OPTIMIZE** | Pool is capped at 600, but filtering creates an array and the draw loop resizes the backing store every frame. | Retain the bounded pool; cache dimensions and reduce per-frame allocation. | P1 |
| SystemHUD metrics and canvases | **OPTIMIZE** | Useful telemetry, but App updates telemetry every 1.2 seconds and multiple canvases redraw continuously. | Keep the metrics; isolate telemetry state from unrelated page subtrees and pause hidden/off-screen drawings. | P1 |
| Hardware Three.js workflow trails | **KEEP** | Distinctive feature with bounded 120-particle scene, DPR cap, and correct disposal observed. | Keep; include it in production profiling and preserve the existing cleanup/DPR safeguards. | P2 |
| Hardware D3 photon visualizers | **OPTIMIZE** | Two visualizers animate in the Hardware route; hover changes can rebuild/restart the D3 effect. | Preserve both visuals; profile hover rebuilds and avoid restarting the simulation for cosmetic hover-only changes if confirmed costly. | P2 |
| Hardware button ripple | **SIMPLIFY** | Ripple is decorative; `setTimeout` delays the actual action by 150 ms. | Invoke the action synchronously. Keep a capped decorative ripple only when motion is allowed. | P1 |
| Quantum background click ripples | **SIMPLIFY** | Ripple list is uncapped and secondary waves use untracked timeouts; visual feedback is decorative. | Cap active ripples, clear pending timeouts on cleanup, and skip in static/reduced-motion mode. | P2 |
| Global custom cursor and click burst | **SIMPLIFY** | The cursor loop writes layout-affecting positions every frame; click bursts create DOM nodes and timers. | Use transform-based positioning/scaling, stop when pointer is idle or page is hidden, and bypass effects for reduced motion/touch. | P2 |
| Glass cards and large-area blur | **SIMPLIFY** | Large surfaces use 20–24 px backdrop blur; dashboard cards use `backdrop-blur-xl`. | Keep translucent card styling with opaque/semi-opaque fills; reserve blur for small, isolated controls. | P2 |
| CSS transitions and layer promotion | **OPTIMIZE** | `transition: all`, blanket `will-change`, and permanent `translateZ(0)` affect broad groups. | Use explicit properties; remove idle layer promotion; promote only during an active animation if profiling supports it. | P2 |
| Paint-heavy keyframes | **SIMPLIFY** | Flicker/filter, box-shadow glow, background-position, and `top` animation can trigger paint work. | Keep the effect's visual intent but prefer opacity/transform; reduce or disable nonessential flicker/glow on constrained devices and under reduced motion. | P2 |
| Route/page module loading | **REPLACE** | All major pages are statically imported; production entry chunk is large and includes page-only dependencies in the initial module graph. | Replace eager route imports with route-level lazy loading and an accessible lightweight loading state. | P1 |
| Tailwind CDN runtime | **REMOVE** | The production HTML still loads `cdn.tailwindcss.com`; the stylesheet is already built with Vite/Tailwind tooling. | Remove runtime CDN/config after verifying the production stylesheet contains all required utilities. | P1 |
| Iconify runtime CDN | **REPLACE** | External script is loaded in the document head and can delay parsing/network startup. | Replace with locally bundled icons or lazy-load only the icon implementation needed. | P2 |
| Google font families | **OPTIMIZE** | Four families are requested in the head; use in the UI was not audited to glyph-level completeness. | Confirm actual use, remove unused families/weights, and preload only the primary font if the waterfall supports it. | P2 |
| Logo/product image assets | **OPTIMIZE** | Active logo files are large; dark logo is JPEG content with a `.png` filename. Product imagery uses remote Unsplash URLs. | Correct file formats/names, provide responsive dimensions and modern encodings, and locally control caching where appropriate. | P2 |
| React Motion/page transitions | **KEEP** | Short route transition adds polish but can overlap expensive outgoing and incoming trees. | Keep animation; validate a non-overlapping transition strategy after the canvas workload is reduced. | P2 |
| Live telemetry updates | **KEEP** | Values and charts are core to the simulation experience. | Keep data behavior; batch/isolate updates and avoid rerendering static page sections. | P1 |
| Unused service/UI modules and dependencies | **REMOVE** (verify first) | Some service components (for example `QuantumAssistant`) appear unreferenced from active routes, but build reachability was not fully verified. | Confirm the module graph and product intent, then remove only truly unreachable code/dependencies. | P3 |

## Classification meanings

- **KEEP:** retain the current user-facing capability; preserve correct resource cleanup.
- **OPTIMIZE:** preserve the feature but reduce CPU, allocation, startup, or update overhead.
- **SIMPLIFY:** retain the core affordance while removing redundant motion or expensive detail.
- **REPLACE:** keep the capability but replace its delivery/implementation mechanism.
- **REMOVE:** remove only verified redundant runtime machinery or unreachable code, not an assumed-unused feature.
