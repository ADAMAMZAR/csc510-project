# Task Order Guide: Relation Properties & Closure Analyzer

Team of 5. Follow the phases in order. Tasks inside the same phase can run in parallel.

## Decided assignments

Decided with full authority delegated by the user. Change only by agreement with the whole team.

| Member | Role | Owner | Files |
| :--- | :--- | :--- | :--- |
| Member 1 | UI Structure & Styling | Adam Amzar bin Mohamad Najmin | `index.html`, `css/styles.css` |
| Member 2 | Input Parser & Validator | Intan Felysha Idora binti Rozali | `js/parser.js` |
| Member 3 | Discrete Math Engine | Faris Azhad bin Fuad Azizi | `js/mathEngine.js` |
| Member 4 | Results & Visual Proof Renderer | Farah Nabila binti Mohd Affendi | `js/visualizer.js` |
| Member 5 | App Controller & File I/O | To be filled in (fifth member, not yet named in the report) | `js/app.js` |

Decisions made:
- Member 3 is the critical path, so it goes to a team member who can own correctness of the closure and check algorithms.
- Member 5 is the integration role. It starts after Phases 1 and 2 are stable, so its owner must be named before Phase 2 starts.
- Each owner is also responsible for their report section (see Phase 4).

## Phase 0: Agree on contracts (everyone, first)

Before writing any code, the whole team confirms these are fixed:
- Data shapes in `README.md` (Base Set `string[]`, pairs `{ a, b }`, analysis object).
- DOM IDs in `index.html` (do not rename).
- Function names each module exports on `window.RelationApp`.

Do not change any of these without agreement from the whole team.

## Phase 1: Core logic (start immediately, in parallel)

| Order | Member | Task | Why first |
| :--- | :--- | :--- | :--- |
| 1 | **Member 3**, Math Engine (`js/mathEngine.js`) | Adjacency matrix, reflexive/symmetric/transitive checks with counterexamples, the three closures (Warshall for transitive), `formatVerdict` | Member 4 and Member 5 both need its output. Test each function in the DevTools console. |
| 2 | **Member 2**, Parser (`js/parser.js`) | `unwrapBraces`, `parseBaseSet`, `parseRelation`, `parseAndValidate`, `parseTextFileContent` | Member 5 needs validated input before the pipeline can run. |
| 3 | **Member 1**, UI copy and CSS (`index.html`, `css/styles.css`) | Welcome text, input guidance, preset list, layout and styling | Static work with no dependencies. Can be done alone. |

## Phase 2: Presentation and controller (start with mock data)

| Order | Member | Task | Can start when |
| :--- | :--- | :--- | :--- |
| 4 | **Member 4**, Visualizer (`js/visualizer.js`) | Verdict banner, property cards, closure chips, 0/1 matrix, SVG graph | Phase 0 is done. Use a hand-written analysis object as mock data until Member 3 is ready. |
| 5 | **Member 5**, App Controller (`js/app.js`) | Screen navigation, input modes, presets, `FileReader` upload, tabs, reset, `.txt` export | Phase 0 is done. Build navigation, presets, upload and reset first. The pipeline wiring waits for Phases 1 and 2. |

Member 1 also updates the matching IDs and legend swatches in `index.html` when Member 4 needs them.

## Phase 3: Integration

1. Member 5 wires `Parser → MathEngine → Visualizer` in `app.js`.
2. Every member runs the 5 preset cases end to end and checks the output against hand-worked answers.
3. Fix mismatches by owner: parser bugs go to Member 2, logic bugs to Member 3, display bugs to Member 4, wiring bugs to Member 5.
4. Member 1 checks responsive layout and accessibility (keyboard, focus, `aria-invalid`).

## Phase 4: Report

| Report section | Owner |
| :--- | :--- |
| Roles and Duty table | Everyone fills their own row |
| Algorithm of System | Member 3 (checks and closures), Member 2 (validation), Member 5 (pipeline) |
| Interface of System | Member 1 (screenshots of each screen) |
| Analysis of Result | Member 4 (visual output) and Member 3 (test case results) |
| Introduction typos | Any one member (fix "Transivity", "thought", "to completing", and the "(ab)" formula) |

## Git rules (from README)

- One branch per member, e.g. `feature/member3-mathengine`.
- Open a pull request into `main` when your module passes its tests.
- Only edit your own file(s). If you need a change elsewhere, ask the owner.
