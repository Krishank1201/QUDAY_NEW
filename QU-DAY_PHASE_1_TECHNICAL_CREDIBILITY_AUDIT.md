# Qu-Day Phase 1 Technical Credibility Audit

**Review date:** 2026-12-14  
**Scope:** Repository source and static content in `QUDAY_NEW`; read-only audit. No application source files were changed.  
**Review method:** Followed the UI data path from `App.tsx` into the home HUD and QKD dashboard, inspected product/specification copy and PDF generation, and searched for telemetry, hardware I/O, measurement records, and supporting certification/test evidence.

## Executive summary

The repository does not show a live quantum instrument or telemetry pipeline. The homepage values originate as constants and are perturbed with `Math.random()`; dashboard charts and status events are separately synthesized from random walks, trigonometric curves, fixed arrays, and derived node values. Nonetheless, several displays say “LIVE,” “verified,” “calibrated,” or “secure,” and the same key-rate source value is rendered in incompatible units. These are the highest-priority credibility risks because a viewer can reasonably mistake demonstration data for measured performance.

Product specifications are inconsistent across the product cards, FAQ/news copy, and generated PDF. The source does not include raw measurement data, a measurement procedure, calibration records, a hardware acquisition path, or product datasheets that substantiate the specific values. The PDF labels hard-coded rows “LAB MEASUREMENT STATUS,” and includes absolute security and verification language.

Certification, partnership, company-identity, and extraordinary research claims are static strings. The reviewed repository contains no certificates, audit reports, paper/preprint links, signed test reports, or partner/deployment evidence. Absence of such files in this repository is not proof that evidence does not exist elsewhere; these claims need documentary verification before being represented as established facts.

## Findings, ordered by severity

### Critical

#### C1 — Demonstration values are presented as live system telemetry

- **Evidence:** `App.tsx:293-320` initializes the seven telemetry fields to fixed values and changes them every 1,200 ms using `Math.random()`. `App.tsx:449,504` passes this object to the HUD/dashboard. `SystemHUD.tsx:993-1040` also contains an independent random fallback when external telemetry is absent. `QKDDashboard.tsx:258-348` generates random-walk stats and synthetic coincidence, heralding, and key-rate series. `QKDDashboard.tsx:350-365` uses fixed polarization/singles arrays. The five network nodes at `QKDDashboard.tsx:572-576` are calculated from one metric and fixed multipliers/loss values. `SystemHUD.tsx:978-1008` supplies canned events. `D3PhotonVisualizer.tsx:144-202` draws synthetic photon-like particles and changes its MHz label randomly on every animation frame.
- **Why it matters:** These values are not readings from detectors, an optical source, a QKD protocol engine, or a calibrated instrument in the reviewed application. Their movement and “LIVE”/“verified” labels create a false impression of physical measurements and security validation.
- **Minimal correction:** Label the UI and exported documents clearly as a **simulation/demo** wherever the values appear. Keep demo and real-data modes distinct. Before claiming measurements, connect a documented acquisition path and preserve source, timestamp, units, calibration, uncertainty, and test conditions with each sample.
- **Severity rationale:** Critical for investor, customer, certification, or operational demonstrations; the interface can materially misrepresent system capability.

#### C2 — A single key-rate value has incompatible units and an independent dashboard stream

- **Evidence:** `App.tsx:298` sets `secureKeyRate` to `16.8`, and `App.tsx:516,524` labels it `Mb/s`. `SystemHUD.tsx:1059,1195-1203` labels the same field `kbps`. `QKDDashboard.tsx:277-282` multiplies the field by 1,000 and displays it as a `k`-scaled bps rate. Separately, `QKDDashboard.tsx:262-267,327-339` generates a key-exchange history around 1,950 bps, and `QKDDashboard.tsx:630` describes a 1,800–2,150 bps range. Static content in `constants.tsx:45-51` includes `95.0 Mb/s`, `constants.tsx:162` says `1.2 kbps @ 10km`, and `PulsePage.tsx:22` says `1.5 kbps over 10km`. The generated PDF uses `1.25 kBps @ 10km` at `services/pdfGenerator.ts:165-170`.
- **Why it matters:** The home value is made to mean 16.8 Mb/s, 16.8 kbps, or 16.8k bps depending on the widget (a 1,000-fold scale difference between Mb/s and kbps); a second chart independently reports approximately 1.95 kbps. `kBps` also differs from `kbps` by case and may mean bytes/s rather than bits/s. It cannot be reconciled without a documented metric definition and explicit conversion.
- **Minimal correction:** Define one canonical metric with unit and meaning (e.g. sifted key rate vs. final secret-key throughput), store/display that unit consistently, and derive all views from the same source. Label simulation streams separately. Reconcile the product values and case-sensitive bit/byte units.
- **Severity rationale:** Critical because this is a core performance claim and currently differs by orders of magnitude across customer-facing surfaces.

#### C3 — Absolute security and “verified” claims exceed the evidence shown

- **Evidence:** `services/pdfGenerator.ts:259` says “Continuous photon entanglement guarantees physical unhackability.” `services/pdfGenerator.ts:271-272` prints an approval line and `BBM92_VERIFIED_100%`; `services/pdfGenerator.ts:283-284` uses “OFFICIAL” and “PEER-REVIEWED.” `HowItWorks.tsx:31` says “Any interception breaks entanglement” and describes an “unbreakable” key. `FAQSection.tsx:20-21` claims interception is “instantly detectable.” `SystemHUD.tsx:978-980,1004-1008,1059-1062` presents unverified event/insight statements as current operational observations.
- **Why it matters:** QKD security is conditional on a protocol, assumptions, authentication, implementation, and operating conditions; an animation or static string cannot establish a security proof, tested implementation, or measured result. The original E91 paper describes using a Bell test to test for eavesdropping, not an unconditional guarantee that every interception is immediately detected. ETSI’s QKD program explicitly treats implementation security, optical characterization, penetration testing, protocol proofs, and authentication as relevant work areas.
- **Minimal correction:** Replace absolute/instant guarantees with technically scoped language. Remove “verified,” “peer-reviewed,” and approval language unless supported by a named protocol version, independent report, scope, and traceable evidence. Keep status/event content explicitly marked as simulated until it is fed by validated instrumentation.
- **Severity rationale:** Critical due to security-sensitive claims and the PDF's official-looking verification language.

#### C4 — Certification badges and compliance statements have no traceable evidence in the repository

- **Evidence:** `components/ComplianceBadges.tsx:6-8` displays ISO 27001, SOC 2 Type II, and FIPS 140-3. `components/FAQSection.tsx:36` claims an ISO-certified development environment and FIPS compliance. `components/ConsultancyPage.tsx:81,189-203,213` claims EAL4+ and ISO/IEC 27001. No certificate IDs, scope, certified entity/product/version, audit period, security policy, or validation report was found in the reviewed source.
- **Why it matters:** These are not interchangeable labels. NIST's CMVP explains that FIPS validation applies to cryptographic modules, and a product cannot claim compliance merely by using approved algorithms; the exact validated module, version/part, operating environment, and certificate must be matched. A badge alone does not demonstrate product-wide or company-wide certification.
- **Minimal correction:** Remove or qualify each badge until supporting evidence is available. If substantiated, publish the certificate/report identifier, scope, holder, applicable version, status/validity period, and precise relation to the offered product. Independently validate ISO, SOC 2, and Common Criteria/EAL claims with their issuing/auditing sources.
- **Severity rationale:** Critical legal/commercial representations; status cannot be established from the codebase.

### High

#### H1 — Product specifications conflict and are labeled as lab measurements without records

- **Evidence:** Product copy at `constants.tsx:157-189` states RAMQ fidelity `>98%` and key rate `1.2 kbps @ 10km`. `PulsePage.tsx:22` states `1.5 kbps over 10km`. The generated PDF at `services/pdfGenerator.ts:165-170` states fidelity `>98.4%`, up to 25 km, `1.25 kBps @ 10km`, jitter `<150 ps`, and `810 nm standard (VIS)`. The PDF table header calls these values “LAB MEASUREMENT STATUS” (`services/pdfGenerator.ts:157-161`), but the rows are hard-coded; no raw data or test conditions are loaded.
- **Why it matters:** The key-rate values differ, the PDF's `kBps` capitalization is ambiguous, and the 25 km limit is not explained alongside the FAQ's 80–120 km assertion. Fidelity and jitter also lack definition, sample size, uncertainty, protocol, detector, environmental conditions, and test method.
- **Minimal correction:** Reconcile the canonical specification and units. Do not call values lab measurements without traceable measurement records. Provide test conditions and distinguish maximum reach from a measured operating point.

#### H2 — Source and optical-module claims are incomplete or scientifically mislabeled

- **Evidence:** `HardwarePage.tsx:342-361` labels Module A “405 nm (UV) → 810 nm (RED)” and Module B “775 nm (RED) → 1550 nm (IR).” The accompanying copy asserts high fidelity, detector integration, long-distance operation, and minimal attenuation. `services/pdfGenerator.ts:174-179` adds a 405 nm source, `>97.20%` output fidelity, `2.5 x 10^7 pairs/second`, dual single-mode fiber, 12 V / 2.5 A, and temperature stability. These are static strings, not instrument records.
- **Why it matters:** The labels do not identify pump/signal/idler roles or establish a physically consistent source configuration. The “UV”/“RED” labels for 405/775/810 nm are at odds with conventional spectral band naming (405 nm is at the violet/visible edge; 775 and 810 nm are near-infrared). The repository does not state nonlinear medium, phase matching, bandwidth, pump power, optical power, coupling efficiency, detector model, collection efficiency, coincidence window, polarization behavior, or a reproducible fidelity method. A generic PDF specification is not enough to substantiate module-specific claims.
- **Minimal correction:** Correct wavelength labels against a cited convention; provide a module datasheet identifying source roles and setup, and attach dated measurement reports with conditions, uncertainties, and calibration information. Treat source type/phase matching and performance as unverified until documented.

#### H3 — High-impact research, deployment, and partnership claims are unsupported in the repository

- **Evidence:** `components/PulsePage.tsx:12-50` claims 50 km teleportation at 96.5% fidelity; 1.5 kbps at 10 km; official EuroQCI membership as a primary hardware provider; 90% silicon-photonics form-factor reduction with >95% fidelity; sub-millisecond polarization correction; and a new CEO appointment. `constants.tsx:199-210,260-261` claims a 12-node deployment and completed satellite environmental testing. No paper, preprint, whitepaper, official membership listing, partner announcement, deployment report, test report, or linked supporting record was found in the repository.
- **Why it matters:** These claims imply independently verifiable scientific results, institutional relationships, and completed qualification milestones.
- **Minimal correction:** Add primary evidence links and exact scope for each claim; otherwise label it as a plan, target, or unverified announcement, or remove it. Confirm the named organization/partner and the actual role before saying “officially joined” or “primary provider.”

#### H4 — Legal entity, team, and organization details conflict or lack verification

- **Evidence:** `constants.tsx:281` names “QU-DAY QUANTUM TECHNOLOGIES GMBH”; `services/pdfGenerator.ts:74` names “QUANTUM CYBER-SOVEREIGNTY SYSTEMS GMBH.” `services/geminiService.ts:15`, `components/Footer.tsx:262`, and `components/ContactPage.tsx:98` make company/founding/location/HQ claims. `constants.tsx:231-251` names officers; `PulsePage.tsx:47-50` announces a CEO.
- **Why it matters:** Legal name, incorporation, address, and officer claims should match authoritative corporate records and signed company records. Static copy alone does not prove the entity or appointments.
- **Minimal correction:** Use one verified legal name and provide accurate registration/address details. Confirm roles and dates with the company; remove unverified biographical claims.

#### H5 — “NIST 2024 deadline” is not supported by the cited NIST migration description

- **Evidence:** `components/FAQSection.tsx:20-21` says a “NIST 2024 deadline” emphasizes immediate transition. NIST's official PQC page describes the principal PQC standards being released in 2024 and references a transition timeline in NIST IR 8547 that deprecates/removes quantum-vulnerable algorithms from NIST standards by 2035, with high-risk systems transitioning earlier.
- **Why it matters:** The FAQ conflates the year standards were released with a stated general deadline.
- **Minimal correction:** Replace “NIST 2024 deadline” with a dated and accurately scoped reference to NIST's PQC standards and transition guidance. Avoid implying that PQC and QKD are the same technology.

### Medium

#### M1 — Dashboard visuals imply measurements without defined provenance or units

- **Evidence:** `QKDDashboard.tsx:31-49,327-348` uses sinusoidal curves plus random noise for coincidence/heralding/delay data. `QKDDashboard.tsx:350-365` hard-codes basis/polarization data. Delay chart x-values are array indices (`QKDDashboard.tsx:41-45`) while the displayed delay tags are static nanosecond strings (`QKDDashboard.tsx:788-829`). `QKDDashboard.tsx:572-576,913-917` derives five “live” node values from one metric and fixed multipliers. Protocol logs/progress are generated locally (`QKDDashboard.tsx:220-239` and boot loop near `240-255`). The Quantum Lab does mark itself “LIVE SIMULATION” at `QKDDashboard.tsx:871`, but other sections use “Live” wording without the same explicit qualifier.
- **Why it matters:** The charts' shape and status text can be mistaken for measured hardware state; displayed delay labels are not tied to the generated x-axis data.
- **Minimal correction:** Label all generated data “simulated,” specify units and axes, and avoid using “live,” “verified,” or “calibrated” for generated values. If the delay tags are intended as measurements, bind them to actual data points and a defined axis.

#### M2 — Protocol support, maximum range, and deployment claims are not evidenced

- **Evidence:** `FAQSection.tsx:24-33` claims C-band/O-band dark-fiber compatibility, 80–120 km operation, support for BBM92/E91/BB84/RI-QKD, and instant cut/tamper detection with automatic rerouting. `FAQSection.tsx:48` promises a 4–6 week deployment.
- **Why it matters:** These statements require protocol implementations, link budgets, channel conditions, detection thresholds, routing behavior, and deployment records. No such implementation or evidence is present in the reviewed path.
- **Minimal correction:** Scope each statement to demonstrated hardware/software versions and test conditions; otherwise identify it as a target or remove it.

#### M3 — Company marketing language collapses distinct security properties

- **Evidence:** `constants.tsx:109-123` uses claims including “eliminate algorithmic risks” and tamper-evident exchange preventing man-in-the-middle attacks; `constants.tsx:209` describes “unhackable” orbital keys.
- **Why it matters:** QKD distributes key material; it does not, by itself, encrypt application traffic, authenticate endpoints, or eliminate all implementation and operational risks. ETSI explicitly includes authentication and implementation security in its QKD work areas.
- **Minimal correction:** State the security property, protocol assumptions, authentication mechanism, and threat model. Avoid “unhackable,” “eliminate,” and equivalent absolutes.

## Metric provenance inventory

| Metric or data shown | Current source in code | Classification and concern |
|---|---|---|
| Fidelity | `App.tsx:294,306-308`; HUD fallback in `SystemHUD.tsx:961-968,1011-1017` | Simulated random walk; not instrument evidence. |
| QBER | `App.tsx:295,307-308`; dashboard halves value at `QKDDashboard.tsx:273,279` | Simulated; dashboard reports half the supplied value without a documented definition. |
| Secure key rate | `App.tsx:296,309`; labels in App/HUD/dashboard | Simulated; units disagree and dashboard also renders a separate independently generated rate. |
| Sync | `App.tsx:297,310`; dashboard transforms | Simulated; no synchronizer/measurement source. |
| Photon pairs/coincidences | `App.tsx:298,311`; dashboard generator at `QKDDashboard.tsx:31-33,327-334` | Simulated; value in the app is not the same series as dashboard coincidence output. |
| Channel loss | `App.tsx:299,312`; HUD insights at `SystemHUD.tsx:1059-1062` | Simulated; no link measurement path or fiber distance. |
| Heralding | `App.tsx:300,313`; dashboard at `QKDDashboard.tsx:35-39,337-348` | Simulated; no detector acquisition or definition. |
| Photon conversion rate | `D3PhotonVisualizer.tsx:144,202` | Randomly animated MHz display, not a measured source conversion rate. |
| Network nodes | `QKDDashboard.tsx:572-576,913-917` | Derived display values and fixed losses, not separate nodes. |
| Delay profiles | `QKDDashboard.tsx:41-45,788-829` | Synthetic Gaussian curves; numeric tags are static and not bound to x-data. |
| HUD events and insights | `SystemHUD.tsx:978-980,1004-1008,1055-1062` | Static/random status narratives; not a system event log. |

## Hardware specification evidence gaps

The static product descriptions and PDF provide no linked or embedded datasheet/test report. The following minimum source fields are not defined in reviewed source:

- **Source configuration:** pump, signal, and idler wavelength roles; nonlinear medium; phase matching; crystal/waveguide details; bandwidth; and optical output power.
- **Measured performance:** raw singles/coincidence counts; coincidence window; accidental subtraction; pair-generation rate method; secure-key-rate definition; QBER sampling; fidelity protocol/state basis; confidence intervals; uncertainty; calibration; repeatability; and environmental conditions.
- **System integration:** detector make/model and operating mode; coupling/collection efficiency; polarization behavior; fiber type/length/attenuation; insertion-loss method; timing jitter method; firmware/software version; and tested operating envelope.
- **Product evidence:** exact unit/revision tested, test date, lab/operator, measurement equipment and calibration status, and signed report.

PDF rows for PAM/PCM (`services/pdfGenerator.ts:185-199`) also present trigger counts, wavelength range, insertion loss, polarization speed, response latency, and control interfaces as static specifications without reports or stated conditions.

## Architecture and provenance boundary

- `App.tsx` owns view state and demo telemetry. No telemetry service, hardware driver, serial/USB reader, database query, or telemetry WebSocket was found in the reviewed application path.
- Firebase usage is authentication; Google GenAI, Gmail/FormSubmit, and PDF generation are not physical measurement sources. The report intentionally omits credential values and contact addresses.
- The project is a React/Vite frontend with visualization/chart dependencies. An animation, chart, random walk, or synthetic photon graphic is not a measurement.
- Any statement above is limited to repository evidence; it does not establish whether the organization has separate offline lab records or certificates.

## External references consulted

1. Artur K. Ekert, “Quantum cryptography based on Bell’s theorem,” *Physical Review Letters* 67, 661 (1991), [APS abstract/DOI](https://doi.org/10.1103/PhysRevLett.67.661). The abstract describes using Bell’s theorem to test for eavesdropping.
2. Charles H. Bennett, Gilles Brassard, and N. David Mermin, “Quantum cryptography without Bell’s theorem,” *Physical Review Letters* 68, 557 (1992), [APS abstract/DOI](https://doi.org/10.1103/PhysRevLett.68.557). The abstract describes the EPR scheme and its relation to BB84.
3. ETSI, [Quantum Key Distribution group](https://www.etsi.org/technical-groups/qkd/). The page lists optical characterization, penetration testing, implementation security, protocol security proofs, authentication, and interoperability among its work areas.
4. NIST, [Cryptographic Module Validation Program — Validated Modules](https://csrc.nist.gov/projects/cryptographic-module-validation-program/validated-modules). The page explains the scope of module certificates and how to verify the exact module/version and certificate.
5. NIST, [Post-Quantum Cryptography project](https://csrc.nist.gov/projects/post-quantum-cryptography). The page states that the principal PQC standards were released in 2024 and describes the transition timeline through NIST IR 8547.

These references do not validate Qu-Day's products, company, certification status, partnerships, or reported experiments. I did not locate independent primary evidence for those project-specific claims; verification remains outstanding.

## Founder / business questions

1. What is the registered legal entity name, registration jurisdiction/number, and verified registered office? Why do the product site and generated PDF show different GmbH names?
2. Which ISO 27001, SOC 2 Type II, FIPS 140-3, and EAL4+ certificate/report IDs apply, to what entity/module/version, under what scope and validity period?
3. Is there written evidence for EuroQCI participation and “primary hardware provider” status, named EU partnerships, the 12-node deployment, and completed satellite environmental testing?
4. Which research claims have public papers/preprints or signed independent reports (50 km teleportation/96.5% fidelity, silicon photonics, RAMQ-2 rate, sub-ms polarization correction)?
5. Which company/team and CEO claims are approved and current, and what is the source of truth for names, titles, location, and dates?

## Engineering questions

1. Which telemetry fields are genuinely measured, what instruments/source process produce them, and where are timestamps, units, calibration, uncertainty, and data retention defined?
2. What is the exact definition and canonical unit of `secureKeyRate`? Is the intended quantity raw, sifted, reconciled, or final secret-key throughput?
3. Why is QBER divided by two in the dashboard? Is this a display transform, a different metric, or an accidental inconsistency?
4. Which chart series, network nodes, events, and “verified/calibrated” insights are simulated? Can the demo state be visibly and consistently separated from real telemetry?
5. Where are source/device datasheets and test reports for each hardware revision, including source topology, optical power, detector configuration, link conditions, and uncertainty?
6. Which protocol implementations are deployed, how are endpoints authenticated, and what is the exact threat model and implementation-security evaluation?
7. Which version/part of any FIPS-validated module is used, in what approved mode and operational environment, and how is the product relationship documented?

## Human review gate

This deliverable is an evidence audit, not a product/security certification or a physics validation. Do not convert any unresolved claim into a factual specification without the referenced primary evidence. Work stops here for human review; no source changes have been made.
