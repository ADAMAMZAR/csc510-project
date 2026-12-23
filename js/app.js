// App controller: UI navigation, input modes, presets, file upload, and export.
// Module: window.RelationApp.App. Coordinates Parser, MathEngine, and Visualizer.
(function (global) {
  "use strict";

  global.RelationApp = global.RelationApp || {};

  // Built-in preset cases; keys match the option values in #preset-select.
  var PRESET_CASES = {
    // Sample from the assignment: reflexive, symmetric, and transitive.
    equivalence: {
      baseSet: "{1, 2, 3, 4}",
      relation: "{(1, 1), (1, 2), (2, 1), (2, 2), (3, 3), (4, 4)}"
    },
    // "Less than or equal" on {1, 2, 3}: reflexive and transitive, not symmetric.
    partial_nonsymmetric: {
      baseSet: "{1, 2, 3}",
      relation: "{(1, 1), (1, 2), (1, 3), (2, 2), (2, 3), (3, 3)}"
    },
    // Chain 1 -> 2 -> 3: not transitive; Warshall's algorithm adds (1, 3).
    nontransitive_chain: {
      baseSet: "{1, 2, 3}",
      relation: "{(1, 2), (2, 3)}"
    },
    // Same R as the sample, but A also contains 5, so (5, 5) is missing.
    missing_element_base: {
      baseSet: "{1, 2, 3, 4, 5}",
      relation: "{(1, 1), (1, 2), (2, 1), (2, 2), (3, 3), (4, 4)}"
    },
    // 5 appears in R but is not in A, so the Parser rejects it.
    invalid_outside_base: {
      baseSet: "{1, 2, 3}",
      relation: "{(1, 2), (2, 5)}"
    }
  };

  // Closure tab keys in on-screen order, used for keyboard navigation.
  var CLOSURE_ORDER = ["original", "reflexive", "symmetric", "transitive"];

  // Central UI state for the active session.
  var state = {
    activeClosure: "original",
    lastAnalysis: null
  };

  // Switches between the welcome screen and the analyzer workspace.
  function navigateToScreen(showWorkspace) {
    var welcomeEl = document.getElementById("welcome-screen");
    var workspaceEl = document.getElementById("workspace-screen");
    if (showWorkspace) {
      welcomeEl.classList.remove("screen--active");
      welcomeEl.setAttribute("aria-hidden", "true");
      workspaceEl.classList.add("screen--active");
      workspaceEl.setAttribute("aria-hidden", "false");
    } else {
      workspaceEl.classList.remove("screen--active");
      workspaceEl.setAttribute("aria-hidden", "true");
      welcomeEl.classList.add("screen--active");
      welcomeEl.setAttribute("aria-hidden", "false");
    }
    // Focus the heading so keyboard users start in the right place.
    var heading = document.getElementById(showWorkspace ? "input-panel-heading" : "welcome-title");
    if (heading) {
      heading.focus({ preventScroll: true });
    }
    global.scrollTo(0, 0);
  }

  // Updates aria-invalid state on the base set and relation form controls.
  function setInputsInvalidState(isInvalid) {
    var baseSetInput = document.getElementById("base-set-input");
    var relationInput = document.getElementById("relation-input");
    var controls = [relationInput];
    // The base set only counts when the user can type in it.
    if (!baseSetInput.disabled) {
      controls.push(baseSetInput);
    } else {
      baseSetInput.removeAttribute("aria-invalid");
    }
    for (var i = 0; i < controls.length; i++) {
      if (isInvalid) {
        controls[i].setAttribute("aria-invalid", "true");
      } else {
        controls[i].removeAttribute("aria-invalid");
      }
    }
  }

  // Displays structured validation errors in the input panel error box.
  function showValidationErrors(errors) {
    var box = document.getElementById("validation-error-box");
    var list = document.getElementById("validation-error-list");
    if (!box || !list) {
      return;
    }
    clearErrorList(list);
    for (var i = 0; i < errors.length; i++) {
      var li = document.createElement("li");
      li.textContent = errors[i];
      list.appendChild(li);
    }
    setInputsInvalidState(true);
    box.classList.remove("is-hidden");
  }

  // Hides and clears the validation error alert box.
  function clearValidationErrors() {
    var box = document.getElementById("validation-error-box");
    var list = document.getElementById("validation-error-list");
    if (list) {
      clearErrorList(list);
    }
    setInputsInvalidState(false);
    if (box) {
      box.classList.add("is-hidden");
    }
  }

  // Empties the error list node.
  function clearErrorList(list) {
    while (list.firstChild) {
      list.removeChild(list.firstChild);
    }
  }

  // Shows only the panel that belongs to the chosen input mode.
  function handleInputModeChange(mode) {
    document.getElementById("file-panel").classList.toggle("is-hidden", mode !== "file");
    document.getElementById("preset-panel").classList.toggle("is-hidden", mode !== "preset");
  }

  // Toggles base set availability and the warning when auto-detect is enabled.
  function syncAutoDetectUI() {
    var autoDetect = document.getElementById("auto-detect-checkbox").checked;
    var baseSetInput = document.getElementById("base-set-input");
    // Typing a set would be ignored while A is inferred from R.
    baseSetInput.disabled = autoDetect;
    if (autoDetect) {
      baseSetInput.removeAttribute("aria-invalid");
    }
    // Elements with no pairs, like 5 in A = {1..5}, cannot be detected.
    document.getElementById("auto-detect-warning").classList.toggle("is-hidden", !autoDetect);
  }

  // Updates the active closure tab styling, roving tabindex, and ARIA attributes.
  function setActiveClosureTab(closureKey) {
    state.activeClosure = closureKey;
    var tabs = document.querySelectorAll("#closure-tabs .tab-btn");
    for (var i = 0; i < tabs.length; i++) {
      var isActive = tabs[i].getAttribute("data-closure") === closureKey;
      tabs[i].classList.toggle("is-active", isActive);
      tabs[i].setAttribute("aria-selected", isActive ? "true" : "false");
      // Roving tabindex: only the active tab is reachable with Tab.
      tabs[i].setAttribute("tabindex", isActive ? "0" : "-1");
      if (isActive) {
        document.getElementById("closure-tabpanel").setAttribute("aria-labelledby", tabs[i].id);
      }
    }
  }

  // Drops the displayed result so it cannot be exported after an input changes.
  function invalidateAnalysis() {
    state.lastAnalysis = null;
    document.getElementById("btn-export").disabled = true;
    global.RelationApp.Visualizer.clearResults();
    clearValidationErrors();
  }

  // Runs the parse, math, and visualization pipeline for the current inputs.
  function runAnalysis() {
    clearValidationErrors();
    var parsed = global.RelationApp.Parser.parseAndValidate(
      document.getElementById("base-set-input").value,
      document.getElementById("relation-input").value,
      document.getElementById("auto-detect-checkbox").checked
    );
    if (!parsed.ok) {
      invalidateAnalysis();
      showValidationErrors(parsed.errors);
      return;
    }
    state.lastAnalysis = buildAnalysis(parsed);
    document.getElementById("btn-export").disabled = false;
    global.RelationApp.Visualizer.renderAnalysis(state.lastAnalysis, state.activeClosure);
  }

  // Runs the property checks, closures, and matrix for a parsed relation.
  function buildAnalysis(parsed) {
    var MathEngine = global.RelationApp.MathEngine;
    var reflexive = MathEngine.checkReflexive(parsed.elements, parsed.pairs);
    var symmetric = MathEngine.checkSymmetric(parsed.pairs);
    var transitive = MathEngine.checkTransitive(parsed.pairs);
    return {
      elements: parsed.elements,
      pairs: parsed.pairs,
      autoDetected: parsed.autoDetected,
      reflexive: reflexive,
      symmetric: symmetric,
      transitive: transitive,
      verdict: MathEngine.formatVerdict(reflexive, symmetric, transitive),
      matrix: MathEngine.buildAdjacencyMatrix(parsed.elements, parsed.pairs),
      closures: {
        reflexive: MathEngine.getReflexiveClosure(parsed.elements, parsed.pairs),
        symmetric: MathEngine.getSymmetricClosure(parsed.pairs),
        transitive: MathEngine.getTransitiveClosure(parsed.elements, parsed.pairs)
      }
    };
  }

  // Reads the selected .txt file and loads its A and R text into the inputs.
  function handleFileUpload(event) {
    var input = event.target;
    var file = input.files && input.files[0];
    if (!file) {
      return;
    }
    var reader = new FileReader();
    reader.onload = function () {
      loadFileContent(String(reader.result));
    };
    reader.onerror = function () {
      showValidationErrors(["Could not read the file \"" + file.name + "\". Please try again."]);
    };
    reader.readAsText(file);
    // Reset the input so the same file can be uploaded again after editing it.
    input.value = "";
  }

  // Applies parsed file content to the inputs and reruns the analysis.
  function loadFileContent(content) {
    var result = global.RelationApp.Parser.parseTextFileContent(content);
    if (!result.ok) {
      invalidateAnalysis();
      showValidationErrors(result.errors);
      return;
    }
    // A file with only R has no A line, so infer A from the pairs.
    var autoDetectBox = document.getElementById("auto-detect-checkbox");
    autoDetectBox.checked = result.baseSetText === "";
    syncAutoDetectUI();
    document.getElementById("base-set-input").value = result.baseSetText;
    document.getElementById("relation-input").value = result.relationText;
    runAnalysis();
  }

  // Loads a selected preset into the base set and relation inputs.
  function handlePresetSelection(presetKey) {
    var preset = PRESET_CASES[presetKey];
    if (!preset) {
      return;
    }
    // Presets always give A explicitly, so switch auto-detect off.
    var autoDetectBox = document.getElementById("auto-detect-checkbox");
    if (autoDetectBox.checked) {
      autoDetectBox.checked = false;
      syncAutoDetectUI();
    }
    document.getElementById("base-set-input").value = preset.baseSet;
    document.getElementById("relation-input").value = preset.relation;
    runAnalysis();
  }

  // Formats a boolean matrix into aligned 0/1 text rows.
  function formatMatrixText(elements, matrix) {
    var width = measureWidestLabel(elements);
    var lines = [];
    lines.push(padLabel("R", width) + " | " + joinPaddedLabels(elements, width));
    lines.push(buildMatrixRule(width, elements.length));
    for (var r = 0; r < elements.length; r++) {
      lines.push(padLabel(elements[r], width) + " | " + formatMatrixRow(matrix[r], width));
    }
    return lines.join("\n");
  }

  // Measures the longest element label, at least 1 character.
  function measureWidestLabel(elements) {
    var width = 1;
    for (var w = 0; w < elements.length; w++) {
      width = Math.max(width, elements[w].length);
    }
    return width;
  }

  // Joins element labels padded to the matrix column width.
  function joinPaddedLabels(elements, width) {
    var labels = [];
    for (var i = 0; i < elements.length; i++) {
      labels.push(padLabel(elements[i], width));
    }
    return labels.join(" ");
  }

  // Builds the dashed separator line under the matrix header.
  function buildMatrixRule(width, columnCount) {
    return new Array(width + 2).join("-") + "+" +
      new Array((width + 1) * columnCount + 2).join("-");
  }

  // Formats one matrix row as padded 0/1 values.
  function formatMatrixRow(row, width) {
    var values = [];
    for (var c = 0; c < row.length; c++) {
      values.push(padLabel(row[c] ? 1 : 0, width));
    }
    return values.join(" ");
  }

  // Right-aligns text within the given width.
  function padLabel(text, width) {
    var padded = String(text);
    while (padded.length < width) {
      padded = " " + padded;
    }
    return padded;
  }

  // Generates the plain-text analysis report and downloads it.
  function exportResultAsTxt() {
    var analysis = state.lastAnalysis;
    if (!analysis) {
      return;
    }
    downloadTextFile("relation_analysis.txt", buildReportLines(analysis).join("\n") + "\n");
  }

  // Downloads text content through a temporary link.
  function downloadTextFile(filename, text) {
    var blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 0);
  }

  // Assembles every report section into one line list.
  function buildReportLines(analysis) {
    var lines = buildReportHeader(analysis);
    lines = lines.concat(buildPropertyLines(analysis));
    lines = lines.concat(buildClosureLines(analysis));
    lines = lines.concat(buildMatrixLines(analysis));
    return lines;
  }

  // Builds the title, input, and verdict lines.
  function buildReportHeader(analysis) {
    var fmt = global.RelationApp.MathEngine.formatPairSet;
    return [
      "CSC510 Discrete Structure, relation properties and closure analyzer",
      "Generated: " + new Date().toLocaleString(),
      "==================================================================",
      "",
      "Base Set A : {" + analysis.elements.join(", ") + "}" +
        (analysis.autoDetected ? " (Auto-detected)" : ""),
      "Relation R : " + fmt(analysis.pairs),
      "",
      "Verdict",
      analysis.verdict,
      "",
      "Property breakdown"
    ];
  }

  // Builds the three property check lines with their counterexamples.
  function buildPropertyLines(analysis) {
    var lines = [];
    lines.push("- Reflexive  : " + (analysis.reflexive.isValid ? "Pass" : "Fail"));
    analysis.reflexive.missingPairs.forEach(function (p) {
      lines.push("    missing " + formatPairText(p));
    });
    lines.push("- Symmetric  : " + (analysis.symmetric.isValid ? "Pass" : "Fail"));
    analysis.symmetric.counterexamples.forEach(function (c) {
      lines.push("    " + formatPairText(c.pair) + " in R but " + formatPairText(c.missing) + " not in R");
    });
    lines.push("- Transitive : " + (analysis.transitive.isValid ? "Pass" : "Fail"));
    analysis.transitive.counterexamples.forEach(function (c) {
      lines.push("    " + formatPairText(c.first) + " and " + formatPairText(c.second) +
        " in R but " + formatPairText(c.missing) + " not in R");
    });
    return lines;
  }

  // Builds the closure pair lists and their added-pair counts.
  function buildClosureLines(analysis) {
    var fmt = global.RelationApp.MathEngine.formatPairSet;
    var sections = [
      ["Reflexive closure", analysis.closures.reflexive],
      ["Symmetric closure", analysis.closures.symmetric],
      ["Transitive closure (Warshall)", analysis.closures.transitive]
    ];
    var lines = ["", "Closures"];
    sections.forEach(function (section) {
      lines.push("- " + section[0] + " : " + fmt(section[1].closurePairs));
      lines.push("    added " + section[1].addedPairs.length + " : " + fmt(section[1].addedPairs));
    });
    return lines;
  }

  // Builds the two matrix text blocks.
  function buildMatrixLines(analysis) {
    return [
      "",
      "Original 0/1 matrix",
      formatMatrixText(analysis.elements, analysis.matrix),
      "",
      "Transitive closure 0/1 matrix (Warshall)",
      formatMatrixText(analysis.elements, analysis.closures.transitive.matrix)
    ];
  }

  // Formats one ordered pair as "(a, b)".
  function formatPairText(pair) {
    return "(" + pair.a + ", " + pair.b + ")";
  }

  // Resets all inputs, active modes, errors, and output views.
  function resetAll() {
    state.lastAnalysis = null;
    setActiveClosureTab("original");
    var manualRadio = document.querySelector('input[name="input-mode"][value="manual"]');
    if (manualRadio) {
      manualRadio.checked = true;
    }
    handleInputModeChange("manual");
    document.getElementById("preset-select").value = "";
    document.getElementById("file-upload").value = "";
    document.getElementById("auto-detect-checkbox").checked = false;
    syncAutoDetectUI();
    document.getElementById("base-set-input").value = "";
    document.getElementById("relation-input").value = "";
    document.getElementById("btn-export").disabled = true;
    clearValidationErrors();
    global.RelationApp.Visualizer.clearResults();
  }

  // Activates a closure tab and redraws the closure section for it.
  function selectClosure(closureKey, shouldMoveFocus) {
    setActiveClosureTab(closureKey);
    if (shouldMoveFocus) {
      document.getElementById("tab-" + closureKey).focus();
    }
    if (state.lastAnalysis) {
      global.RelationApp.Visualizer.renderActiveClosure(state.lastAnalysis, closureKey);
    }
  }

  // Wires a property info button for hover previews and click-to-pin popovers.
  function bindPropertyHelp(button) {
    var help = button.popoverTargetElement;
    help.popover = "manual";
    button.setAttribute("aria-describedby", help.id);
    button.setAttribute("aria-pressed", "false");
    button.addEventListener("pointerenter", function (event) {
      if (event.pointerType === "mouse") {
        help.showPopover({ source: button });
      }
    });
    button.addEventListener("pointerleave", function () {
      if (button.getAttribute("aria-pressed") === "false") {
        help.hidePopover();
      }
    });
    button.addEventListener("click", function (event) {
      // A click on a hover preview pins it instead of toggling it closed.
      event.preventDefault();
      setPinned(button, help, button.getAttribute("aria-pressed") !== "true");
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        setPinned(button, help, false);
      }
    });
  }

  // Shows or hides the popover and syncs the button's pressed state.
  function setPinned(button, help, pinned) {
    button.setAttribute("aria-pressed", String(pinned));
    help.togglePopover({ force: pinned, source: button });
  }

  // Binds every DOM event listener and renders the first analysis.
  function init() {
    document.querySelectorAll(".property-info").forEach(bindPropertyHelp);
    bindNavigationButtons();
    bindActionButtons();
    bindInputInvalidation();
    bindInputModeControls();
    bindClosureTabs();
    syncAutoDetectUI();
    runAnalysis();
  }

  // Binds the screen switching buttons.
  function bindNavigationButtons() {
    document.getElementById("btn-launch-analyzer").addEventListener("click", function () {
      navigateToScreen(true);
    });
    document.getElementById("btn-back-welcome").addEventListener("click", function () {
      navigateToScreen(false);
    });
  }

  // Binds the analyze, reset, and export buttons.
  function bindActionButtons() {
    document.getElementById("btn-analyze").addEventListener("click", runAnalysis);
    document.getElementById("btn-reset").addEventListener("click", resetAll);
    document.getElementById("btn-export").addEventListener("click", exportResultAsTxt);
  }

  // Binds the input listeners that invalidate the current result.
  function bindInputInvalidation() {
    document.getElementById("base-set-input").addEventListener("input", invalidateAnalysis);
    document.getElementById("relation-input").addEventListener("input", invalidateAnalysis);
    document.getElementById("auto-detect-checkbox").addEventListener("change", invalidateAnalysis);
  }

  // Binds the input mode radios, auto-detect, preset drop-down, and file upload.
  function bindInputModeControls() {
    var modeRadios = document.querySelectorAll('input[name="input-mode"]');
    for (var i = 0; i < modeRadios.length; i++) {
      modeRadios[i].addEventListener("change", function (event) {
        handleInputModeChange(event.target.value);
      });
    }
    document.getElementById("auto-detect-checkbox").addEventListener("change", syncAutoDetectUI);
    document.getElementById("preset-select").addEventListener("change", function (event) {
      handlePresetSelection(event.target.value);
    });
    document.getElementById("file-upload").addEventListener("change", handleFileUpload);
  }

  // Binds closure tab clicks and the arrow, Home, and End keys.
  function bindClosureTabs() {
    var tabs = document.querySelectorAll("#closure-tabs .tab-btn");
    for (var t = 0; t < tabs.length; t++) {
      bindClosureTab(tabs[t]);
    }
  }

  // Binds one closure tab button.
  function bindClosureTab(tab) {
    tab.addEventListener("click", function (event) {
      selectClosure(event.currentTarget.getAttribute("data-closure"), false);
    });
    tab.addEventListener("keydown", function (event) {
      handleClosureTabKey(event);
    });
  }

  // Moves the closure selection when a navigation key is pressed.
  function handleClosureTabKey(event) {
    var current = CLOSURE_ORDER.indexOf(event.currentTarget.getAttribute("data-closure"));
    var next = findNextClosureIndex(event.key, current);
    if (next !== -1) {
      event.preventDefault();
      selectClosure(CLOSURE_ORDER[next], true);
    }
  }

  // Maps a key press to the next closure tab index, wrapping around.
  function findNextClosureIndex(key, current) {
    if (key === "ArrowRight") {
      return (current + 1) % CLOSURE_ORDER.length;
    }
    if (key === "ArrowLeft") {
      return (current - 1 + CLOSURE_ORDER.length) % CLOSURE_ORDER.length;
    }
    if (key === "Home") {
      return 0;
    }
    if (key === "End") {
      return CLOSURE_ORDER.length - 1;
    }
    return -1;
  }

  document.addEventListener("DOMContentLoaded", init);

  // Exported keys are the shared module contract.
  global.RelationApp.App = {
    runAnalysis: runAnalysis,
    resetAll: resetAll,
    PRESET_CASES: PRESET_CASES
  };
})(window);
