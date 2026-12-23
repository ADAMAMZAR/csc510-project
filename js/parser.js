// Input parser and validator for the base set, the relation, and uploaded .txt files.
// Module: window.RelationApp.Parser
(function (global) {
  "use strict";

  global.RelationApp = global.RelationApp || {};

  // Matches valid single-token elements: numbers or identifiers without spaces.
  var VALID_TOKEN_REGEX = /^[A-Za-z0-9_.-]+$/;

  // Unwraps optional outer curly braces and verifies brace integrity.
  function unwrapBraces(rawText, fieldLabel) {
    var trimmed = String(rawText || "").trim();
    if (trimmed.length === 0) {
      return { ok: false, inner: "", error: fieldLabel + " cannot be empty." };
    }
    var firstBrace = trimmed.indexOf("{");
    var lastBrace = trimmed.lastIndexOf("}");
    if (firstBrace === -1 && lastBrace === -1) {
      return { ok: true, inner: trimmed, error: null };
    }
    var error = describeBraceProblem(trimmed, firstBrace, lastBrace, fieldLabel);
    if (error) {
      return { ok: false, inner: "", error: error };
    }
    return { ok: true, inner: trimmed.slice(firstBrace + 1, lastBrace).trim(), error: null };
  }

  // Returns the reason the braces are malformed, or null when they are fine.
  function describeBraceProblem(trimmed, firstBrace, lastBrace, fieldLabel) {
    if (firstBrace === -1 || lastBrace === -1 || lastBrace < firstBrace) {
      return "Malformed curly braces in " + fieldLabel + ". Ensure '{' and '}' are properly paired.";
    }
    var beforeOuter = trimmed.slice(0, firstBrace).trim();
    var afterOuter = trimmed.slice(lastBrace + 1).trim();
    if (beforeOuter.length > 0 || afterOuter.length > 0) {
      return "Unexpected text outside curly braces in " + fieldLabel + ".";
    }
    var inner = trimmed.slice(firstBrace + 1, lastBrace).trim();
    if (inner.indexOf("{") !== -1 || inner.indexOf("}") !== -1) {
      return "Nested or extra curly braces detected inside " + fieldLabel + ".";
    }
    if (inner.length === 0) {
      return fieldLabel + " cannot be empty ({}).";
    }
    return null;
  }

  // Sorts numerically when all tokens are numbers, otherwise lexicographically.
  function sortElementsNaturally(tokens) {
    var copy = tokens.slice();
    var allNumeric = copy.every(function (token) {
      return token !== "" && !isNaN(Number(token));
    });
    copy.sort(function (a, b) {
      if (allNumeric) {
        return Number(a) - Number(b);
      }
      return a.localeCompare(b);
    });
    return copy;
  }

  // Parses Base Set A from text, collapsing duplicates in insertion order.
  function parseBaseSet(rawInput) {
    var braceResult = unwrapBraces(rawInput, "Base Set A");
    if (!braceResult.ok) {
      return { ok: false, elements: [], errors: [braceResult.error] };
    }
    if (braceResult.inner.indexOf("(") !== -1 || braceResult.inner.indexOf(")") !== -1) {
      return {
        ok: false,
        elements: [],
        errors: ["Base Set A should contain single elements (e.g., {1, 2, 3}), not ordered pairs."]
      };
    }
    var collected = collectElements(braceResult.inner, "Base Set A");
    return {
      ok: collected.errors.length === 0,
      elements: collected.elements,
      errors: collected.errors
    };
  }

  // Splits comma-separated tokens, keeping first occurrences and collecting errors.
  function collectElements(inner, fieldLabel) {
    var seen = Object.create(null);
    var elements = [];
    var errors = [];
    var rawTokens = inner.split(",");
    for (var i = 0; i < rawTokens.length; i++) {
      var token = rawTokens[i].trim();
      var error = describeTokenProblem(token, fieldLabel);
      if (error) {
        errors.push(error);
      } else if (!seen[token]) {
        seen[token] = true;
        elements.push(token);
      }
    }
    if (elements.length === 0 && errors.length === 0) {
      errors.push(fieldLabel + " cannot be empty.");
    }
    return { elements: elements, errors: errors };
  }

  // Returns the reason a token is invalid, or null when it is usable.
  function describeTokenProblem(token, fieldLabel) {
    if (token.length === 0) {
      return fieldLabel + " contains an empty element (check for extra or trailing commas).";
    }
    if (!VALID_TOKEN_REGEX.test(token)) {
      return "Invalid element '" + token + "' in " + fieldLabel +
        ". Use single-token numbers or identifiers without spaces.";
    }
    return null;
  }

  // Parses Relation R from text like "{(1, 1), (1, 2)}", ignoring duplicate pairs.
  function parseRelation(rawInput) {
    var braceResult = unwrapBraces(rawInput, "Relation R");
    if (!braceResult.ok) {
      return { ok: false, pairs: [], errors: [braceResult.error] };
    }
    var scan = parsePairList(braceResult.inner);
    if (scan.errors.length === 0 && scan.pairs.length === 0) {
      scan.errors.push("Relation R cannot be empty. Provide at least one ordered pair.");
    }
    return { ok: scan.errors.length === 0, pairs: scan.pairs, errors: scan.errors };
  }

  // Scans relation text character by character, collecting pairs and errors.
  function parsePairList(inner) {
    var scan = {
      pairs: [],
      seenKeys: Object.create(null),
      errors: [],
      stop: false,
      inTuple: false,
      expectComma: false,
      content: "",
      tupleIndex: 0
    };
    for (var i = 0; i < inner.length && !scan.stop; i++) {
      readPairCharacter(scan, inner.charAt(i), i);
    }
    finishPairScan(scan);
    return scan;
  }

  // Routes one character to the inside-tuple or between-pairs reader.
  function readPairCharacter(scan, ch, position) {
    if (scan.inTuple) {
      readTupleCharacter(scan, ch);
    } else {
      readSeparatorCharacter(scan, ch, position);
    }
  }

  // Handles a character between ordered pairs.
  function readSeparatorCharacter(scan, ch, position) {
    if (/\s/.test(ch)) {
      return;
    }
    if (scan.expectComma) {
      readAfterPairCharacter(scan, ch, position);
      return;
    }
    if (ch === "(") {
      scan.inTuple = true;
      scan.content = "";
      scan.tupleIndex += 1;
      return;
    }
    scan.stop = true;
    scan.errors.push(describeSeparatorProblem(ch));
  }

  // Handles the character that follows a closing parenthesis.
  function readAfterPairCharacter(scan, ch, position) {
    if (ch === ",") {
      scan.expectComma = false;
      return;
    }
    scan.stop = true;
    scan.errors.push("Missing comma between ordered pairs near character position " + (position + 1) + ".");
  }

  // Builds the error for an invalid character between ordered pairs.
  function describeSeparatorProblem(ch) {
    if (ch === ")") {
      return "Unexpected closing parenthesis ')' outside an ordered pair.";
    }
    if (ch === ",") {
      return "Unexpected comma ',' before an ordered pair (check for leading or double commas).";
    }
    return "Unexpected token '" + ch + "' in Relation R. Every entry must be an ordered pair like (a, b).";
  }

  // Handles a character inside an ordered pair.
  function readTupleCharacter(scan, ch) {
    if (ch === "(") {
      scan.stop = true;
      scan.errors.push("Nested opening parenthesis '(' inside ordered pair #" + scan.tupleIndex + ".");
      return;
    }
    if (ch === ")") {
      scan.inTuple = false;
      scan.expectComma = true;
      validateTuple(scan);
      return;
    }
    scan.content += ch;
  }

  // Validates finished tuple content and records the pair when it is well formed.
  function validateTuple(scan) {
    var content = scan.content;
    var parts = content.split(",");
    if (parts.length !== 2) {
      scan.errors.push("Ordered pair #" + scan.tupleIndex + " '(" + content.trim() +
        ")' must contain exactly 2 elements separated by a comma.");
      return;
    }
    var first = parts[0].trim();
    var second = parts[1].trim();
    if (first.length === 0 || second.length === 0) {
      scan.errors.push("Ordered pair #" + scan.tupleIndex +
        " '(" + content.trim() + ")' contains an empty element.");
      return;
    }
    if (!VALID_TOKEN_REGEX.test(first) || !VALID_TOKEN_REGEX.test(second)) {
      scan.errors.push("Ordered pair #" + scan.tupleIndex + " '(" + first + ", " + second +
        ")' contains invalid characters or spaces inside a token.");
      return;
    }
    addPairOnce(scan, first, second);
  }

  // Records a pair unless the same pair was already recorded.
  function addPairOnce(scan, first, second) {
    var key = JSON.stringify([first, second]);
    if (!scan.seenKeys[key]) {
      scan.seenKeys[key] = true;
      scan.pairs.push({ a: first, b: second });
    }
  }

  // Adds the final error for text that ended mid-tuple or with a trailing comma.
  function finishPairScan(scan) {
    if (scan.inTuple) {
      scan.errors.push("Unclosed parenthesis '(' in ordered pair #" + scan.tupleIndex + ".");
    } else if (scan.errors.length === 0 && !scan.expectComma) {
      scan.errors.push("Relation R has a trailing comma after the last ordered pair.");
    }
  }

  // Cross-validates A and R together, deriving A from R when auto-detect is on.
  function parseAndValidate(baseSetRaw, relationRaw, isAutoDetect) {
    var relationResult = parseRelation(relationRaw);
    var errors = relationResult.errors.slice();
    var elements = [];
    if (isAutoDetect) {
      if (relationResult.ok) {
        elements = sortElementsNaturally(inferElements(relationResult.pairs));
      }
    } else {
      var base = validateBaseSet(baseSetRaw, relationResult);
      errors = errors.concat(base.errors);
      elements = base.elements;
    }
    return {
      ok: errors.length === 0,
      elements: errors.length === 0 ? elements : [],
      pairs: errors.length === 0 ? relationResult.pairs : [],
      errors: errors,
      autoDetected: Boolean(isAutoDetect)
    };
  }

  // Validates the base set text and checks every pair against it.
  function validateBaseSet(baseSetRaw, relationResult) {
    var baseResult = parseBaseSet(baseSetRaw);
    if (!baseResult.ok) {
      return { elements: [], errors: baseResult.errors };
    }
    var errors = relationResult.ok
      ? findPairsOutsideBase(baseResult.elements, relationResult.pairs)
      : [];
    return { elements: baseResult.elements, errors: errors };
  }

  // Lists every pair element that is missing from the base set.
  function findPairsOutsideBase(elements, pairs) {
    var allowed = Object.create(null);
    for (var i = 0; i < elements.length; i++) {
      allowed[elements[i]] = true;
    }
    var errors = [];
    for (var j = 0; j < pairs.length; j++) {
      if (!allowed[pairs[j].a]) {
        errors.push(describeOutsideElement(pairs[j], pairs[j].a));
      }
      if (!allowed[pairs[j].b]) {
        errors.push(describeOutsideElement(pairs[j], pairs[j].b));
      }
    }
    return errors;
  }

  // Builds the error for a pair element outside the base set.
  function describeOutsideElement(pair, element) {
    return "Pair (" + pair.a + ", " + pair.b + ") references '" + element +
      "', which is not in Base Set A.";
  }

  // Collects the distinct elements used by the pairs, in first-seen order.
  function inferElements(pairs) {
    var seen = Object.create(null);
    var elements = [];
    for (var i = 0; i < pairs.length; i++) {
      addElementOnce(seen, elements, pairs[i].a);
      addElementOnce(seen, elements, pairs[i].b);
    }
    return elements;
  }

  // Adds an element unless it was already collected.
  function addElementOnce(seen, elements, element) {
    if (!seen[element]) {
      seen[element] = true;
      elements.push(element);
    }
  }

  // Parses uploaded .txt content into base set and relation text sections.
  function parseTextFileContent(rawText) {
    var lines = listContentLines(rawText);
    if (lines.length === 0) {
      return {
        ok: false,
        baseSetText: "",
        relationText: "",
        errors: ["The uploaded .txt file is empty or contains only comments."]
      };
    }
    var sections = hasSectionLabels(lines) ? readLabeledSections(lines) : readPlainSections(lines);
    return {
      ok: true,
      baseSetText: sections.baseSetText.trim(),
      relationText: sections.relationText.trim(),
      errors: []
    };
  }

  // Drops blank lines and '#' or '//' comment lines.
  function listContentLines(rawText) {
    var lines = String(rawText || "").split(/\r?\n/);
    var cleaned = [];
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i].trim();
      if (line.length > 0 && line.indexOf("#") !== 0 && line.indexOf("//") !== 0) {
        cleaned.push(line);
      }
    }
    return cleaned;
  }

  // True when any line starts with an A or R label.
  function hasSectionLabels(lines) {
    return lines.some(function (line) {
      return /^(A|BASE\s*SET|R|RELATION)\s*[:=]/i.test(line);
    });
  }

  // Reads "A = ..." and "R = ..." labels, continuing multi-line sections.
  function readLabeledSections(lines) {
    var sections = { baseSetText: "", relationText: "", active: null };
    for (var i = 0; i < lines.length; i++) {
      appendLabeledLine(sections, lines[i]);
    }
    return sections;
  }

  // Appends one line to the labeled section it belongs to.
  function appendLabeledLine(sections, line) {
    var baseMatch = line.match(/^(?:A|BASE\s*SET)\s*[:=]\s*(.*)$/i);
    var relMatch = line.match(/^(?:R|RELATION)\s*[:=]\s*(.*)$/i);
    if (baseMatch) {
      sections.active = "A";
      sections.baseSetText += baseMatch[1].trim();
    } else if (relMatch) {
      sections.active = "R";
      sections.relationText += relMatch[1].trim();
    } else if (sections.active === "A") {
      sections.baseSetText += " " + line;
    } else if (sections.active === "R") {
      sections.relationText += " " + line;
    }
  }

  // Reads the unlabeled format: the first line is A, the rest is R.
  function readPlainSections(lines) {
    if (lines.length >= 2) {
      return { baseSetText: lines[0], relationText: lines.slice(1).join(" ") };
    }
    return { baseSetText: "", relationText: lines[0] };
  }

  // Exported keys are the shared module contract.
  global.RelationApp.Parser = {
    parseBaseSet: parseBaseSet,
    parseRelation: parseRelation,
    parseAndValidate: parseAndValidate,
    parseTextFileContent: parseTextFileContent
  };
})(window);
