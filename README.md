# CSC510 Discrete Structure, relation properties and closure analyzer

An offline, zero-dependency web application built with plain HTML5, CSS3, and JavaScript for CSC510 Discrete Structure (Question 2: properties of relation). It analyzes binary relations over a finite set $A$, checks the fundamental relation properties with counterexample traces, computes closures, and visualizes the results.

## Features

- **Property verification:** checks reflexivity, symmetry, and transitivity with explicit missing pairs, counterexample triples, and a formatted verdict (e.g., `"The set properties is REFLEXIVE, SYMMETRIC, AND TRANSITIVE."`, matching the assignment sample output).
- **Closure computation:** computes the reflexive, symmetric, and transitive closures using Warshall's algorithm ($O(n^3)$).
- **Visual proof:** generates a `0/1` adjacency matrix and an inline SVG directed graph with directional arrows, curved bidirectional arcs, outward self-loops, and clear highlighting for newly added closure pairs.
- **Input and export:** supports manual input (strict Base Set $A$ validation or optional auto-detect), preset test cases, `.txt` file upload, and `.txt` report export.

## Project structure

```text
├── index.html               # Worked example guide and main analyzer workspace UI
├── css/
│   └── styles.css           # Responsive layout, typography, matrix, and SVG styles
├── js/
│   ├── parser.js            # Input parsing, sanitization, .txt parsing, and validation (window.RelationApp.Parser)
│   ├── math-engine.js       # Pure property checks, adjacency matrix, and closures (window.RelationApp.MathEngine)
│   ├── visualizer.js        # Verdict, property cards, closure view, 0/1 matrix, and SVG graph (window.RelationApp.Visualizer)
│   └── app.js               # UI state, screen navigation, presets, file upload/export, and wiring (window.RelationApp.App)
└── samples/
    └── sample_input.txt     # Sample .txt input file
```

## How to run

No build tools, server, or external libraries are required:

1. Download or clone the repository.
2. Double-click `index.html` to open it directly in any modern browser (`file://` safe).
3. Review the preloaded example, enter or load a Base Set $A$ and Relation $R$, and click **Analyze**.

## Input format

Base Set $A$ accepts comma-separated numeric or identifier tokens (e.g., `{1, 2, 3, 4}` or `a, b, c`), and Relation $R$ accepts ordered pairs `(a, b)`. For `.txt` file uploads (see `samples/sample_input.txt`), use:

```text
A = {1, 2, 3, 4}
R = {(1, 1), (1, 2), (2, 1), (2, 2), (3, 3), (4, 4)}
```
