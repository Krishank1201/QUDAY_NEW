# Phase 2 Performance Audit

## Scope and method

This is a read-only audit of the React 19/Vite SPA, its animation and rendering code, assets, and the routes exercised in the local development browser. No source files or dependencies were changed for this audit. `npm run build` and `npm run lint` passed; the build reports a main JavaScript chunk over Vite's 500 kB warning threshold.

The browser observations below are diagnostic samples, not a production profile. The test environment was an integrated browser on `http://127.0.0.1:3000/`; device, refresh rate, cache, external-network conditions, and CPU were not controlled. No Chrome DevTools trace, React Profiler capture, Lighthouse run, stable INP field data, or renderer/GPU memory measurement was available.

## Executive assessment

The strongest confirmed performance risk is the amount of work that remains active simultaneously: a global full-screen canvas, page-specific animation loops, an always-mounted footer canvas, and the global DOM cursor. The dashboard adds several more visualizations before its boot overlay has finished. Local callback-interval samples were slow and uneven during both Home and dashboard boot. These observations support a frame-drop risk, but do not prove a tab crash or a memory leak.

### Findings ordered by likely user impact

#### P1 — Continuous animation loops remain active across routes and while off-screen

- The always-mounted [`components/QuantumBackground.tsx`](components/QuantumBackground.tsx#L158) redraws a full-screen canvas. It maintains 65 particles and examines up to 2,080 candidate pairs per frame at [`components/QuantumBackground.tsx`](components/QuantumBackground.tsx#L559), before distance checks, particle/ripple interactions, drawing, and gradients. Its hidden-tab branch schedules another animation frame instead of stopping the loop ([`components/QuantumBackground.tsx`](components/QuantumBackground.tsx#L173), [`components/QuantumBackground.tsx`](components/QuantumBackground.tsx#L628)).
- [`components/Footer.tsx`](components/Footer.tsx#L50) remains mounted from [`App.tsx`](App.tsx#L660) on every route. Its canvas continues to draw while the footer is below the viewport, including 32 particles and up to 496 pair comparisons per frame ([`components/Footer.tsx`](components/Footer.tsx#L91), [`components/Footer.tsx`](components/Footer.tsx#L192)). Its hidden-tab branch also reschedules frames ([`components/Footer.tsx`](components/Footer.tsx#L107)).
- Software and Consultancy each start another full-page particle loop (28 and 32 particles respectively), with pairwise distance work; Consultancy also checks visibility by scheduling another frame while hidden ([`components/SoftwarePage.tsx`](components/SoftwarePage.tsx#L24), [`components/ConsultancyPage.tsx`](components/ConsultancyPage.tsx#L27), [`components/ConsultancyPage.tsx`](components/ConsultancyPage.tsx#L51)). Pulse runs a full-width channel animation ([`components/PulsePage.tsx`](components/PulsePage.tsx#L94)).
- The global cursor engine in [`index.html`](index.html#L237) schedules an endless animation frame and writes cursor/trail `left` and `top` positions each frame. It is not tied to route visibility or `prefers-reduced-motion`.
- **Measured signal:** in 90 consecutive `requestAnimationFrame` intervals, Home averaged 23.12 ms (median 16.7 ms, p95 49.9 ms; 26/90 intervals exceeded 20 ms, 2/90 exceeded 50 ms). During the QKD boot overlay, the mean was 28.30 ms (median 33.2 ms, p95 49.9 ms; 52/90 exceeded 20 ms, 1/90 exceeded 50 ms). This is callback scheduling, not a measured FPS or a rendered-frame trace.
- **Why it matters:** the work multiplies across loops, including when a page's visual region is not visible. The canvas pair counts are not independently proof of a bottleneck, but the measured callback gaps and repeated full-screen work make the combined animation workload a high-priority optimization target.
- **Minimal direction:** keep the visual feature but stop scheduling frames when the document is hidden or the relevant page/region is inactive; resume only one loop. Render a static background on the dashboard and under reduced motion. Reduce candidate links using squared-distance checks and a per-particle connection cap or spatial buckets. Pause the footer and page canvases while off-screen.

#### P1 — Dashboard visualizations mount and animate underneath a simulated boot overlay

- [`components/QKDDashboard.tsx`](components/QKDDashboard.tsx#L234) drives boot progress every 150 ms and log state every 400 ms. The dashboard's main content is still mounted behind the boot UI, so its canvas/chart work begins before the overlay disappears. A separate data interval updates state every second ([`components/QKDDashboard.tsx`](components/QKDDashboard.tsx#L276)).
- In the browser sample, the boot overlay coincided with 433 DOM elements, 7 canvases, and 1 SVG. A rapid Dashboard-to-Pulse navigation briefly showed 8 canvases because the outgoing route remains present during the `AnimatePresence` transition ([`App.tsx`](App.tsx#L438)).
- The dashboard also mounts D3 and Recharts visualizations; only the selected dashboard tab is conditionally rendered, which limits the number of active chart modules, but the overview itself contains multiple animated visuals.
- **Why it matters:** the loading screen does not defer the expensive dashboard work; its repeated state updates add more renders during that period. Route exit overlap temporarily adds another page's content and animations.
- **Minimal direction:** delay mounting the expensive dashboard content until boot completes, or make boot a real loading/skeleton state. Keep route transition intent but avoid overlapping heavy canvases. Profile the dashboard after each change and preserve tab functionality.

#### P1 — Canvas drawing callbacks repeatedly resize backing stores and redo avoidable work

- Several visualizations assign `canvas.width`/`canvas.height` from `offsetWidth` inside their draw callbacks. For example, [`components/QuantumVisualizations.tsx`](components/QuantumVisualizations.tsx#L179) does this on every `QuantumWaveRibbon` draw, and the photon-density loop does the same at [`components/QuantumVisualizations.tsx`](components/QuantumVisualizations.tsx#L525). Assigning canvas dimensions resets its bitmap and rendering state; reading `offsetWidth` in a hot loop can also require layout information. Similar assignments appear in several [`components/SystemHUD.tsx`](components/SystemHUD.tsx#L209) draw loops.
- `QuantumWaveRibbon` computes `Math.min(...data)` and `Math.max(...data)` inside its per-point map ([`components/QuantumVisualizations.tsx`](components/QuantumVisualizations.tsx#L189)), repeating full-array scans for each point and frame.
- `PhotonDensityViz` filters and allocates a new particle array every frame, creates radial gradients for burst particles, and then clamps the pool at 600 ([`components/QuantumVisualizations.tsx`](components/QuantumVisualizations.tsx#L525), [`components/QuantumVisualizations.tsx`](components/QuantumVisualizations.tsx#L545), [`components/QuantumVisualizations.tsx`](components/QuantumVisualizations.tsx#L575)). The cap prevents unbounded growth, but does not prevent per-frame allocation and garbage-collection pressure.
- **Minimal direction:** size canvases only on resize/observer changes and cache dimensions; compute data ranges once per data change; update the existing bounded particle pool in place where appropriate. Preserve the existing visual output and validate with a frame trace.

#### P1 — Navigation mounts heavy page trees on the main thread; one Hardware action is deliberately delayed

- `App.tsx` statically imports the page components and changes the view by updating React state ([`App.tsx`](App.tsx#L1), [`App.tsx`](App.tsx#L394)). It uses `AnimatePresence mode="popLayout"` so the exiting route can overlap the next route for 200 ms ([`App.tsx`](App.tsx#L438)).
- The Home telemetry interval updates App state every 1.2 seconds ([`App.tsx`](App.tsx#L304)). On the dashboard, this overlaps with its own one-second state interval. The dashboard also passes newly created `nodes` arrays to `EntanglementNetwork` ([`components/QKDDashboard.tsx`](components/QKDDashboard.tsx#L569)), which can retrigger effects that depend on the array reference.
- `HardwarePage`'s `RippleButton` waits 150 ms before calling its action ([`components/HardwarePage.tsx`](components/HardwarePage.tsx#L27)). The delay is not needed to show the ripple and directly delays product selection or PDF generation.
- **Measured signal:** a small set of route clicks produced Event Timing durations between 192 and 1,072 ms, with click processing portions of 49–236 ms. The locator/navigation tests included automatic scrolling and transitions; these numbers are not a formal INP result and cannot be attributed to an individual React component.
- **Minimal direction:** invoke the Hardware action synchronously and keep the ripple decorative. Use code splitting for page-level modules, stabilize the dashboard's props, and isolate frequent telemetry updates from large page trees. Measure route changes with a controlled browser trace before deciding whether to alter the transition.

#### P2 — Paint-heavy effects, broad transitions, and persistent layer promotion

- Large surfaces use backdrop blur: `.glass-panel` applies 24 px blur and `.spotlight-card` 20 px in [`styles/index.css`](styles/index.css#L285); dashboard cards use `backdrop-blur-xl` in [`components/QKDDashboard.tsx`](components/QKDDashboard.tsx#L415).
- Repeated effects animate paint-sensitive properties: `chronoFlicker` changes `filter` and blur ([`styles/index.css`](styles/index.css#L555)); `entangle-glow` animates `box-shadow` ([`styles/index.css`](styles/index.css#L756)); and `.text-gradient-animate` animates background position ([`styles/index.css`](styles/index.css#L483)). `bootScan` in the earlier rules animates `top` ([`styles/index.css`](styles/index.css#L566)).
- `.quantum-btn` and `.interactive` use `transition: all` ([`styles/index.css`](styles/index.css#L510), [`styles/index.css`](styles/index.css#L590)). The cursor changes `width` and `height` on hover/press ([`styles/index.css`](styles/index.css#L125), [`styles/index.css`](styles/index.css#L139)).
- A blanket rule applies `will-change: transform, opacity` and `translateZ(0)` to spotlight cards, glass panels, journey cards, buttons, and cursor elements ([`styles/index.css`](styles/index.css#L772)). This can hold compositor layers for many idle elements and increase memory use.
- **Minimal direction:** use crisp semi-opaque fills for large cards, retain blur only on small controls where it is visually important, replace broad transitions with explicit properties, remove blanket layer promotion, and use transform-based cursor scale. Do not animate layout or paint properties continuously when a transform/opacity alternative preserves the effect.

#### P2 — Loading and asset delivery add avoidable startup cost

- The production build emitted a 1,984.02 kB minified main JavaScript chunk (583.32 kB gzip) and warned that it exceeded 500 kB. The app statically imports its major page modules; heavy modules such as GSAP, D3, Three.js, and PDF generation are therefore not deferred until their page is visited. This is a bundle-structure finding, not proof that every dependency is retained after tree-shaking.
- The built HTML still contains non-deferred external Iconify and Tailwind CDN scripts and requests four Google font families ([`index.html`](index.html#L14)). The Tailwind comment says “dev only,” but the script remains in the production HTML; the browser console warned about use of the CDN in production.
- The active logo component uses a 204,739-byte JPEG file named `logo-dark.png` and a 722,455-byte 1024×705 PNG ([`components/Qu-DayLogo.tsx`](components/Qu-DayLogo.tsx#L44)). The component is used in the navbar and footer. Product content also points to remote Unsplash images ([`constants.tsx`](constants.tsx#L156)); those requests depend on a third party and are not locally optimized or cached by this app.
- **Minimal direction:** build Tailwind CSS locally and remove the runtime CDN, defer route-only code, subset/preload only used fonts, and provide correctly named responsive/compressed logo and product images. Confirm the production network waterfall before prioritizing individual assets.

## Memory, cleanup, and crash-risk assessment

- **No tab crash or unbounded memory leak was reproduced.** The browser exposed JavaScript heap readings of about 50.5 MB on Home and 60.5 MB during dashboard boot. These are single snapshots in one local run, not a memory-growth test and not GPU or total renderer memory.
- Most component loops examined cancel their animation frame and remove their listeners on unmount. `WorkflowParticleTrails` is a positive example: it caps renderer pixel ratio with `Math.min(window.devicePixelRatio, 2)` and disposes its Three.js geometry, material, texture, renderer, observer, listeners, and RAF during cleanup ([`components/WorkflowParticleTrails.tsx`](components/WorkflowParticleTrails.tsx#L50)).
- `QuantumBackground` schedules a delayed secondary ripple without retaining/clearing the timeout ID ([`components/QuantumBackground.tsx`](components/QuantumBackground.tsx#L72)); ripples have no explicit active-count cap. This is bounded per click but can create unnecessary work during rapid input, and a pending callback can update the ref after unmount.
- The global click-burst engine creates nodes and staggered cleanup timers on each click ([`index.html`](index.html#L282)). Its effects are finite, but repeated clicks can temporarily stack DOM nodes and timers.
- The canvas components examined generally size their backing stores to CSS pixel dimensions; `QuantumBackground` does not apply device-pixel-ratio scaling. That avoids high-DPR memory multiplication but may reduce sharpness on high-DPI displays. It is not a high-DPR memory-exhaustion finding.
- CSS reduced-motion rules exist in [`styles/index.css`](styles/index.css#L637) and [`styles/3d-animations.css`](styles/3d-animations.css#L329), but they do not stop JavaScript-driven canvas/Three.js loops, the custom cursor RAF, or Hardware's motion/ripple behavior. A JS-level reduced-motion check is needed to make the policy comprehensive.

## Recommendation

Review the baseline and roadmap before implementation. First reduce and pause redundant animation work, then defer dashboard work until visible/ready, then optimize canvas loops, compositing, and startup assets. Keep the existing visual features unless measurements show they cannot meet the agreed performance target.
