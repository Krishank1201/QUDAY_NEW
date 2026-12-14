# Phase 2 Performance Roadmap

This roadmap is a proposal for review, not authorization to change code. It sequences work to preserve the existing UX and establish measurable before/after evidence.

## Stage 0 — Establish a reproducible baseline

**Priority:** Required first  
**Effort:** Small  
**Dependencies:** None

1. Profile a production build via `npm run build` and `npm run preview`; do not use Vite development-server timings as the release baseline.
2. Record browser/version, viewport, operating system/device class, display refresh rate, cache state, CPU/network throttling, and whether remote assets loaded.
3. Use a fixed test path: cold Home load; wait for stable state; navigate Home → Software → Dashboard Overview → Singles → Pulse → Hardware; test back/forward and rapid route changes; repeat with normal motion and reduced motion.
4. Capture Chrome Performance traces, Event Timing/INP in a controlled test, React Profiler commits, resource waterfall, and heap snapshots after repeated route cycles. Record canvas count, active RAF loops, and DOM count per route.
5. Keep the current local-dev figures in `PHASE_2_PERFORMANCE_BASELINE.md` as diagnostic context; do not compare them directly with production results.

**Acceptance evidence:** a repeatable reference profile, p75 interaction data where available, route-level long-task attribution, and memory snapshots before/after at least ten route cycles. These are new measurements, not inferred from the current audit.

## Stage 1 — Stop redundant animation work

**Priority:** P1  
**Effort:** Medium  
**Dependencies:** Stage 0

- Add a single scheduling policy for canvas loops: stop scheduling while hidden; restart exactly one RAF when visible. Ensure cleanup cancels the last pending frame.
- Pause the global background while the dashboard is active; draw one static background frame instead. Preserve the background on other routes.
- Pause Footer, Software, Consultancy, Pulse, and dashboard canvases when off-screen or when their route exits.
- Reduce background and footer link work with a connection cap or spatial buckets; compare squared distances before computing square roots.
- Make JS motion honor `prefers-reduced-motion`, including the global cursor, canvas effects, Hardware ripples, and Three.js movement.
- Cap active click ripples, track delayed ripple IDs, and clear them on unmount/static-mode transition. Fire Hardware actions immediately; keep ripples decorative.

**Acceptance evidence:** traces show no RAF activity for hidden/off-screen canvases, one loop resumes after visibility changes, dashboard has a static background, reduced-motion produces no continuous decorative JS animation, and route clicks do not wait for ripple timers. Repeat visibility toggles to check that loop count never increases.

## Stage 2 — Reduce dashboard and canvas update cost

**Priority:** P1  
**Effort:** Medium to large  
**Dependencies:** Stage 0; preferably Stage 1

- Defer mounting the heavy dashboard subtree until boot completion; keep the boot UI lightweight.
- Stabilize `EntanglementNetwork` inputs and callbacks, and isolate App telemetry from page trees that do not need it.
- Keep the dashboard's active-tab conditional rendering; avoid rebuilding D3/SVG content when its data has not changed.
- Move canvas dimension reads/writes into resize handlers or `ResizeObserver` callbacks. Do not assign intrinsic canvas dimensions from every draw callback.
- Cache waveform min/max per data change rather than recomputing them inside each point's frame calculation.
- Retain bounded particle pools, but avoid per-frame array copies/allocations where profiling confirms GC pressure.

**Acceptance evidence:** React Profiler shows reduced dashboard commits during boot and telemetry ticks; traces show no canvas backing-store reset per frame; heap snapshots stabilize across repeated route cycles; chart values and interactions remain correct.

## Stage 3 — Tune compositing and motion styling

**Priority:** P2  
**Effort:** Small to medium  
**Dependencies:** Stage 0; best after Stage 1

- Replace large-area dashboard blur with semi-opaque fills; retain blur only on small isolated controls where visual value justifies it.
- Replace `transition: all` with explicit properties and remove blanket `will-change`/permanent `translateZ(0)` from idle cards/buttons.
- Animate cursor size with transform scale rather than width/height; use transform-based positioning where possible.
- Review paint-heavy effects (`filter`, `box-shadow`, background-position, top/left) and keep only those that remain inexpensive in a trace.
- Preserve existing CSS reduced-motion behavior and make sure newly simplified effects remain accessible.

**Acceptance evidence:** paint flashing/layer view shows fewer large blurred repaint regions and no persistent layer for every idle card/button; no visual regressions in both themes and reduced-motion mode.

## Stage 4 — Reduce startup and route-only payload

**Priority:** P1 for startup, P2 for assets  
**Effort:** Medium  
**Dependencies:** Stage 0; coordinate with error handling/loading UI

- Replace eager page imports with route-level lazy imports. Prioritize Hardware (GSAP, Three.js, PDF generation), Dashboard (D3/Recharts), and Pulse if their modules are confirmed in the initial chunk.
- Remove the Tailwind CDN runtime after confirming local CSS output covers the production classes.
- Replace or defer the Iconify CDN script; audit Google font family/weight use and remove unneeded requests.
- Correct the logo file's extension/format and provide appropriately sized responsive assets. Consider local, responsive product images where licensing and content requirements allow.
- Remove service/UI dependencies only after a reachable-module and product-owner check.

**Acceptance evidence:** production network waterfall confirms page-only code is not fetched at initial Home load; no CDN Tailwind request; chunk sizes and first-load resources are compared against the Stage 0 baseline; fallback/loading behavior is keyboard and screen-reader usable.

## Stage 5 — Regression and release gate

**Priority:** Required before release  
**Effort:** Small to medium  
**Dependencies:** Stages 1–4

- Repeat the Stage 0 profile on a representative mid-range device and at least one lower-powered device.
- Re-test all routes, dashboard tabs, theme toggle, rapid clicks, hidden-tab/restore, reduced motion, resize, and unmount cleanup.
- Compare route-level long tasks, controlled interaction latency, frame intervals, heap after repeated navigation, bundle/request sizes, and screenshots.
- Keep the Three.js cleanup and DPR cap as required regression checks.

**Proposed targets (not current measurements):** aim for p75 INP at or below 200 ms on representative production field data; for a 60 Hz reference device, target animation-frame p95 at or below 16.7 ms for the animated routes. If the device refresh rate differs, use its frame budget. Treat these as proposed gates for review, not claims about the existing app.
