# CSC510 Discrete Structure — Relation Properties & Closure Analyzer (Starter Boilerplate)

A pure HTML/CSS/JavaScript web application (no external libraries or build tools required) that analyzes binary relations on a finite set:
- Checks **Reflexivity**, **Symmetry**, and **Transitivity** with counterexamples.
- Computes **Reflexive**, **Symmetric**, and **Transitive (Warshall's Algorithm)** closures.
- Visualizes relations as a **0/1 Adjacency Matrix** and an inline **SVG Directed Graph**.
- Supports **manual input**, **preset test cases**, **`.txt` file upload**, and **`.txt` report export**.

---

## 5-Member Task Distribution

Each member owns their assigned file(s) so everyone can work in parallel without merge conflicts. Open your file(s) and follow the numbered `TODO (Member X)` comments inside.

| Member | Role | Assigned File(s) | Core Deliverables |
| :--- | :--- | :--- | :--- |
| **Member 1** | UI Structure & Styling | `index.html`, `css/styles.css` | Semantic HTML copy/options, accessibility polish, design system styling, responsive grid layouts, matrix & SVG CSS classes. |
| **Member 2** | Input Parser & Validator | `js/parser.js` | Brace unwrapping, Base Set $A$ parser, Relation $R$ tuple scanner, cross-validation & auto-detect sorting, `.txt` upload parser. |
| **Member 3** | Discrete Math Engine | `js/mathEngine.js` | Adjacency matrix builder, Reflexive/Symmetric/Transitive checks with counterexamples, Reflexive/Symmetric/Warshall closures, verdict & set formatters. |
| **Member 4** | Results & Visual Proof Renderer | `js/visualizer.js` | Verdict banner, Pass/Fail property cards, closure pair chips, 0/1 adjacency matrix table, and inline SVG directed graph (curved arcs + self-loops). |
| **Member 5** | App Controller & File I/O | `js/app.js` | Screen navigation, input modes, preset cases, `FileReader` upload, `Parser → MathEngine → Visualizer` pipeline, closure tabs (click + keyboard), reset, and `.txt` export. |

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
2. **Test your module in DevTools Console:**
   ```js
   // Member 2 quick test:
   RelationApp.Parser.parseAndValidate("{1, 2}", "{(1, 1), (1, 2)}", false);

   // Member 3 quick test:
   RelationApp.MathEngine.checkReflexive(["1", "2"], [{ a: "1", b: "1" }]);
   ```

---

## Recommended Git Workflow

Each member should work on their own branch and open a Pull Request into `main`:

```bash
git checkout main
git pull origin main
git checkout -b feature/member2-parser   # replace with your role
# ... implement your TODOs and test ...
git add js/parser.js
git commit -m "feat(parser): implement Base Set A and Relation R validation"
git push -u origin feature/member2-parser
```
