# CSC510 Discrete Structure — Relation Properties & Closure Analyzer

An offline, zero-dependency web application built with Vanilla HTML5, CSS3, and JavaScript for **CSC510 Discrete Structure (Question 2: Properties of Relation)**. It analyzes binary relations over a finite set $A$, checks fundamental relation properties with counterexample traces, computes closures, and visualizes the results.

## Features

- **Property Verification:** Checks **Reflexivity**, **Symmetry**, and **Transitivity** with explicit missing pairs, counterexample triples, and formatted verdict output (e.g., `"The set properties is REFLEXIVE, SYMMETRIC, AND TRANSITIVE."`).
- **Closure Computation:** Computes **Reflexive Closure**, **Symmetric Closure**, and **Transitive Closure** using **Warshall's Algorithm** ($O(n^3)$).
- **Visual Proof:** Generates a `0/1` **Adjacency Matrix** and an inline **SVG Directed Graph** with directional arrows, curved bidirectional arcs, outward self-loops, and clear highlighting for newly added closure pairs.
- **Input & Export:** Supports **Manual Input** (strict Base Set $A$ validation or optional auto-detect), **Preset Test Cases**, **`.txt` File Upload**, and **`.txt` Report Export**.

## Project Structure

```text
├── index.html               # Worked example guide and main analyzer workspace UI
├── css/
│   └── styles.css           # Responsive layout, typography, matrix, and SVG styles
├── js/
│   ├── parser.js            # Input parsing, sanitization, .txt parsing, and validation (window.RelationApp.Parser)
│   ├── mathEngine.js        # Pure property checks, adjacency matrix, and closures (window.RelationApp.MathEngine)
│   ├── visualizer.js        # Verdict, property cards, closure view, 0/1 matrix, and SVG graph (window.RelationApp.Visualizer)
│   └── app.js               # UI state, screen navigation, presets, file upload/export, and wiring (window.RelationApp.App)
└── samples/
    └── sample_input.txt     # Sample .txt input file
```

## How to Run

No build tools, server, or external libraries are required:

1. Download or clone the repository.
2. Double-click `index.html` to open it directly in any modern browser (`file://` safe).
3. Review the preloaded example, enter or load a Base Set $A$ and Relation $R$, and click **Analyze**.

## Input Format

Base Set $A$ accepts comma-separated numeric or identifier tokens (e.g., `{1, 2, 3, 4}` or `a, b, c`), and Relation $R$ accepts ordered pairs `(a, b)`. For `.txt` file uploads (see `samples/sample_input.txt`), use:

```text
A = {1, 2, 3, 4}
R = {(1, 1), (1, 2), (2, 1), (2, 2), (3, 3), (4, 4)}
```
