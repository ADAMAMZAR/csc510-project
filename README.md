# CSC510 Discrete Structure — Relation Properties & Closure Analyzer (Starter Boilerplate)

A pure HTML/CSS/JavaScript web application (no external libraries or build tools required) that analyzes binary relations on a finite set:
- Checks **Reflexivity**, **Symmetry**, and **Transitivity** with counterexamples.
- Computes **Reflexive**, **Symmetric**, and **Transitive (Warshall's Algorithm)** closures.
- Visualizes relations as a **0/1 Adjacency Matrix** and an inline **SVG Directed Graph**.
- Supports **manual input**, **preset test cases**, **`.txt` file upload**, and **`.txt` report export**.

---

## 3-Contributor Task Distribution

Work is split into 3 non-overlapping coding tracks plus a shared report/presentation track tracked in GitHub Issues (`#1`–`#4`). Open your assigned files and follow the corresponding `TODO (Member X)` comments inside:

| Track / Issue | Branch | Starter `TODO`s Covered | Assigned File(s) | Core Deliverables |
| :--- | :--- | :--- | :--- | :--- |
| **Track 1 (`#1`)** | `feature/core-logic` | `Member 2` + `Member 3` | `js/parser.js`, `js/mathEngine.js` | Brace/set/tuple parsing, strict validation, `.txt` parser, adjacency matrix, Reflexive/Symmetric/Transitive checks, Warshall closure, verdict formatting, JSDoc/inline comments. |
| **Track 2 (`#2`)** | `feature/ui-styling` | `Member 1` | `index.html`, `css/styles.css` | Welcome overview & `<dl class="welcome-features">`, preset `<option>` entries, input guidance, legend swatches, full responsive styling & CSS comments. |
| **Track 3 (`#3`)** | `feature/visualizer-controller` | `Member 4` + `Member 5` | `js/visualizer.js`, `js/app.js` | Verdict banner, Pass/Fail property cards, closure chips, 0/1 matrix table, inline SVG digraph, presets, `FileReader` upload, `.txt` export, keyboard tab navigation, JSDoc/inline comments. |
| **Track 4 (`#4`)** | *(shared)* | Report & Presentation | CSC510 Report / Slides | Cover page, member profiles & duties, introduction, algorithm flowchart/pseudocode, UI screenshots, result analysis, conclusion, commented code appendix, presentation. |

---

## Shared Architecture & Data Contracts

All JavaScript modules attach to a single global namespace (`window.RelationApp`) and are loaded in order in `index.html`:

```text
js/parser.js      -> window.RelationApp.Parser
js/mathEngine.js  -> window.RelationApp.MathEngine
js/visualizer.js  -> window.RelationApp.Visualizer
js/app.js         -> window.RelationApp.App
```

### Shared Data Shapes (Do Not Change Without Team Agreement)
- **Base Set elements:** `string[]` — e.g. `["1", "2", "3", "4"]`
- **Ordered pairs:** `Array<{ a: string, b: string }>` — e.g. `[{ a: "1", b: "2" }, { a: "2", b: "1" }]`
- **Analysis object** (built by Member 5 in `app.js`, consumed by Member 4 in `visualizer.js`):
  ```js
  {
    elements: string[],
    pairs: Array<{ a: string, b: string }>,
    autoDetected: boolean,
    reflexive: { isValid: boolean, missingPairs: Array<{ a: string, b: string }> },
    symmetric: { isValid: boolean, counterexamples: Array<{ pair, missing }> },
    transitive: { isValid: boolean, counterexamples: Array<{ first, second, missing }> },
    verdict: string,
    originalMatrix: boolean[][],
    closures: {
      reflexive: { originalPairs, addedPairs, closurePairs },
      symmetric: { originalPairs, addedPairs, closurePairs },
      transitive: { originalPairs, addedPairs, closurePairs, matrix: boolean[][] }
    }
  }
  ```

### Shared DOM IDs (`index.html` Contract)
Do **not** rename these IDs in `index.html`, as `js/visualizer.js` and `js/app.js` rely on them:
- **Screens & Navigation:** `#welcome-screen`, `#workspace-screen`, `#btn-launch-analyzer`, `#btn-back-welcome`
- **Inputs & Controls:** `#preset-panel`, `#preset-select`, `#file-panel`, `#file-upload`, `#base-set-input`, `#auto-detect-checkbox`, `#auto-detect-warning`, `#relation-input`, `#validation-error-box`, `#validation-error-list`, `#btn-analyze`, `#btn-reset`, `#btn-export`
- **Results & Visuals:** `#empty-state-panel`, `#results-container`, `#verdict-banner`, `#verdict-text`, `#equivalence-badge`, `#parsed-summary`, `#badge-reflexive`, `#log-reflexive`, `#badge-symmetric`, `#log-symmetric`, `#badge-transitive`, `#log-transitive`, `#closure-tabs`, `#closure-tabpanel`, `#closure-stats`, `#closure-pairs-display`, `#matrix-container`, `#graph-container`

---

## Getting Started

1. **Run locally:** Open `index.html` directly in any modern browser (or use VS Code Live Server).
2. **Test `.txt` upload:** Use `samples/sample_input.txt` (`A = {1, 2, 3, 4}`, `R = {(1, 1), (1, 2), (2, 1), (2, 2), (3, 3), (4, 4)}`) when testing file input parsing.
3. **Test your module in DevTools Console:**
   ```js
   // Track 1 (Parser) quick test:
   RelationApp.Parser.parseAndValidate("{1, 2}", "{(1, 1), (1, 2)}", false);

   // Track 1 (MathEngine) quick test:
   RelationApp.MathEngine.checkReflexive(["1", "2"], [{ a: "1", b: "1" }]);
   ```

---

## Recommended Git Workflow

Each contributor should work on their track branch and open a Pull Request into `main`:

```bash
git checkout main
git pull origin main
git checkout -b feature/ui-styling   # or feature/core-logic, feature/visualizer-controller
# ... implement your TODOs, add comments, and test ...
git add index.html css/styles.css
git commit -m "feat(ui): complete welcome copy, presets, and responsive styles"
git push -u origin feature/ui-styling
```
