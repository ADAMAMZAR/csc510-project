/**
 * ============================================================================
 * OWNER       : Member 5 — App Controller, Presets & File I/O
 * FILE        : js/app.js
 * MODULE      : window.RelationApp.App
 * DESCRIPTION : Main controller coordinating UI navigation, input modes,
 *               preset cases, .txt file upload, the Parser -> MathEngine ->
 *               Visualizer pipeline, closure tabs, reset, and .txt export.
 *
 * DEPENDENCIES:
 *   - window.RelationApp.Parser      (Member 2)
 *   - window.RelationApp.MathEngine  (Member 3)
 *   - window.RelationApp.Visualizer  (Member 4)
 *   - DOM IDs in index.html          (Member 1)
 *
 * EXPORTS:
 *   - runAnalysis()
 *   - resetAll()
 *   - PRESET_CASES
 *
 * MEMBER 5 CHECKLIST:
 * [x] 1. Complete PRESET_CASES (all 5 test cases matching Member 1's #preset-select options).
 * [x] 2. Implement validation error UI helpers (setInputsInvalidState, show/clearValidationErrors).
 * [x] 3. Implement handleInputModeChange(), syncAutoDetectUI(), and setActiveClosureTab().
 * [x] 4. Implement runAnalysis() to connect Parser -> MathEngine -> Visualizer.
 * [x] 5. Implement handleFileUpload() (FileReader) and handlePresetSelection().
 * [x] 6. Implement formatMatrixText() and exportResultAsTxt() (Blob download).
 * [x] 7. Implement resetAll() and finish wiring all event listeners in init()
 *        (including ArrowLeft/ArrowRight/Home/End keyboard navigation on closure tabs).
 * ============================================================================
 */

(function (global) {
  "use strict";

  global.RelationApp = global.RelationApp || {};

  /**
   * Built-in preset test cases covering equivalence, non-symmetric,
   * Warshall transitive closure, isolated base-set element, and invalid pair checks.
   * Keys match the <option value="..."> entries in #preset-select.
   * @type {Object.<string, {baseSet: string, relation: string}>}
   */
  var PRESET_CASES = {
    // 1. Sample from the assignment: reflexive, symmetric and transitive (equivalence).
    equivalence: {
      baseSet: "{1, 2, 3, 4}",
      relation: "{(1, 1), (1, 2), (2, 1), (2, 2), (3, 3), (4, 4)}"
    },
    // 2. "Less than or equal" on {1, 2, 3}: reflexive and transitive, NOT symmetric.
    partial_nonsymmetric: {
      baseSet: "{1, 2, 3}",
      relation: "{(1, 1), (1, 2), (1, 3), (2, 2), (2, 3), (3, 3)}"
    },
    // 3. Chain 1 -> 2 -> 3: not transitive; Warshall's algorithm adds (1, 3).
    nontransitive_chain: {
      baseSet: "{1, 2, 3}",
      relation: "{(1, 2), (2, 3)}"
    },
    // 4. Same R as the sample, but A also contains 5: (5, 5) is missing, so NOT reflexive.
    missing_element_base: {
      baseSet: "{1, 2, 3, 4, 5}",
      relation: "{(1, 1), (1, 2), (2, 1), (2, 2), (3, 3), (4, 4)}"
    },
    // 5. Invalid input: 5 appears in R but is not in A, so the Parser must reject it.
    invalid_outside_base: {
      baseSet: "{1, 2, 3}",
      relation: "{(1, 2), (2, 5)}"
    }
  };

  /** Closure tab keys in on-screen order (used for keyboard navigation). */
  var CLOSURE_ORDER = ["original", "reflexive", "symmetric", "transitive"];

  /**
   * Central UI state for the active session.
   */
  var state = {
    activeClosure: "original",
    lastAnalysis: null
  };

  /**
   * Switches between the Welcome screen and the Main Analyzer workspace.
   * Starter navigation is wired so the app can switch screens immediately.
   *
   * @param {boolean} showWorkspace - True to show workspace, false for welcome screen.
   */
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

    // Accessibility: move keyboard focus to the heading of the screen just shown,
    // so screen-reader and keyboard users start in the right place.
    var heading = document.getElementById(showWorkspace ? "input-panel-heading" : "welcome-title");
    if (heading) {
      heading.focus({ preventScroll: true });
    }
    global.scrollTo(0, 0);
  }

  /**
   * Updates aria-invalid state on the Base Set A and Relation R form controls.
   *
   * @param {boolean} isInvalid - Whether validation failed.
   */
  function setInputsInvalidState(isInvalid) {
    var baseSetInput = document.getElementById("base-set-input");
    var relationInput = document.getElementById("relation-input");
    var controls = [relationInput];

    // Base Set A only counts when the user can type in it (auto-detect off).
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

  /**
   * Displays structured validation errors in the input panel error box.
   *
   * @param {string[]} errors - List of human-readable error strings.
   */
  function showValidationErrors(errors) {
    var box = document.getElementById("validation-error-box");
    var list = document.getElementById("validation-error-list");
    if (!box || !list) {
      return;
    }
    // One <li> per error. textContent keeps user input from being read as HTML.
    while (list.firstChild) {
      list.removeChild(list.firstChild);
    }
    for (var i = 0; i < errors.length; i++) {
      var li = document.createElement("li");
      li.textContent = errors[i];
      list.appendChild(li);
    }
    setInputsInvalidState(true);
    box.classList.remove("is-hidden");
  }

  /**
   * Hides and clears the validation error alert box.
   */
  function clearValidationErrors() {
    var box = document.getElementById("validation-error-box");
    var list = document.getElementById("validation-error-list");
    if (list) {
      while (list.firstChild) {
        list.removeChild(list.firstChild);
      }
    }
    setInputsInvalidState(false);
    if (box) {
      box.classList.add("is-hidden");
    }
  }

  /**
   * Updates conditional panels ("Upload .txt File" / "Preset Test Cases")
   * when the input mode radio button changes.
   *
   * @param {string} mode - Selected mode ("manual" | "file" | "preset").
   */
  function handleInputModeChange(mode) {
    // Show only the panel that belongs to the chosen mode. Manual mode shows neither.
    document.getElementById("file-panel").classList.toggle("is-hidden", mode !== "file");
    document.getElementById("preset-panel").classList.toggle("is-hidden", mode !== "preset");
  }

  /**
   * Toggles Base Set A input availability and displays a mathematical warning
   * when "Auto-detect base set from relation pairs" is enabled.
   */
  function syncAutoDetectUI() {
    var autoDetect = document.getElementById("auto-detect-checkbox").checked;
    var baseSetInput = document.getElementById("base-set-input");

    // When A is inferred from R, typing a set would be ignored, so disable the box.
    baseSetInput.disabled = autoDetect;
    if (autoDetect) {
      baseSetInput.removeAttribute("aria-invalid");
    }

    // Warn that elements with no pairs (e.g. 5 in A = {1..5}) cannot be detected.
    document.getElementById("auto-detect-warning").classList.toggle("is-hidden", !autoDetect);
  }

  /**
   * Updates the active closure tab button styling, roving tabindex, and ARIA attributes.
   *
   * @param {string} closureKey - Selected closure key.
   */
  function setActiveClosureTab(closureKey) {
    state.activeClosure = closureKey;

    var tabs = document.querySelectorAll("#closure-tabs .tab-btn");
    for (var i = 0; i < tabs.length; i++) {
      var isActive = tabs[i].getAttribute("data-closure") === closureKey;
      tabs[i].classList.toggle("is-active", isActive);
      tabs[i].setAttribute("aria-selected", isActive ? "true" : "false");
      // Roving tabindex: only the active tab is reachable with Tab; arrows move between tabs.
      tabs[i].setAttribute("tabindex", isActive ? "0" : "-1");
      if (isActive) {
        document.getElementById("closure-tabpanel").setAttribute("aria-labelledby", tabs[i].id);
      }
    }
  }

  /**
   * Executes the full parse -> math analysis -> visualization pipeline.
   */
  function runAnalysis() {
    var Parser = global.RelationApp.Parser;
    var MathEngine = global.RelationApp.MathEngine;
    var Visualizer = global.RelationApp.Visualizer;

    clearValidationErrors();

    var baseSetRaw = document.getElementById("base-set-input").value;
    var relationRaw = document.getElementById("relation-input").value;
    var autoDetect = document.getElementById("auto-detect-checkbox").checked;

    // Step 1 - PARSE: turn the text into elements and pairs, or a list of errors.
    var parsed = Parser.parseAndValidate(baseSetRaw, relationRaw, autoDetect);

    if (!parsed.ok) {
      state.lastAnalysis = null;
      document.getElementById("btn-export").disabled = true;
      Visualizer.clearResults();
      showValidationErrors(parsed.errors);
      return;
    }

    var elements = parsed.elements;
    var pairs = parsed.pairs;

    // Step 2 - CHECK the three properties (each returns isValid + counterexamples).
    var reflexive = MathEngine.checkReflexive(elements, pairs);
    var symmetric = MathEngine.checkSymmetric(pairs);
    var transitive = MathEngine.checkTransitive(pairs);

    // Step 3 - BUILD the closures and the 0/1 matrix, then store everything in one object.
    state.lastAnalysis = {
      elements: elements,
      pairs: pairs,
      autoDetected: parsed.autoDetected,
      reflexive: reflexive,
      symmetric: symmetric,
      transitive: transitive,
      verdict: MathEngine.formatVerdict(reflexive, symmetric, transitive),
      matrix: MathEngine.buildAdjacencyMatrix(elements, pairs),
      closures: {
        reflexive: MathEngine.getReflexiveClosure(elements, pairs),
        symmetric: MathEngine.getSymmetricClosure(pairs),
        transitive: MathEngine.getTransitiveClosure(elements, pairs)   // Warshall's algorithm
      }
    };

    // Step 4 - DISPLAY the results and allow exporting them.
    document.getElementById("btn-export").disabled = false;
    Visualizer.renderAnalysis(state.lastAnalysis, state.activeClosure);
  }

  /**
   * Reads a selected .txt file using FileReader, populates inputs, and runs parsing.
   *
   * @param {Event} event - Change event from the file input element.
   */
  function handleFileUpload(event) {
    var input = event.target;
    var file = input.files && input.files[0];
    if (!file) {
      return;
    }

    var reader = new FileReader();

    reader.onload = function () {
      var result = global.RelationApp.Parser.parseTextFileContent(String(reader.result));

      if (!result.ok) {
        state.lastAnalysis = null;
        document.getElementById("btn-export").disabled = true;
        global.RelationApp.Visualizer.clearResults();
        showValidationErrors(result.errors);
        return;
      }

      // A file with only R (no A line): infer A from the pairs, with the usual warning.
      var autoDetectBox = document.getElementById("auto-detect-checkbox");
      autoDetectBox.checked = result.baseSetText === "";
      syncAutoDetectUI();

      document.getElementById("base-set-input").value = result.baseSetText;
      document.getElementById("relation-input").value = result.relationText;
      runAnalysis();
    };

    reader.onerror = function () {
      showValidationErrors(["Could not read the file \"" + file.name + "\". Please try again."]);
    };

    reader.readAsText(file);
    input.value = "";   // allow uploading the same file again after editing it
  }

  /**
   * Loads a selected preset into Base Set A and Relation R inputs.
   *
   * @param {string} presetKey - Key in PRESET_CASES.
   */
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

  /**
   * Formats a boolean matrix into printable 0/1 text rows for the .txt export.
   *
   * @param {string[]} elements - Base Set A elements.
   * @param {boolean[][]} matrix - Boolean adjacency matrix.
   * @returns {string} Formatted text table.
   */
  function formatMatrixText(elements, matrix) {
    // Every column is as wide as the longest label (at least 1 character).
    var width = 1;
    for (var w = 0; w < elements.length; w++) {
      width = Math.max(width, elements[w].length);
    }

    function pad(text) {
      var s = String(text);
      while (s.length < width) {
        s = " " + s;
      }
      return s;
    }

    var lines = [];
    lines.push(pad("R") + " | " + elements.map(pad).join(" "));
    lines.push(new Array(width + 2).join("-") + "+" + new Array((width + 1) * elements.length + 2).join("-"));
    for (var r = 0; r < elements.length; r++) {
      var row = [];
      for (var c = 0; c < elements.length; c++) {
        row.push(pad(matrix[r][c] ? 1 : 0));
      }
      lines.push(pad(elements[r]) + " | " + row.join(" "));
    }
    return lines.join("\n");
  }

  /**
   * Generates a plain-text analysis report and downloads it as relation_analysis.txt.
   */
  function exportResultAsTxt() {
    var a = state.lastAnalysis;
    if (!a) {
      return;
    }
    var fmt = global.RelationApp.MathEngine.formatPairSet;

    function pairText(p) {
      return "(" + p.a + ", " + p.b + ")";
    }

    var lines = [
      "CSC510 Discrete Structure - Relation Properties & Closure Analyzer",
      "Generated: " + new Date().toLocaleString(),
      "==================================================================",
      "",
      "Base Set A : {" + a.elements.join(", ") + "}" + (a.autoDetected ? " (Auto-detected)" : ""),
      "Relation R : " + fmt(a.pairs),
      "",
      "VERDICT",
      a.verdict,
      "",
      "PROPERTY BREAKDOWN"
    ];

    // Reflexive
    lines.push("- Reflexive  : " + (a.reflexive.isValid ? "PASS" : "FAIL"));
    a.reflexive.missingPairs.forEach(function (p) {
      lines.push("    missing " + pairText(p));
    });
    // Symmetric
    lines.push("- Symmetric  : " + (a.symmetric.isValid ? "PASS" : "FAIL"));
    a.symmetric.counterexamples.forEach(function (c) {
      lines.push("    " + pairText(c.pair) + " in R but " + pairText(c.missing) + " not in R");
    });
    // Transitive
    lines.push("- Transitive : " + (a.transitive.isValid ? "PASS" : "FAIL"));
    a.transitive.counterexamples.forEach(function (c) {
      lines.push("    " + pairText(c.first) + " and " + pairText(c.second) +
        " in R but " + pairText(c.missing) + " not in R");
    });

    // Closures
    lines.push("", "CLOSURES");
    [["Reflexive closure", a.closures.reflexive],
      ["Symmetric closure", a.closures.symmetric],
      ["Transitive closure (Warshall)", a.closures.transitive]].forEach(function (item) {
      lines.push("- " + item[0] + " : " + fmt(item[1].closurePairs));
      lines.push("    added " + item[1].addedPairs.length + " : " + fmt(item[1].addedPairs));
    });

    // Matrices
    lines.push("", "ORIGINAL 0/1 MATRIX", formatMatrixText(a.elements, a.matrix));
    lines.push("", "TRANSITIVE CLOSURE 0/1 MATRIX (WARSHALL)", formatMatrixText(a.elements, a.closures.transitive.matrix));

    // Download: wrap the text in a Blob and click a temporary link.
    var blob = new Blob([lines.join("\n") + "\n"], { type: "text/plain;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = "relation_analysis.txt";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 0);
  }

  /**
   * Resets all inputs, active modes, errors, and output views cleanly.
   */
  function resetAll() {
    state.lastAnalysis = null;
    setActiveClosureTab("original");

    // Back to Manual Input mode.
    var manualRadio = document.querySelector('input[name="input-mode"][value="manual"]');
    if (manualRadio) {
      manualRadio.checked = true;
    }
    handleInputModeChange("manual");
    document.getElementById("preset-select").value = "";
    document.getElementById("file-upload").value = "";

    // Auto-detect off, empty inputs, nothing to export.
    document.getElementById("auto-detect-checkbox").checked = false;
    syncAutoDetectUI();
    document.getElementById("base-set-input").value = "";
    document.getElementById("relation-input").value = "";
    document.getElementById("btn-export").disabled = true;

    clearValidationErrors();
    global.RelationApp.Visualizer.clearResults();
  }

  /**
   * Activates a closure tab and redraws the closure section for it.
   *
   * @param {string} closureKey - Closure key to show.
   * @param {boolean} moveFocus - True when triggered from the keyboard.
   */
  function selectClosure(closureKey, moveFocus) {
    setActiveClosureTab(closureKey);
    if (moveFocus) {
      document.getElementById("tab-" + closureKey).focus();
    }
    if (state.lastAnalysis) {
      global.RelationApp.Visualizer.renderActiveClosure(state.lastAnalysis, closureKey);
    }
  }

  function bindPropertyHelp(button) {
    var help = button.popoverTargetElement;
    help.popover = "manual";
    button.setAttribute("aria-describedby", help.id);
    button.setAttribute("aria-pressed", "false");

    function setPinned(pinned) {
      button.setAttribute("aria-pressed", String(pinned));
      help.togglePopover({ force: pinned, source: button });
    }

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
      setPinned(button.getAttribute("aria-pressed") !== "true");
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") setPinned(false);
    });
  }

  /**
   * Binds all DOM event listeners once the document is ready.
   */
  function init() {
    document.querySelectorAll(".property-info").forEach(bindPropertyHelp);
    // Screen navigation
    document.getElementById("btn-launch-analyzer").addEventListener("click", function () {
      navigateToScreen(true);
    });
    document.getElementById("btn-back-welcome").addEventListener("click", function () {
      navigateToScreen(false);
    });

    // Main action buttons
    document.getElementById("btn-analyze").addEventListener("click", runAnalysis);
    document.getElementById("btn-reset").addEventListener("click", resetAll);
    document.getElementById("btn-export").addEventListener("click", exportResultAsTxt);

    // Editing a relation invalidates the displayed result and its export.
    function invalidateAnalysis() {
      state.lastAnalysis = null;
      document.getElementById("btn-export").disabled = true;
      global.RelationApp.Visualizer.clearResults();
      clearValidationErrors();
    }
    document.getElementById("base-set-input").addEventListener("input", invalidateAnalysis);
    document.getElementById("relation-input").addEventListener("input", invalidateAnalysis);
    document.getElementById("auto-detect-checkbox").addEventListener("change", invalidateAnalysis);

    // 1. Input mode radio buttons (Manual / Upload .txt / Preset)
    var modeRadios = document.querySelectorAll('input[name="input-mode"]');
    for (var i = 0; i < modeRadios.length; i++) {
      modeRadios[i].addEventListener("change", function (event) {
        handleInputModeChange(event.target.value);
      });
    }

    // 2. Auto-detect checkbox
    document.getElementById("auto-detect-checkbox").addEventListener("change", syncAutoDetectUI);

    // 3. Preset drop-down
    document.getElementById("preset-select").addEventListener("change", function (event) {
      handlePresetSelection(event.target.value);
    });

    // 4. .txt file upload
    document.getElementById("file-upload").addEventListener("change", handleFileUpload);

    // 5. Closure tabs: mouse click, plus ArrowLeft / ArrowRight / Home / End on the keyboard.
    var tabs = document.querySelectorAll("#closure-tabs .tab-btn");
    for (var t = 0; t < tabs.length; t++) {
      tabs[t].addEventListener("click", function (event) {
        selectClosure(event.currentTarget.getAttribute("data-closure"), false);
      });

      tabs[t].addEventListener("keydown", function (event) {
        var current = CLOSURE_ORDER.indexOf(event.currentTarget.getAttribute("data-closure"));
        var next = -1;
        if (event.key === "ArrowRight") {
          next = (current + 1) % CLOSURE_ORDER.length;                          // wrap to first
        } else if (event.key === "ArrowLeft") {
          next = (current - 1 + CLOSURE_ORDER.length) % CLOSURE_ORDER.length;   // wrap to last
        } else if (event.key === "Home") {
          next = 0;
        } else if (event.key === "End") {
          next = CLOSURE_ORDER.length - 1;
        }
        if (next !== -1) {
          event.preventDefault();
          selectClosure(CLOSURE_ORDER[next], true);
        }
      });
    }

    syncAutoDetectUI();
    runAnalysis();
  }

  document.addEventListener("DOMContentLoaded", init);

  // Shared Module Export Contract (Do not rename keys)
  global.RelationApp.App = {
    runAnalysis: runAnalysis,
    resetAll: resetAll,
    PRESET_CASES: PRESET_CASES
  };
})(window);
