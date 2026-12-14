# QU-DAY Phase 2 — Stage 1 Validation Report

## Test conditions

- Production preview: `http://127.0.0.1:4173/`
- Browser: Chromium 150 in VS Code/Electron 43.8.13 on Windows 10
- Viewport: 1024 × 768 CSS pixels; device-pixel ratio 1.25
- Reported device context: 8 logical processors and `navigator.deviceMemory` 16 GB
- CPU and network throttling: not applied
- RAF instrumentation: wrapped `requestAnimationFrame`/`cancelAnimationFrame` in-page after startup. Counts below include non-canvas callbacks (such as Framer Motion) and should be interpreted as proxies, not exact loop counts.

## Build and repository validation

| Command | Result |
|---|---|
| `npm run lint` | Passed (`tsc --noEmit`). |
| `npm run build` | Passed; Vite 6.4.3 transformed 1,593 modules. |
| Production bundle | Main JavaScript: 1,987.11 kB minified / 584.81 kB gzip. |

Vite continues to emit its existing warning for a chunk larger than 500 kB. No dependencies were added for Stage 1.

## Route smoke tests

Each route was checked in the production preview after allowing the transition to settle. Canvas counts are DOM canvas elements, including the global background; transitions can temporarily retain exiting content.

| View | Result | Settled canvas count observed |
|---|---|---:|
| Home | Passed | 4 |
| Software | Passed | 3 |
| Consultancy | Passed | 3 |
| Hardware | Passed | 3 |
| Pulse | Passed | 3 |
| QKD dashboard | Passed | 7 |

The dashboard route was opened through the QKD search shortcut and its charts/visualizations remained present. The Software launch action also opened the dashboard; the exiting Software view remained in the DOM briefly during its route transition and disappeared after settling. The Home system expansion displayed its existing telemetry visualizations.

## Scheduling checks

| Scenario | Observed result |
|---|---|
| Dashboard, normal motion | 7 canvases; 6 pending RAF callbacks after stabilization. The fixed global-background canvas checksum remained stable across repeated samples after the transition settled. |
| Simulated hidden document | Pending RAF proxy count fell from 6 to 0. |
| Simulated visibility restored | Pending RAF proxy count returned to 6. |
| Repeated visibility changes | Four hidden/visible cycles returned to 6 callbacks, matching the stabilized pre-cycle count; no accumulating callback growth was observed. |
| Reduced-motion preference | `matchMedia('(prefers-reduced-motion: reduce)')` matched; pending RAF proxy count was 0 on the dashboard. Restoring no-preference resumed normal scheduling. |
| Home scroll away/back | Pending RAF proxy changed 5 → 4 with the footer visible at the bottom, then returned to 5 at the top. This aggregate proxy cannot attribute the change to a specific canvas by itself. |
| Route switching | One Pulse→Home cycle with a 100 ms gap and two cycles with 350 ms gaps settled on Home. One four-cycle script with 100 ms gaps ended on Pulse; automated rapid-click outcomes were therefore not fully deterministic. |
| Hardware Details button | The product details panel opened from the Details action. Source inspection confirms the action is invoked directly in the click handler; the measured Playwright call duration includes locator/action waits and is not a valid click-latency measurement. |

Visibility changes were simulated by overriding the document visibility properties and dispatching `visibilitychange`; this is not a physical background-tab test. Reduced motion was emulated through the browser context. Scrolling was performed in-page.

## Baseline comparison and limitations

The Stage 0 baseline recorded canvas / pending-RAF-proxy snapshots of Home 4 / 6, Software 5 / 7, dashboard boot 8 / 10, Pulse 8 / 10, Consultancy 5 / 7, and Hardware 5 / 9. Settled Stage 1 snapshots showed fewer retained canvases on several routes, but baseline snapshots could include route-exit overlap and instrumentation conditions were not identical. These numbers do not establish an exact reduction in active canvas loops.

The dashboard RAF proxy settled at 6 versus 10 in the recorded dashboard-boot baseline. Under simulated hidden and reduced-motion conditions it reached zero and resumed after visibility was restored. Because the proxy includes framework/transition callbacks, and no controlled CPU/GPU/memory trace was available, no quantitative frame-time, memory, or INP improvement is claimed.

Visual behavior was checked through route content, visualization presence, scroll return, and stable dashboard-background sampling. A captured before/after screenshot comparison and physical device/browser matrix were not available.

Runtime/build notes:

- The browser reported the existing Tailwind CDN production warning.
- Hardware route rendering reported the existing `THREE.Clock` deprecation warning.
- No uncaught page exception was observed during the exercised routes.
- The large production JavaScript chunk warning remains.

No Stage 2, Stage 3, or Stage 4 work was performed.

## Final independent verification addendum

This addendum records the final source review and production-preview rerun after fixing lifecycle cleanup gaps. Where the final measurements differ from earlier rows, use this addendum as the latest observation; it does not turn the Stage 0 baseline into a controlled comparison.

### Final test conditions and repository checks

- Production preview: `http://127.0.0.1:4173/`
- Browser: Chromium 150.0.7871.250 in VS Code/Electron 43.8.13 on Windows 10
- Viewport: 1024 × 768 CSS pixels; `window.devicePixelRatio` reported 1.0 in the final run. The earlier Stage 1 run reported 1.25.
- `navigator.hardwareConcurrency`: 8; `navigator.deviceMemory`: 16 GB; no CPU/network throttling.
- RAF instrumentation was installed before reloading the production app. Counts still include cursor and framework callbacks and are proxies, not per-canvas loop counts.
- `npm run lint`: passed (`tsc --noEmit`).
- `npm run build`: passed; Vite 6.4.3 transformed 1,593 modules. Main JavaScript: 1,987.82 kB minified / 584.98 kB gzip. The existing >500 kB chunk warning remains.
- Both Stage 1 reports exist. No deleted files were found.
- Default `git diff --check` reports CRLF line endings on added `HardwarePage.tsx` lines. `git -c core.whitespace=cr-at-eol diff --check` passes; no actual trailing spaces remain.

### Final route and scheduling observations

| Route/state | Result | DOM canvases | Pending RAF proxy after settling |
|---|---|---:|---:|
| Home | Passed | 4 | 4 |
| Software | Passed | 3 | 3 |
| QKD dashboard | Passed; dashboard visualizations remained present | 7 | 6–7 |
| Pulse | Passed | 3 | 3 |
| Consultancy | Passed | 3 | 3 |
| Hardware | Passed; Details opened the product modal | 3 | 3–4 |

These are snapshots from the final production build, not a continuous profile. Hardware’s callback count includes non-canvas work. Route transitions can temporarily add callbacks; repeated rapid Software/Hardware/Consultancy navigation returned to Home with 4 canvases and 4 pending callbacks, matching the settled Home observation.

Additional behavior checks:

- The QKD background canvas checksum was unchanged across a 500 ms dashboard sample (`737733786` both times), while the Home background checksum changed (`4150578153` to `1693071131`). This confirms a static dashboard frame and resumed Home rendering in this run.
- Footer canvas checksum changed while the footer was visible (`3970437206` to `270233964`) and remained unchanged across two off-screen samples (`1563005661` both times). Scrolling back to the top resumed the visible animation. Canvas readback was used only by the test and emitted a `getImageData` performance warning.
- Under emulated reduced motion, Home, Pulse, and the dashboard had zero pending RAF callbacks. Pulse navigation still worked, and the dashboard’s “Singles & Coincidences” control displayed its charts and visualization panels.
- Four simulated hidden/visible cycles began at 6 dashboard callbacks. Hidden samples were 0, 0, 1, and 0; visible samples were 7, 6, 6, and 7; the final settled count returned to 6. A separate 2.5-second hidden sample also showed isolated single callbacks intermittently, with a minified UI callback stack (`g`) that disappeared on the next sample. No sustained canvas loop was observed, but strict zero callbacks on every synthetic hidden sample is not established.
- Visibility was simulated by overriding `document.visibilityState`/`document.hidden` and dispatching `visibilitychange`. Opening a separate `about:blank` page did not make the app page report `hidden`; real background-tab or OS-level visibility testing was therefore not achieved.
- Hardware’s Details action opened its modal. Source inspection confirms `onClick()` is called synchronously after the decorative ripple is requested; Playwright action duration is not a valid click-to-paint measurement.
- Dashboard → Pulse, Home → Software → Dashboard, Home → Consultancy, and Home → Hardware all passed. A first set of locator attempts was blocked by the open details modal/dropdown or used a case-mismatched accessible name; the modal was closed and the tests were rerun with visible, exact selectors. One visibility-test helper also had a test-script `ReferenceError`; visibility was restored and the repeated test then completed.

### Measurements and comparison limits

- The PerformanceObserver was available. The final reload recorded 7 long tasks with a maximum of 234 ms; the isolated Software interval recorded 3 with a maximum of 232 ms; after resetting the buffer before dashboard launch, that interval recorded 1 with a maximum of 216 ms. These are short local automation intervals, not a representative trace.
- Event Timing entries were collected, but they included locator waits and route/animation work. No defensible click-to-next-paint, p75 INP, React Profiler, CPU/GPU trace, or frame-presentation measurement was obtained.
- `performance.memory` reported approximately 55.6 MB used on Home, 54.0 MB on Software, and 79.7 MB on the dashboard in the final run. These snapshots were not GC-controlled and exclude GPU/renderer allocations; they do not establish memory improvement or a leak.
- The saved Stage 0 run used the development server and a 1365 × 768 viewport; the final run used the production preview at 1024 × 768, and the DPR also differs from the earlier Stage 1 run. The baseline and final data are not comparable enough to claim measurable frame-time, interaction, heap, or canvas-loop improvement.
- The Stage 0 and Stage 1 canvas/RAF figures remain useful diagnostic snapshots only. No tab crash was reproduced. Existing Tailwind CDN and `THREE.Clock` warnings remain; no uncaught application exception was observed in the completed route checks.

### Final source review and changes

The final review found and fixed these lifecycle gaps:

- `D3PhotonVisualizer`: removes its D3 `mousemove` listener when the animation-gate effect cleans up.
- `HardwarePage`: disconnects the workflow observer and kills an active GSAP tween during cleanup.
- `SystemHUD`: cancels the delayed scroll timer on unmount and replaces it on repeated activation.
- `App.tsx`: tracks and cancels pending section-scroll RAFs and retry timers when navigation changes or the app unmounts.
- `QKDDashboard`: clears the boot-completion timeout along with its boot intervals on cleanup.

Git inventory at verification:

- Modified tracked files (15): `App.tsx`; `components/ConsultancyPage.tsx`; `components/D3PhotonVisualizer.tsx`; `components/Footer.tsx`; `components/HardwarePage.tsx`; `components/PulsePage.tsx`; `components/QKDDashboard.tsx`; `components/QuantumBackground.tsx`; `components/QuantumVisualizations.tsx`; `components/SoftwarePage.tsx`; `components/SystemHUD.tsx`; `components/WorkflowParticleTrails.tsx`; `index.html`; `package-lock.json`; `styles/index.css`.
- Untracked files (11): `PHASE_2_COMPONENT_INVENTORY.md`; `PHASE_2_FEATURE_OPTIMIZATION_MATRIX.md`; `PHASE_2_PERFORMANCE_AUDIT.md`; `PHASE_2_PERFORMANCE_BASELINE.md`; `PHASE_2_PERFORMANCE_ROADMAP.md`; `PHASE_2_STAGE_1_IMPLEMENTATION_REPORT.md`; `PHASE_2_STAGE_1_VALIDATION_REPORT.md`; `QU-DAY_PHASE_1_CLAIMS_INVENTORY.csv`; `QU-DAY_PHASE_1_METRICS_INVENTORY.csv`; `QU-DAY_PHASE_1_TECHNICAL_CREDIBILITY_AUDIT.md`; `hooks/useAnimationGate.ts`.
- Deleted files: none.
- Tracked diff summary before report updates: 15 files changed, 370 insertions, 187 deletions. Untracked files are not included in `git diff --stat`.

### Recommendation

Stage 1’s route behavior, reduced-motion behavior, static dashboard background, off-screen footer pause, and cleanup paths passed the available checks. Do not claim a quantitative performance improvement from these tests. Before Stage 2, collect comparable production traces on a controlled device and perform an actual background-tab visibility test; investigate the intermittent single bundled UI RAF callback if a strict zero-callback hidden-state guarantee is required.
