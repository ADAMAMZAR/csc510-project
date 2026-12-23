// Renders the verdict, property cards, closure chips, adjacency matrix, and SVG graph.
// Module: window.RelationApp.Visualizer. All text is inserted with textContent, never
// innerHTML, because element names come from user input.
(function (global) {
  "use strict";

  global.RelationApp = global.RelationApp || {};

  var SVG_NS = "http://www.w3.org/2000/svg";

  // Maximum counterexamples listed per property card.
  var MAX_LIST_ITEMS = 8;

  // Human-readable labels for each closure tab key.
  var CLOSURE_LABELS = {
    original: "Original relation R",
    reflexive: "Reflexive closure",
    symmetric: "Symmetric closure",
    transitive: "Transitive closure (Warshall)"
  };

  // Builds a collision-free key for pair membership checks during rendering.
  function makePairKey(a, b) {
    return JSON.stringify([a, b]);
  }

  // Builds a lookup object so membership checks are constant time.
  function toKeySet(pairs) {
    var set = Object.create(null);
    for (var i = 0; i < pairs.length; i++) {
      set[makePairKey(pairs[i].a, pairs[i].b)] = true;
    }
    return set;
  }

  // Formats one ordered pair as "(a, b)".
  function formatPair(pair) {
    return "(" + pair.a + ", " + pair.b + ")";
  }

  // Sorts pairs by their elements' position in A, so chips and edges stay ordered.
  function sortPairsByElements(pairs, elements) {
    var position = Object.create(null);
    for (var i = 0; i < elements.length; i++) {
      position[elements[i]] = i;
    }
    return pairs.slice().sort(function (p, q) {
      return (position[p.a] - position[q.a]) || (position[p.b] - position[q.b]);
    });
  }

  // Removes all child nodes from a DOM container.
  function clearContainer(container) {
    while (container && container.firstChild) {
      container.removeChild(container.firstChild);
    }
  }

  // Creates an HTML element with an optional class name and safe text content.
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

  // Renders the verdict banner and the parsed set summary.
  function renderVerdict(analysis) {
    var passed = ["reflexive", "symmetric", "transitive"].filter(function (key) {
      return analysis[key].isValid;
    });
    var title = passed.length === 3 ? "R is an equivalence relation" :
      passed.length ? "R is " + passed.join(" and ") : "R satisfies none of the three properties";
    document.getElementById("verdict-text").textContent = title;
    var summaryEl = document.getElementById("parsed-summary");
    clearContainer(summaryEl);
    var setText = "A = {" + analysis.elements.join(", ") + "}";
    if (analysis.autoDetected) {
      setText += " (Auto-detected)";
    }
    var count = analysis.pairs.length;
    summaryEl.appendChild(createEl("span", "", setText));
    summaryEl.appendChild(document.createTextNode(" "));
    summaryEl.appendChild(createEl("span", "", "|A| = " + analysis.elements.length));
    summaryEl.appendChild(document.createTextNode(" "));
    summaryEl.appendChild(createEl("span", "", "|R| = " + count + (count === 1 ? " pair" : " pairs")));
  }

  // Renders all three property breakdown cards.
  function renderPropertyCards(analysis) {
    for (var i = 0; i < PROPERTY_CARDS.length; i++) {
      var card = PROPERTY_CARDS[i];
      renderPropertyCard({
        badgeId: "badge-" + card.key,
        logId: "log-" + card.key,
        isValid: analysis[card.key].isValid,
        passMessage: card.passMessage,
        failureItems: card.listFailures(analysis)
      });
    }
  }

  // Renders one property card: the pass or fail badge and the counterexample log.
  function renderPropertyCard(card) {
    var badgeEl = document.getElementById(card.badgeId);
    var logEl = document.getElementById(card.logId);
    clearContainer(logEl);
    if (card.isValid) {
      badgeEl.textContent = "Pass";
      badgeEl.className = "badge badge--pass";
      logEl.appendChild(createEl("p", "", card.passMessage));
      return;
    }
    badgeEl.textContent = "Fail";
    badgeEl.className = "badge badge--fail";
    renderFailureItems(logEl, card.failureItems);
  }

  // Renders the failure count and the capped counterexample list.
  function renderFailureItems(logEl, failureItems) {
    var total = failureItems.length;
    logEl.appendChild(createEl("p", "",
      total + (total === 1 ? " counterexample found:" : " counterexamples found:")));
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

  // Resolves the active closure dataset for the selected tab key.
  function getClosureViewData(analysis, closureKey) {
    var elements = analysis.elements || [];
    var closure = analysis.closures && analysis.closures[closureKey];
    if (!closure || closureKey === "original") {
      var original = sortPairsByElements(analysis.pairs || [], elements);
      return {
        label: CLOSURE_LABELS.original,
        originalPairs: original,
        addedPairs: [],
        activePairs: original
      };
    }
    return {
      label: CLOSURE_LABELS[closureKey],
      originalPairs: sortPairsByElements(closure.originalPairs, elements),
      addedPairs: sortPairsByElements(closure.addedPairs, elements),
      activePairs: sortPairsByElements(closure.closurePairs, elements)
    };
  }

  // Renders the closure pair chips and the summary line.
  function renderClosureExplorer(viewData) {
    var statsEl = document.getElementById("closure-stats");
    var pairsEl = document.getElementById("closure-pairs-display");
    clearContainer(statsEl);
    clearContainer(pairsEl);
    var count = viewData.addedPairs.length;
    document.querySelector(".visual-grid").classList.toggle("has-additions", count > 0);
    statsEl.textContent = viewData.activePairs.length + " total" +
      (count ? ", " + count + " added" : "");
    renderPairChips(pairsEl, viewData);
  }

  // Renders the set of pair chips, marking the added ones.
  function renderPairChips(pairsEl, viewData) {
    var addedSet = toKeySet(viewData.addedPairs);
    pairsEl.appendChild(document.createTextNode("{ "));
    if (viewData.activePairs.length === 0) {
      pairsEl.appendChild(document.createTextNode("empty "));
    }
    for (var j = 0; j < viewData.activePairs.length; j++) {
      appendPairChip(pairsEl, viewData.activePairs[j], addedSet, j);
    }
    pairsEl.appendChild(document.createTextNode(" }"));
  }

  // Appends one pair chip, with a comma before every chip but the first.
  function appendPairChip(pairsEl, pair, addedSet, index) {
    if (index) {
      pairsEl.appendChild(document.createTextNode(", "));
    }
    var isAdded = addedSet[makePairKey(pair.a, pair.b)] === true;
    var chip = createEl("span", isAdded ? "pair-chip pair-chip--added" : "pair-chip", formatPair(pair));
    if (isAdded) {
      chip.title = "Added by the closure";
    }
    pairsEl.appendChild(chip);
  }

  // Renders the 0/1 adjacency matrix table for the active view.
  function renderAdjacencyMatrix(elements, viewData) {
    var container = document.getElementById("matrix-container");
    clearContainer(container);
    var table = createEl("table", "matrix-table");
    table.setAttribute("aria-label", "0/1 adjacency matrix of " + viewData.label);
    table.appendChild(buildMatrixHead(elements));
    table.appendChild(buildMatrixBody(elements, viewData));
    container.appendChild(table);
  }

  // Builds the header: a corner cell plus one column per element.
  function buildMatrixHead(elements) {
    var headRow = document.createElement("tr");
    headRow.appendChild(createEl("th", "", "R"));
    for (var c = 0; c < elements.length; c++) {
      var colHead = createEl("th", "", elements[c]);
      colHead.setAttribute("scope", "col");
      headRow.appendChild(colHead);
    }
    var thead = document.createElement("thead");
    thead.appendChild(headRow);
    return thead;
  }

  // Builds one body row per element with its 0/1 cells.
  function buildMatrixBody(elements, viewData) {
    var sets = {
      original: toKeySet(viewData.originalPairs),
      added: toKeySet(viewData.addedPairs)
    };
    var tbody = document.createElement("tbody");
    for (var r = 0; r < elements.length; r++) {
      tbody.appendChild(buildMatrixRow(elements[r], elements, sets));
    }
    return tbody;
  }

  // Builds one matrix row: the row head plus a cell per column.
  function buildMatrixRow(rowElement, elements, sets) {
    var row = document.createElement("tr");
    var rowHead = createEl("th", "", rowElement);
    rowHead.setAttribute("scope", "row");
    row.appendChild(rowHead);
    for (var k = 0; k < elements.length; k++) {
      row.appendChild(buildMatrixCell(rowElement, elements[k], sets));
    }
    return row;
  }

  // Builds one cell: 1 for an original pair, 1 for an added pair, 0 otherwise.
  function buildMatrixCell(rowElement, columnElement, sets) {
    var key = makePairKey(rowElement, columnElement);
    if (sets.added[key]) {
      return createEl("td", "matrix-cell--added", "1");
    }
    if (sets.original[key]) {
      return createEl("td", "matrix-cell--one", "1");
    }
    return createEl("td", "matrix-cell--zero", "0");
  }

  // Creates an SVG element and sets every attribute from the map.
  function createSvgEl(tagName, attrs) {
    var el = document.createElementNS(SVG_NS, tagName);
    var keys = Object.keys(attrs);
    for (var i = 0; i < keys.length; i++) {
      el.setAttribute(keys[i], String(attrs[keys[i]]));
    }
    return el;
  }

  // Creates an arrowhead marker definition for one edge color.
  function buildArrowMarker(id, fillColor) {
    // refX 10 puts the arrow tip exactly at the end of the edge path.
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

  // Reads a CSS custom property from :root, falling back when unset.
  function readCssToken(tokenName, fallback) {
    var value = global.getComputedStyle(document.documentElement).getPropertyValue(tokenName).trim();
    return value || fallback;
  }

  // Rounds a coordinate to 2 decimals so the SVG path text stays short.
  function roundCoordinate(n) {
    return Math.round(n * 100) / 100;
  }

  // Returns the unit vector pointing in direction (x, y).
  function unitVector(x, y) {
    var len = Math.sqrt(x * x + y * y) || 1;
    return { x: x / len, y: y / len };
  }

  // Renders the inline SVG directed graph for the active view.
  function renderDirectedGraph(elements, viewData) {
    var container = document.getElementById("graph-container");
    clearContainer(container);
    var layout = buildGraphLayout(elements);
    var svg = createSvgEl("svg", {
      "class": "digraph-svg",
      viewBox: "0 0 " + layout.size + " " + layout.size,
      role: "img",
      "aria-label": "Directed graph of " + viewData.label + " with " +
        viewData.activePairs.length + " edges"
    });
    svg.appendChild(buildGraphDefs());
    svg.appendChild(buildEdgeLayer(layout, viewData));
    svg.appendChild(buildNodeLayer(layout, elements));
    container.appendChild(svg);
  }

  // Computes the fixed drawing size, node radius, and circle node positions.
  function buildGraphLayout(elements) {
    var size = 420;
    var center = size / 2;
    var n = elements.length;
    var nodeRadius = n > 8 ? 15 : 24;
    var layoutRadius = n === 1 ? 0 : center - nodeRadius - 60;
    var positions = Object.create(null);
    for (var i = 0; i < n; i++) {
      var angle = -Math.PI / 2 + (2 * Math.PI * i) / n;
      positions[elements[i]] = {
        x: center + layoutRadius * Math.cos(angle),
        y: center + layoutRadius * Math.sin(angle),
        angle: angle
      };
    }
    return { size: size, nodeRadius: nodeRadius, positions: positions, count: n };
  }

  // Builds the arrowhead markers: one per edge color.
  function buildGraphDefs() {
    var defs = createSvgEl("defs", {});
    defs.appendChild(buildArrowMarker("arrow-original", readCssToken("--color-primary", "#3730a3")));
    defs.appendChild(buildArrowMarker("arrow-added", readCssToken("--color-added", "#b45309")));
    return defs;
  }

  // Draws every edge path first so nodes sit on top of the lines.
  function buildEdgeLayer(layout, viewData) {
    var layer = createSvgEl("g", {});
    var activeSet = toKeySet(viewData.activePairs);
    var addedSet = toKeySet(viewData.addedPairs);
    for (var e = 0; e < viewData.activePairs.length; e++) {
      layer.appendChild(buildEdgePath(layout, viewData.activePairs[e], activeSet, addedSet));
    }
    return layer;
  }

  // Builds one edge path with its marker and tooltip.
  function buildEdgePath(layout, pair, activeSet, addedSet) {
    var isAdded = addedSet[makePairKey(pair.a, pair.b)] === true;
    var d = pair.a === pair.b
      ? buildSelfLoopPath(layout, pair)
      : buildPairPath(layout, pair, activeSet);
    var edge = createSvgEl("path", {
      d: d,
      "class": isAdded ? "digraph-edge--added" : "digraph-edge--original",
      "marker-end": isAdded ? "url(#arrow-added)" : "url(#arrow-original)"
    });
    var tip = createSvgEl("title", {});
    tip.textContent = formatPair(pair) + (isAdded ? " (added by closure)" : "");
    edge.appendChild(tip);
    return edge;
  }

  // Builds the self-loop path, a teardrop curve pointing away from the centre.
  function buildSelfLoopPath(layout, pair) {
    var from = layout.positions[pair.a];
    var out = layout.count === 1 ? -Math.PI / 2 : from.angle;
    var spread = 0.45;
    var reach = layout.nodeRadius + 42;
    var sx = from.x + layout.nodeRadius * Math.cos(out - spread);
    var sy = from.y + layout.nodeRadius * Math.sin(out - spread);
    var ex = from.x + layout.nodeRadius * Math.cos(out + spread);
    var ey = from.y + layout.nodeRadius * Math.sin(out + spread);
    var c1x = from.x + reach * Math.cos(out - spread * 1.6);
    var c1y = from.y + reach * Math.sin(out - spread * 1.6);
    var c2x = from.x + reach * Math.cos(out + spread * 1.6);
    var c2y = from.y + reach * Math.sin(out + spread * 1.6);
    return "M " + roundCoordinate(sx) + " " + roundCoordinate(sy) + " C " +
      roundCoordinate(c1x) + " " + roundCoordinate(c1y) + " " +
      roundCoordinate(c2x) + " " + roundCoordinate(c2y) + " " +
      roundCoordinate(ex) + " " + roundCoordinate(ey);
  }

  // Builds the path between two nodes: a bent arc when the reverse edge exists.
  function buildPairPath(layout, pair, activeSet) {
    var from = layout.positions[pair.a];
    var to = layout.positions[pair.b];
    if (activeSet[makePairKey(pair.b, pair.a)]) {
      return buildBentPath(layout, from, to);
    }
    return buildStraightPath(layout, from, to);
  }

  // Bends a bidirectional edge to its own side of the node pair.
  function buildBentPath(layout, from, to) {
    var dx = to.x - from.x;
    var dy = to.y - from.y;
    var len = Math.sqrt(dx * dx + dy * dy) || 1;
    var ux = dx / len;
    var uy = dy / len;
    var bend = 28;
    var mx = (from.x + to.x) / 2 - uy * bend;
    var my = (from.y + to.y) / 2 + ux * bend;
    var s1 = unitVector(mx - from.x, my - from.y);
    var s2 = unitVector(mx - to.x, my - to.y);
    return "M " + roundCoordinate(from.x + s1.x * layout.nodeRadius) + " " +
      roundCoordinate(from.y + s1.y * layout.nodeRadius) +
      " Q " + roundCoordinate(mx) + " " + roundCoordinate(my) + " " +
      roundCoordinate(to.x + s2.x * (layout.nodeRadius + 2)) + " " +
      roundCoordinate(to.y + s2.y * (layout.nodeRadius + 2));
  }

  // Trims a one-way edge so it starts and ends at the circle edges.
  function buildStraightPath(layout, from, to) {
    var dx = to.x - from.x;
    var dy = to.y - from.y;
    var len = Math.sqrt(dx * dx + dy * dy) || 1;
    var ux = dx / len;
    var uy = dy / len;
    return "M " + roundCoordinate(from.x + ux * layout.nodeRadius) + " " +
      roundCoordinate(from.y + uy * layout.nodeRadius) +
      " L " + roundCoordinate(to.x - ux * (layout.nodeRadius + 2)) + " " +
      roundCoordinate(to.y - uy * (layout.nodeRadius + 2));
  }

  // Draws the node circles and their labels on top of the edges.
  function buildNodeLayer(layout, elements) {
    var layer = createSvgEl("g", {});
    for (var v = 0; v < elements.length; v++) {
      layer.appendChild(buildNodeCircle(layout, elements[v]));
      layer.appendChild(buildNodeLabel(layout, elements[v]));
    }
    return layer;
  }

  // Builds one node circle.
  function buildNodeCircle(layout, name) {
    var p = layout.positions[name];
    return createSvgEl("circle", {
      "class": "digraph-node-circle",
      cx: roundCoordinate(p.x),
      cy: roundCoordinate(p.y),
      r: layout.nodeRadius
    });
  }

  // Builds one node label, shortening long names to stay inside the circle.
  function buildNodeLabel(layout, name) {
    var p = layout.positions[name];
    var label = createSvgEl("text", {
      "class": "digraph-node-label",
      x: roundCoordinate(p.x),
      y: roundCoordinate(p.y)
    });
    if (name.length > 2) {
      label.style.fontSize = (layout.nodeRadius * 0.7) + "px";
    }
    label.textContent = name.length > 4 ? name.slice(0, 3) + "…" : name;
    return label;
  }

  // Renders only the active closure section: chips, matrix, and graph.
  function renderActiveClosure(analysis, closureKey) {
    if (!analysis) {
      return;
    }
    var viewData = getClosureViewData(analysis, closureKey);
    renderClosureExplorer(viewData);
    renderAdjacencyMatrix(analysis.elements || [], viewData);
    renderDirectedGraph(analysis.elements || [], viewData);
  }

  // Renders the complete analysis results view in the workspace.
  function renderAnalysis(analysis, closureKey) {
    document.getElementById("empty-state-panel").classList.add("is-hidden");
    document.getElementById("results-container").classList.remove("is-hidden");
    renderVerdict(analysis);
    renderPropertyCards(analysis);
    renderActiveClosure(analysis, closureKey);
  }

  // Resets the visualizer back to its initial empty state.
  function clearResults() {
    document.getElementById("results-container").classList.add("is-hidden");
    document.getElementById("empty-state-panel").classList.remove("is-hidden");
  }

  // Card descriptions for the three property checks.
  var PROPERTY_CARDS = [
    {
      key: "reflexive",
      passMessage: "Every element a in A has its pair (a, a) in R.",
      listFailures: function (analysis) {
        return analysis.reflexive.missingPairs.map(function (p) {
          return formatPair(p) + " is missing from R";
        });
      }
    },
    {
      key: "symmetric",
      passMessage: "Every pair (a, b) in R has its reverse (b, a) in R.",
      listFailures: function (analysis) {
        return analysis.symmetric.counterexamples.map(function (c) {
          return formatPair(c.pair) + " is in R but " + formatPair(c.missing) + " is not";
        });
      }
    },
    {
      key: "transitive",
      passMessage: "Every chain (a, b), (b, c) in R is completed by (a, c).",
      listFailures: function (analysis) {
        return analysis.transitive.counterexamples.map(function (c) {
          return formatPair(c.first) + " and " + formatPair(c.second) +
            " are in R but " + formatPair(c.missing) + " is not";
        });
      }
    }
  ];

  // Exported keys are the shared module contract.
  global.RelationApp.Visualizer = {
    renderAnalysis: renderAnalysis,
    renderActiveClosure: renderActiveClosure,
    clearResults: clearResults
  };
})(window);
