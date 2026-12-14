# QU-DAY Phase 2 — Stage 1 Implementation Report

## Scope

Stage 0 production-baseline capture and Stage 1 animation-scheduling changes only. Stages 2–4 were not started. The existing `PHASE_2_PERFORMANCE_BASELINE.md` was preserved.

## Implementation

| File | Changes |
|---|---|
| `App.tsx` | Configures Framer Motion to honor the user reduced-motion setting and passes dashboard-active state to the global background. Cancels pending section-scroll RAFs and retries when navigation changes or the app unmounts. |
| `hooks/useAnimationGate.ts` | Adds a shared gate that combines document visibility, route presence, `IntersectionObserver`, and reduced-motion preference. It separates static rendering from recurring animation. |
| `components/QuantumBackground.tsx` | Keeps the background visible but renders a static frame on the QKD dashboard; stops recurring RAF work when hidden, off-screen, route-exiting, or reduced motion is enabled. Preserves ripple cap and timeout cleanup, and suppresses decorative ripples in static/reduced-motion states. |
| `components/Footer.tsx` | Gates the footer constellation loop by viewport visibility, document visibility, route presence, and reduced-motion preference. |
| `components/SoftwarePage.tsx` | Gates the existing particle canvas by route, viewport, document visibility, and reduced motion; retains a static frame where appropriate. |
| `components/ConsultancyPage.tsx` | Gates the existing particle canvas by route, viewport, document visibility, and reduced motion; retains a static frame where appropriate. |
| `components/PulsePage.tsx` | Gates the existing Pulse canvas by route, viewport, document visibility, and reduced motion; cleans up its resize listener and RAF. |
| `components/SystemHUD.tsx` | Applies the gate to all five SystemHUD canvas loops and their one-shot sizing RAFs. Cancels a pending delayed scroll on unmount or repeated button activation. |
| `components/QuantumVisualizations.tsx` | Applies the gate to all six recurring canvas visualizers. The Bloch sphere remains draggable without continuous motion; the lifecycle timer and transitions respect reduced motion. |
| `components/D3PhotonVisualizer.tsx` | Stops its SVG particle RAF when its route or region is inactive, the document is hidden, or reduced motion is enabled; removes its D3 mousemove listener when the effect is cleaned up. |
| `components/WorkflowParticleTrails.tsx` | Schedules Three.js rendering only while active and visible, renders one static frame when motion is reduced, and cancels pending RAF work. Existing observer/listener cleanup, Three.js resource disposal, and the `Math.min(window.devicePixelRatio, 2)` cap remain in place. |
| `components/HardwarePage.tsx` | Calls button actions immediately; keeps ripple decoration separate and suppresses it under reduced motion. Skips the GSAP entrance animation when reduced motion is requested, then disconnects its observer and kills an active tween during cleanup. |
| `components/QKDDashboard.tsx` | Clears the boot-completion timeout as well as both boot intervals if the dashboard unmounts before its loading transition completes. |
| `index.html` | Stops custom-cursor RAF work and click decorations when the document is hidden, reduced motion is enabled, or the pointer is coarse. Tracks and clears delayed click-effect timers and removes event listeners on page hide. |
| `styles/index.css` | Retains the native cursor and suppresses custom cursor/click decoration for reduced-motion and coarse/no-hover inputs. |

The global background and footer constellation remain present. Dashboard charts, route visualizations, and the Hardware workflow particle effect were not removed or replaced with generic backgrounds.

## Stage 0 baseline preserved

The pre-change production build succeeded with Vite 6.4.3 and 1,592 modules. The main JavaScript bundle was 1,984.02 kB minified / 583.32 kB gzip. The existing large-chunk warning was present.

Stage 0 browser conditions and baseline route snapshots are recorded in `PHASE_2_PERFORMANCE_BASELINE.md`. Those RAF figures are pending-callback proxies, not definitive canvas-loop counts. The baseline trace included long tasks up to 195 ms and Event Timing entries up to 2,160 ms; these were uncontrolled observations and included automation, route transitions, and other work.

## Workspace changes outside Stage 1

`package-lock.json` and the Phase 1/Phase 2 audit artifacts were already dirty before this Stage 1 continuation and were not changed as part of this implementation. The earlier authorized CSS/compositing work in `styles/index.css` is retained; only its reduced-motion/coarse-pointer behavior is relevant to this stage.

## Remaining limitations

- Controlled before/after CPU, GPU, memory, and INP measurements were not available. No performance improvement is claimed from the callback counts alone.
- Physical OS-level tab switching was not automated; visibility handling was exercised with a simulated visibility-state change.
- An earlier four-cycle script using 100 ms gaps did not settle on its expected final route. Final rapid route-switch checks (120–180 ms gaps) returned to Home with the settled RAF proxy returning to its starting count. Real-device navigation under load remains unmeasured.
- The production build still reports the pre-existing >500 kB chunk warning.
