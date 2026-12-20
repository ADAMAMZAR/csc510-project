/**
 * ============================================================================
 * OWNER       : Member 4 — Results & Visual Proof Renderer
 * FILE        : js/visualizer.js
 * MODULE      : window.RelationApp.Visualizer
 * DESCRIPTION : Renders the analysis verdict, Pass/Fail property cards,
 *               closure pair chips, 0/1 adjacency matrix table, and inline
 *               SVG directed graph into the DOM.
 *
 * DOM ID CONTRACT (owned by Member 1 in index.html):
 *   #empty-state-panel, #results-container, #verdict-text, #equivalence-badge,
 *   #parsed-summary, #badge-reflexive, #log-reflexive, #badge-symmetric,
 *   #log-symmetric, #badge-transitive, #log-transitive, #closure-stats,
 *   #closure-pairs-display, #matrix-container, #graph-container
 *
 * EXPORTS (consumed by Member 5 in js/app.js):
 *   - renderAnalysis(analysis, closureKey)
 *   - renderActiveClosure(analysis, closureKey)
 *   - clearResults()
 *
 * MEMBER 4 CHECKLIST:
 * [x] 1. Implement renderVerdict() (verdict text, equivalence badge, A & |R| summary).
 * [x] 2. Implement renderSinglePropertyCard() and renderPropertyCards() with counterexamples.
 * [x] 3. Implement getClosureViewData() and renderClosureExplorer() (stats + pair chips).
 * [x] 4. Implement renderAdjacencyMatrix() (0/1 HTML table highlighting added closure 1s).
 * [x] 5. Implement renderDirectedGraph() (SVG nodes on a circle, straight edges,
 *        curved bidirectional arcs, outward self-loops, and arrowhead markers).
 *
 * SECURITY NOTE:
 *   Every element name comes from user input, so all text is inserted with
 *   textContent / createTextNode (never innerHTML). This prevents HTML injection.
 * ============================================================================
 */

(function (global) {
  "use strict";

  global.RelationApp = global.RelationApp || {};

  var SVG_NS = "http://www.w3.org/2000/svg";

  /** Maximum counterexamples listed per property card (keeps cards short). */
  var MAX_LIST_ITEMS = 8;

  /** Human-readable labels for each closure tab key. */
  var CLOSURE_LABELS = {
    original: "Original Relation R",
    reflexive: "Reflexive Closure",
    symmetric: "Symmetric Closure",
    transitive: "Transitive Closure (Warshall)"
  };

  /**
   * Builds a collision-free key for pair membership checks during rendering.
   *
   * @param {string} a - Source element.
   * @param {string} b - Target element.
   * @returns {string} Serialized pair key.
   */
  function makePairKey(a, b) {
    return JSON.stringify([a, b]);
  }

  /**
   * Builds a lookup object { pairKey: true } so membership checks are O(1).
   *
   * @param {Array<{a: string, b: string}>} pairs - Ordered pairs.
   * @returns {Object.<string, boolean>} Lookup table.
   */
  function toKeySet(pairs) {
    var set = Object.create(null);
    for (var i = 0; i < pairs.length; i++) {
      set[makePairKey(pairs[i].a, pairs[i].b)] = true;
    }
    return set;
  }

  /**
   * Formats one ordered pair as "(a, b)".
   *
   * @param {{a: string, b: string}} pair - Ordered pair.
   * @returns {string} Formatted pair text.
   */
  function formatPair(pair) {
    return "(" + pair.a + ", " + pair.b + ")";
  }

  /**
   * Sorts pairs by the position of their elements in Base Set A, so chips and
   * edges always appear in a predictable order: (1,1), (1,2), (2,1) ...
   *
   * @param {Array<{a: string, b: string}>} pairs - Pairs to sort (not modified).
   * @param {string[]} elements - Base Set A elements in display order.
   * @returns {Array<{a: string, b: string}>} New sorted array.
   */
  function sortPairsByElements(pairs, elements) {
    var position = Object.create(null);
    for (var i = 0; i < elements.length; i++) {
      position[elements[i]] = i;
    }
    return pairs.slice().sort(function (p, q) {
      return (position[p.a] - position[q.a]) || (position[p.b] - position[q.b]);
    });
  }

  /**
   * Removes all child nodes from a DOM container safely.
   *
   * @param {HTMLElement} container - Target DOM node.
   */
  function clearContainer(container) {
    while (container && container.firstChild) {
      container.removeChild(container.firstChild);
    }
  }

  /**
   * Creates an HTML element with an optional class name and text content.
   *
   * @param {string} tagName - HTML tag name.
   * @param {string} [className] - CSS class(es).
   * @param {string} [text] - Text content (inserted safely).
   * @returns {HTMLElement}
   */
  function createEl(tagName, className, text) {
    var el = document.createElement(tagName);
    if (className) {
      el.className = className;
    }
    if (text !== undefined) {
      el.textContent = text;
    }
    return el;
  }

  /**
   * Renders the primary verdict banner and parsed set summary.
   *
   * @param {Object} analysis - Complete analysis object produced by App.
   */
  function renderVerdict(analysis) {
    // 1. Verdict sentence, e.g. "The set properties is REFLEXIVE, SYMMETRIC, AND TRANSITIVE."
    document.getElementById("verdict-text").textContent = analysis.verdict;

    // 2. Equivalence badge: shown only when all three properties hold.
    var isEquivalence = analysis.reflexive.isValid &&
      analysis.symmetric.isValid &&
      analysis.transitive.isValid;
    document.getElementById("equivalence-badge").classList.toggle("is-hidden", !isEquivalence);

    // 3. Summary line: A = {...} (Auto-detected)  |  |R| = N pair(s)
    var summaryEl = document.getElementById("parsed-summary");
    clearContainer(summaryEl);

    var setText = "A = {" + analysis.elements.join(", ") + "}";
    if (analysis.autoDetected) {
      setText += " (Auto-detected)";
    }
    var count = analysis.pairs.length;

    summaryEl.appendChild(createEl("span", "", setText));
    summaryEl.appendChild(document.createTextNode("   |   "));
    summaryEl.appendChild(createEl("span", "", "|A| = " + analysis.elements.length));
    summaryEl.appendChild(document.createTextNode("   |   "));
    summaryEl.appendChild(createEl("span", "", "|R| = " + count + (count === 1 ? " pair" : " pairs")));
  }

  /**
   * Updates a property card's Pass/Fail badge and counterexample log.
   *
   * @param {string} badgeId - DOM id of the badge span.
   * @param {string} logId - DOM id of the card body container.
   * @param {boolean} isValid - Whether the property passed.
   * @param {string} passMessage - Explanation displayed when valid.
   * @param {string[]} failureItems - List of counterexample explanations when invalid.
   */
  function renderSinglePropertyCard(badgeId, logId, isValid, passMessage, failureItems) {
    var badgeEl = document.getElementById(badgeId);
    var logEl = document.getElementById(logId);
    clearContainer(logEl);

    if (isValid) {
      // Property holds: green "Pass" badge and a one-line explanation.
      badgeEl.textContent = "Pass";
      badgeEl.className = "badge badge--pass";
      logEl.appendChild(createEl("p", "", passMessage));
      return;
    }

    // Property fails: red "Fail" badge, a count, and the list of counterexamples.
    badgeEl.textContent = "Fail";
    badgeEl.className = "badge badge--fail";

    var total = failureItems.length;
    logEl.appendChild(createEl("p", "", total + (total === 1 ? " counterexample found:" : " counterexamples found:")));

    var list = createEl("ul", "counterexample-list");
    var shown = Math.min(total, MAX_LIST_ITEMS);
    for (var i = 0; i < shown; i++) {
      list.appendChild(createEl("li", "", failureItems[i]));
    }
    if (total > MAX_LIST_ITEMS) {
      list.appendChild(createEl("li", "", "... and " + (total - MAX_LIST_ITEMS) + " more"));
    }
    logEl.appendChild(list);
  }

  /**
   * Renders all three property breakdown cards (Reflexive, Symmetric, Transitive).
   *
   * @param {Object} analysis - Complete analysis object.
   */
  function renderPropertyCards(analysis) {
    // Reflexive: each missing (a, a) is one counterexample.
    var reflexiveItems = analysis.reflexive.missingPairs.map(function (p) {
      return formatPair(p) + " is missing from R";
    });
    renderSinglePropertyCard(
      "badge-reflexive", "log-reflexive",
      analysis.reflexive.isValid,
      "Every element a in A has its pair (a, a) in R.",
      reflexiveItems
    );

    // Symmetric: (a, b) is in R but its reverse (b, a) is not.
    var symmetricItems = analysis.symmetric.counterexamples.map(function (c) {
      return formatPair(c.pair) + " is in R but " + formatPair(c.missing) + " is not";
    });
    renderSinglePropertyCard(
      "badge-symmetric", "log-symmetric",
      analysis.symmetric.isValid,
      "Every pair (a, b) in R has its reverse (b, a) in R.",
      symmetricItems
    );

    // Transitive: (a, b) and (b, c) are in R but the shortcut (a, c) is not.
    var transitiveItems = analysis.transitive.counterexamples.map(function (c) {
      return formatPair(c.first) + " and " + formatPair(c.second) +
        " are in R but " + formatPair(c.missing) + " is not";
    });
    renderSinglePropertyCard(
      "badge-transitive", "log-transitive",
      analysis.transitive.isValid,
      "Every chain (a, b), (b, c) in R is completed by (a, c).",
      transitiveItems
    );
  }

  /**
   * Resolves the active closure dataset based on the selected tab key.
   *
   * @param {Object} analysis - Complete analysis object.
   * @param {string} closureKey - One of "original", "reflexive", "symmetric", "transitive".
   * @returns {{
   *   label: string,
   *   originalPairs: Array<{a: string, b: string}>,
   *   addedPairs: Array<{a: string, b: string}>,
   *   activePairs: Array<{a: string, b: string}>
   * }}
   */
  function getClosureViewData(analysis, closureKey) {
    var elements = analysis.elements || [];
    var closure = analysis.closures && analysis.closures[closureKey];

    // Unknown key or "original": show R itself with nothing added.
    if (!closure || closureKey === "original") {
      var original = sortPairsByElements(analysis.pairs || [], elements);
      return {
        label: CLOSURE_LABELS.original,
        originalPairs: original,
        addedPairs: [],
        activePairs: original
      };
    }

    // A closure = original pairs + the pairs the closure had to add.
    return {
      label: CLOSURE_LABELS[closureKey],
      originalPairs: sortPairsByElements(closure.originalPairs, elements),
      addedPairs: sortPairsByElements(closure.addedPairs, elements),
      activePairs: sortPairsByElements(closure.closurePairs, elements)
    };
  }

  /**
   * Renders the closure pair chips and summary metrics.
   *
   * @param {Object} viewData - Output from getClosureViewData().
   */
  function renderClosureExplorer(viewData) {
    var statsEl = document.getElementById("closure-stats");
    var pairsEl = document.getElementById("closure-pairs-display");
    clearContainer(statsEl);
    clearContainer(pairsEl);

    // 1. Stats line: View | Original | Added | Total
    var stats = [
      ["View", viewData.label],
      ["Original", String(viewData.originalPairs.length)],
      ["Added", String(viewData.addedPairs.length)],
      ["Total", String(viewData.activePairs.length)]
    ];
    for (var i = 0; i < stats.length; i++) {
      if (i > 0) {
        statsEl.appendChild(document.createTextNode("   |   "));
      }
      statsEl.appendChild(document.createTextNode(stats[i][0] + ": "));
      statsEl.appendChild(createEl("strong", "", stats[i][1]));
    }

    // 2. Chips in set notation: { (1, 1) (1, 2) ... }. Added pairs use the amber style.
    var addedSet = toKeySet(viewData.addedPairs);
    pairsEl.appendChild(document.createTextNode("{ "));
    if (viewData.activePairs.length === 0) {
      pairsEl.appendChild(document.createTextNode("empty "));
    }
    for (var j = 0; j < viewData.activePairs.length; j++) {
      var pair = viewData.activePairs[j];
      var isAdded = addedSet[makePairKey(pair.a, pair.b)] === true;
      var chip = createEl("span", isAdded ? "pair-chip pair-chip--added" : "pair-chip", formatPair(pair));
      if (isAdded) {
        chip.title = "Added by the closure";
      }
      pairsEl.appendChild(chip);
    }
    pairsEl.appendChild(document.createTextNode(" }"));
  }

  /**
   * Renders the 0/1 Adjacency Matrix HTML table for the active view.
   * Row = first element of the pair (source), column = second element (target).
   *
   * @param {string[]} elements - Base Set A elements.
   * @param {Object} viewData - Output from getClosureViewData().
   */
  function renderAdjacencyMatrix(elements, viewData) {
    var container = document.getElementById("matrix-container");
    clearContainer(container);

    var originalSet = toKeySet(viewData.originalPairs);
    var addedSet = toKeySet(viewData.addedPairs);

    var table = createEl("table", "matrix-table");
    table.setAttribute("aria-label", "0/1 adjacency matrix of " + viewData.label);

    // Header row: corner cell "R", then one column per element.
    var headRow = document.createElement("tr");
    headRow.appendChild(createEl("th", "", "R"));
    for (var c = 0; c < elements.length; c++) {
      var colHead = createEl("th", "", elements[c]);
      colHead.setAttribute("scope", "col");
      headRow.appendChild(colHead);
    }
    var thead = document.createElement("thead");
    thead.appendChild(headRow);
    table.appendChild(thead);

    // Body: one row per element. M[r][c] = 1 when (elements[r], elements[c]) is in the view.
    var tbody = document.createElement("tbody");
    for (var r = 0; r < elements.length; r++) {
      var row = document.createElement("tr");
      var rowHead = createEl("th", "", elements[r]);
      rowHead.setAttribute("scope", "row");
      row.appendChild(rowHead);

      for (var k = 0; k < elements.length; k++) {
        var key = makePairKey(elements[r], elements[k]);
        var cell;
        if (addedSet[key]) {
          cell = createEl("td", "matrix-cell--added", "1");     // 1 added by the closure
        } else if (originalSet[key]) {
          cell = createEl("td", "matrix-cell--one", "1");       // 1 from the original R
        } else {
          cell = createEl("td", "matrix-cell--zero", "0");      // pair not in the view
        }
        row.appendChild(cell);
      }
      tbody.appendChild(row);
    }
    table.appendChild(tbody);
    container.appendChild(table);
  }

  /**
   * Helper to create an SVG element with attributes cleanly.
   *
   * @param {string} tagName - SVG tag name.
   * @param {Object.<string, string|number>} attrs - Attribute map.
   * @returns {SVGElement}
   */
  function createSvgEl(tagName, attrs) {
    var el = document.createElementNS(SVG_NS, tagName);
    var keys = Object.keys(attrs);
    for (var i = 0; i < keys.length; i++) {
      el.setAttribute(keys[i], String(attrs[keys[i]]));
    }
    return el;
  }

  /**
   * Creates an SVG arrowhead marker definition for a given edge color.
   *
   * @param {string} id - Marker DOM id.
   * @param {string} fillColor - Hex color string.
   * @returns {SVGMarkerElement}
   */
  function buildArrowMarker(id, fillColor) {
    // refX = 10 puts the arrow tip exactly at the end of the edge path.
    var marker = createSvgEl("marker", {
      id: id,
      viewBox: "0 0 10 10",
      refX: 10,
      refY: 5,
      markerWidth: 7,
      markerHeight: 7,
      orient: "auto-start-reverse"
    });
    marker.appendChild(createSvgEl("path", { d: "M 0 0 L 10 5 L 0 10 z", fill: fillColor }));
    return marker;
  }

  /**
   * Reads a CSS custom property from :root with a fallback value.
   *
   * @param {string} tokenName - CSS variable name (e.g. "--color-primary").
   * @param {string} fallback - Fallback hex color.
   * @returns {string} Resolved CSS color string.
   */
  function readCssToken(tokenName, fallback) {
    var value = global.getComputedStyle(document.documentElement).getPropertyValue(tokenName).trim();
    return value || fallback;
  }

  /**
   * Rounds a coordinate to 2 decimals so the SVG path text stays short.
   *
   * @param {number} n - Coordinate.
   * @returns {number}
   */
  function r2(n) {
    return Math.round(n * 100) / 100;
  }

  /**
   * Renders a pure inline SVG Directed Graph placing Base Set A elements evenly
   * on a circle, drawing straight arrows, curved bidirectional arcs, and outward
   * self-loops.
   *
   * @param {string[]} elements - Base Set A elements.
   * @param {Object} viewData - Output from getClosureViewData().
   */
  function renderDirectedGraph(elements, viewData) {
    var container = document.getElementById("graph-container");
    clearContainer(container);

    // Fixed drawing area; CSS scales the SVG to the card width.
    var size = 420;
    var center = size / 2;
    var n = elements.length;
    var nodeRadius = n > 8 ? 15 : 20;
    var layoutRadius = n === 1 ? 0 : center - nodeRadius - 60;   // room for self-loops

    var svg = createSvgEl("svg", {
      "class": "digraph-svg",
      viewBox: "0 0 " + size + " " + size,
      role: "img",
      "aria-label": "Directed graph of " + viewData.label + " with " + viewData.activePairs.length + " edges"
    });

    // 1. Arrowhead markers: indigo for original edges, amber for added edges.
    var defs = createSvgEl("defs", {});
    defs.appendChild(buildArrowMarker("arrow-original", readCssToken("--color-primary", "#3730a3")));
    defs.appendChild(buildArrowMarker("arrow-added", readCssToken("--color-added", "#b45309")));
    svg.appendChild(defs);

    // 2. Node positions: evenly spaced on a circle, starting at the top (-90 degrees).
    var pos = Object.create(null);
    for (var i = 0; i < n; i++) {
      var angle = -Math.PI / 2 + (2 * Math.PI * i) / n;
      pos[elements[i]] = {
        x: center + layoutRadius * Math.cos(angle),
        y: center + layoutRadius * Math.sin(angle),
        angle: angle
      };
    }

    var activeSet = toKeySet(viewData.activePairs);
    var addedSet = toKeySet(viewData.addedPairs);

    // 3. Edges layer (drawn first so nodes sit on top of the lines).
    var edgeLayer = createSvgEl("g", {});
    for (var e = 0; e < viewData.activePairs.length; e++) {
      var pair = viewData.activePairs[e];
      var from = pos[pair.a];
      var to = pos[pair.b];
      var isAdded = addedSet[makePairKey(pair.a, pair.b)] === true;
      var d;

      if (pair.a === pair.b) {
        // Self-loop (a, a): a teardrop curve pointing away from the circle's centre.
        var out = n === 1 ? -Math.PI / 2 : from.angle;     // outward direction
        var spread = 0.45;                                  // half-angle of the loop's base
        var reach = nodeRadius + 42;                        // how far the loop extends
        var sx = from.x + nodeRadius * Math.cos(out - spread);
        var sy = from.y + nodeRadius * Math.sin(out - spread);
        var ex = from.x + nodeRadius * Math.cos(out + spread);
        var ey = from.y + nodeRadius * Math.sin(out + spread);
        var c1x = from.x + reach * Math.cos(out - spread * 1.6);
        var c1y = from.y + reach * Math.sin(out - spread * 1.6);
        var c2x = from.x + reach * Math.cos(out + spread * 1.6);
        var c2y = from.y + reach * Math.sin(out + spread * 1.6);
        d = "M " + r2(sx) + " " + r2(sy) + " C " + r2(c1x) + " " + r2(c1y) + " " +
          r2(c2x) + " " + r2(c2y) + " " + r2(ex) + " " + r2(ey);
      } else {
        var dx = to.x - from.x;
        var dy = to.y - from.y;
        var len = Math.sqrt(dx * dx + dy * dy) || 1;
        var ux = dx / len;
        var uy = dy / len;

        if (activeSet[makePairKey(pair.b, pair.a)]) {
          // Bidirectional: both (a, b) and (b, a) exist, so bend each edge to its own side.
          var bend = 28;
          var mx = (from.x + to.x) / 2 - uy * bend;          // control point, offset sideways
          var my = (from.y + to.y) / 2 + ux * bend;
          var s1 = unitVector(mx - from.x, my - from.y);
          var s2 = unitVector(mx - to.x, my - to.y);
          d = "M " + r2(from.x + s1.x * nodeRadius) + " " + r2(from.y + s1.y * nodeRadius) +
            " Q " + r2(mx) + " " + r2(my) + " " +
            r2(to.x + s2.x * (nodeRadius + 2)) + " " + r2(to.y + s2.y * (nodeRadius + 2));
        } else {
          // Single direction: straight line trimmed so it starts and ends at the circle edges.
          d = "M " + r2(from.x + ux * nodeRadius) + " " + r2(from.y + uy * nodeRadius) +
            " L " + r2(to.x - ux * (nodeRadius + 2)) + " " + r2(to.y - uy * (nodeRadius + 2));
        }
      }

      var edge = createSvgEl("path", {
        d: d,
        "class": isAdded ? "digraph-edge--added" : "digraph-edge--original",
        "marker-end": isAdded ? "url(#arrow-added)" : "url(#arrow-original)"
      });
      var tip = createSvgEl("title", {});
      tip.textContent = formatPair(pair) + (isAdded ? " (added by closure)" : "");
      edge.appendChild(tip);
      edgeLayer.appendChild(edge);
    }
    svg.appendChild(edgeLayer);

    // 4. Nodes layer: a circle with the element name in the middle.
    var nodeLayer = createSvgEl("g", {});
    for (var v = 0; v < n; v++) {
      var p = pos[elements[v]];
      nodeLayer.appendChild(createSvgEl("circle", {
        "class": "digraph-node-circle", cx: r2(p.x), cy: r2(p.y), r: nodeRadius
      }));
      var label = createSvgEl("text", { "class": "digraph-node-label", x: r2(p.x), y: r2(p.y) });
      var name = elements[v];
      label.textContent = name.length > 4 ? name.slice(0, 3) + "…" : name;   // keep long names inside the node
      nodeLayer.appendChild(label);
    }
    svg.appendChild(nodeLayer);

    container.appendChild(svg);
  }

  /**
   * Returns the unit vector (length 1) pointing in direction (x, y).
   *
   * @param {number} x - X component.
   * @param {number} y - Y component.
   * @returns {{x: number, y: number}}
   */
  function unitVector(x, y) {
    var len = Math.sqrt(x * x + y * y) || 1;
    return { x: x / len, y: y / len };
  }

  /**
   * Renders only the active closure section (chips, matrix, SVG graph).
   * Called on initial analysis and whenever the user switches closure tabs.
   *
   * @param {Object} analysis - Complete analysis object.
   * @param {string} closureKey - Active closure tab key.
   */
  function renderActiveClosure(analysis, closureKey) {
    if (!analysis) {
      return;
    }
    var viewData = getClosureViewData(analysis, closureKey);
    renderClosureExplorer(viewData);
    renderAdjacencyMatrix(analysis.elements || [], viewData);
    renderDirectedGraph(analysis.elements || [], viewData);
  }

  /**
   * Renders the complete analysis results view in the workspace.
   *
   * @param {Object} analysis - Complete analysis object.
   * @param {string} closureKey - Currently selected closure tab key.
   */
  function renderAnalysis(analysis, closureKey) {
    document.getElementById("empty-state-panel").classList.add("is-hidden");
    document.getElementById("results-container").classList.remove("is-hidden");

    renderVerdict(analysis);
    renderPropertyCards(analysis);
    renderActiveClosure(analysis, closureKey);
  }

  /**
   * Resets the visualizer back to its initial empty state.
   */
  function clearResults() {
    document.getElementById("results-container").classList.add("is-hidden");
    document.getElementById("empty-state-panel").classList.remove("is-hidden");
  }

  // Shared Module Export Contract (Do not rename keys)
  global.RelationApp.Visualizer = {
    renderAnalysis: renderAnalysis,
    renderActiveClosure: renderActiveClosure,
    clearResults: clearResults
  };
})(window);
