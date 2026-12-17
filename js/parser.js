/**
 * Input parser and validator for Base Set A, Relation R, and uploaded .txt files.
 * Module: window.RelationApp.Parser
 */

(function (global) {
  "use strict";

  global.RelationApp = global.RelationApp || {};

  /**
   * Matches valid single-token elements (numbers or identifiers without spaces).
   * @type {RegExp}
   */
  var VALID_TOKEN_REGEX = /^[A-Za-z0-9_.-]+$/;

  /**
   * Unwraps optional outer curly braces `{ ... }` and verifies brace integrity.
   *
   * @param {string} rawText - Raw user input string.
   * @param {string} fieldLabel - Display label used in error messages (e.g. "Base Set A").
   * @returns {{ ok: boolean, inner: string, error: (string|null) }} Result object.
   */
  function unwrapBraces(rawText, fieldLabel) {
    var trimmed = String(rawText || "").trim();

    if (trimmed.length === 0) {
      return {
        ok: false,
        inner: "",
        error: fieldLabel + " cannot be empty."
      };
    }

    var firstBrace = trimmed.indexOf("{");
    var lastBrace = trimmed.lastIndexOf("}");

    // Allow omitted outer braces as shorthand when neither brace appears
    if (firstBrace === -1 && lastBrace === -1) {
      return { ok: true, inner: trimmed, error: null };
    }

    if (firstBrace === -1 || lastBrace === -1 || lastBrace < firstBrace) {
      return {
        ok: false,
        inner: "",
        error: "Malformed curly braces in " + fieldLabel + ". Ensure '{' and '}' are properly paired."
      };
    }

    var beforeOuter = trimmed.slice(0, firstBrace).trim();
    var afterOuter = trimmed.slice(lastBrace + 1).trim();
    if (beforeOuter.length > 0 || afterOuter.length > 0) {
      return {
        ok: false,
        inner: "",
        error: "Unexpected text outside curly braces in " + fieldLabel + "."
      };
    }

    var inner = trimmed.slice(firstBrace + 1, lastBrace).trim();

    if (inner.indexOf("{") !== -1 || inner.indexOf("}") !== -1) {
      return {
        ok: false,
        inner: "",
        error: "Nested or extra curly braces detected inside " + fieldLabel + "."
      };
    }

    if (inner.length === 0) {
      return {
        ok: false,
        inner: "",
        error: fieldLabel + " cannot be empty ({})."
      };
    }

    return { ok: true, inner: inner, error: null };
  }

  /**
   * Sorts auto-detected elements: ascending numerically when all tokens
   * are numbers, or ascending lexicographically otherwise.
   *
   * @param {string[]} tokens - Deduplicated element list.
   * @returns {string[]} Sorted copy of tokens.
   */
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

  /**
   * Parses and validates Base Set A from user text (e.g., "{1, 2, 3, 4}" or "a, b, c").
   * Duplicate elements are collapsed while preserving insertion order.
   *
   * @param {string} rawInput - Raw Base Set A text.
   * @returns {{ ok: boolean, elements: string[], errors: string[] }} Parsed set result.
   */
  function parseBaseSet(rawInput) {
    var braceResult = unwrapBraces(rawInput, "Base Set A");
    if (!braceResult.ok) {
      return { ok: false, elements: [], errors: [braceResult.error] };
    }

    var inner = braceResult.inner;

    if (inner.indexOf("(") !== -1 || inner.indexOf(")") !== -1) {
      return {
        ok: false,
        elements: [],
        errors: ["Base Set A should contain single elements (e.g., {1, 2, 3}), not ordered pairs."]
      };
    }

    var rawTokens = inner.split(",");
    var seen = Object.create(null);
    var elements = [];
    var errors = [];

    for (var i = 0; i < rawTokens.length; i++) {
      var token = rawTokens[i].trim();

      if (token.length === 0) {
        errors.push("Base Set A contains an empty element (check for extra or trailing commas).");
        continue;
      }

      if (!VALID_TOKEN_REGEX.test(token)) {
        errors.push(
          "Invalid element '" + token + "' in Base Set A. Use single-token numbers or identifiers without spaces."
        );
        continue;
      }

      if (!seen[token]) {
        seen[token] = true;
        elements.push(token);
      }
    }

    if (elements.length === 0 && errors.length === 0) {
      errors.push("Base Set A cannot be empty.");
    }

    return {
      ok: errors.length === 0,
      elements: elements,
      errors: errors
    };
  }

  /**
   * Parses and validates Relation R from text like "{(1, 1), (1, 2), (2, 1)}".
   * Catches malformed parentheses, missing/extra commas, non-pair tuples,
   * and stray tokens while ignoring duplicate pairs.
   *
   * @param {string} rawInput - Raw Relation R text.
   * @returns {{ ok: boolean, pairs: Array<{a: string, b: string}>, errors: string[] }} Parsed pairs result.
   */
  function parseRelation(rawInput) {
    var braceResult = unwrapBraces(rawInput, "Relation R");
    if (!braceResult.ok) {
      return { ok: false, pairs: [], errors: [braceResult.error] };
    }

    var inner = braceResult.inner;
    var pairs = [];
    var seenKeys = Object.create(null);
    var errors = [];

    var inTuple = false;
    var expectCommaOrEnd = false;
    var currentContent = "";
    var tupleIndex = 0;

    for (var i = 0; i < inner.length; i++) {
      var ch = inner.charAt(i);

      if (!inTuple) {
        if (/\s/.test(ch)) {
          continue;
        }

        if (expectCommaOrEnd) {
          if (ch === ",") {
            expectCommaOrEnd = false;
            continue;
          }
          errors.push(
            "Missing comma between ordered pairs near character position " + (i + 1) + "."
          );
          break;
        }

        if (ch === "(") {
          inTuple = true;
          currentContent = "";
          tupleIndex += 1;
        } else if (ch === ")") {
          errors.push("Unexpected closing parenthesis ')' outside an ordered pair.");
          break;
        } else if (ch === ",") {
          errors.push("Unexpected comma ',' before an ordered pair (check for leading or double commas).");
          break;
        } else {
          errors.push(
            "Unexpected token '" + ch + "' in Relation R. Every entry must be an ordered pair like (a, b)."
          );
          break;
        }
      } else {
        if (ch === "(") {
          errors.push("Nested opening parenthesis '(' inside ordered pair #" + tupleIndex + ".");
          break;
        }

        if (ch === ")") {
          inTuple = false;
          expectCommaOrEnd = true;

          var parts = currentContent.split(",");
          if (parts.length !== 2) {
            errors.push(
              "Ordered pair #" + tupleIndex + " '(" + currentContent.trim() + ")' must contain exactly 2 elements separated by a comma."
            );
            continue;
          }

          var first = parts[0].trim();
          var second = parts[1].trim();

          if (first.length === 0 || second.length === 0) {
            errors.push(
              "Ordered pair #" + tupleIndex + " '(" + currentContent.trim() + ")' contains an empty element."
            );
            continue;
          }

          if (!VALID_TOKEN_REGEX.test(first) || !VALID_TOKEN_REGEX.test(second)) {
            errors.push(
              "Ordered pair #" + tupleIndex + " '(" + first + ", " + second + ")' contains invalid characters or spaces inside a token."
            );
            continue;
          }

          var key = JSON.stringify([first, second]);
          if (!seenKeys[key]) {
            seenKeys[key] = true;
            pairs.push({ a: first, b: second });
          }
        } else {
          currentContent += ch;
        }
      }
    }

    if (inTuple) {
      errors.push("Unclosed parenthesis '(' in ordered pair #" + tupleIndex + ".");
    } else if (errors.length === 0 && !expectCommaOrEnd) {
      errors.push("Relation R has a trailing comma after the last ordered pair.");
    }

    if (errors.length === 0 && pairs.length === 0) {
      errors.push("Relation R cannot be empty. Provide at least one ordered pair.");
    }

    return {
      ok: errors.length === 0,
      pairs: pairs,
      errors: errors
    };
  }

  /**
   * Parses and cross-validates Base Set A and Relation R together.
   *
   * When autoDetect is false (strict mode), verifies that every element inside
   * every ordered pair in R belongs to the explicitly provided Base Set A.
   * When autoDetect is true, derives Base Set A from all elements appearing in R
   * and sorts them with sortElementsNaturally().
   *
   * @param {string} baseSetRaw - Raw text for Base Set A.
   * @param {string} relationRaw - Raw text for Relation R.
   * @param {boolean} autoDetect - Whether to derive Base Set A from R's pairs.
   * @returns {{
   *   ok: boolean,
   *   elements: string[],
   *   pairs: Array<{a: string, b: string}>,
   *   errors: string[],
   *   autoDetected: boolean
   * }} Combined validation result.
   */
  function parseAndValidate(baseSetRaw, relationRaw, autoDetect) {
    var errors = [];
    var relationResult = parseRelation(relationRaw);

    if (!relationResult.ok) {
      errors = errors.concat(relationResult.errors);
    }

    var elements = [];

    if (autoDetect) {
      if (relationResult.ok) {
        var inferredSet = Object.create(null);
        for (var i = 0; i < relationResult.pairs.length; i++) {
          var pair = relationResult.pairs[i];
          if (!inferredSet[pair.a]) {
            inferredSet[pair.a] = true;
            elements.push(pair.a);
          }
          if (!inferredSet[pair.b]) {
            inferredSet[pair.b] = true;
            elements.push(pair.b);
          }
        }
        elements = sortElementsNaturally(elements);
      }
    } else {
      var baseResult = parseBaseSet(baseSetRaw);
      if (!baseResult.ok) {
        errors = errors.concat(baseResult.errors);
      } else {
        elements = baseResult.elements;

        if (relationResult.ok) {
          var allowed = Object.create(null);
          for (var j = 0; j < elements.length; j++) {
            allowed[elements[j]] = true;
          }

          for (var k = 0; k < relationResult.pairs.length; k++) {
            var p = relationResult.pairs[k];
            if (!allowed[p.a]) {
              errors.push(
                "Pair (" + p.a + ", " + p.b + ") references '" + p.a + "', which is not in Base Set A."
              );
            }
            if (!allowed[p.b]) {
              errors.push(
                "Pair (" + p.a + ", " + p.b + ") references '" + p.b + "', which is not in Base Set A."
              );
            }
          }
        }
      }
    }

    return {
      ok: errors.length === 0,
      elements: errors.length === 0 ? elements : [],
      pairs: errors.length === 0 ? relationResult.pairs : [],
      errors: errors,
      autoDetected: Boolean(autoDetect)
    };
  }

  /**
   * Parses the contents of an uploaded .txt file into Base Set A and Relation R strings.
   *
   * Supported formats:
   * 1. Labeled lines:
   *      A = {1, 2, 3, 4}
   *      R = {(1, 1), (1, 2), ...}
   * 2. Unlabeled two-line format:
   *      {1, 2, 3, 4}
   *      {(1, 1), (1, 2), ...}
   * Lines starting with '#' or '//' are ignored as comments.
   *
   * @param {string} rawText - Full text content of the uploaded .txt file.
   * @returns {{ ok: boolean, baseSetText: string, relationText: string, errors: string[] }}
   */
  function parseTextFileContent(rawText) {
    var lines = String(rawText || "").split(/\r?\n/);
    var cleanedLines = [];

    for (var i = 0; i < lines.length; i++) {
      var line = lines[i].trim();
      if (line.length === 0 || line.indexOf("#") === 0 || line.indexOf("//") === 0) {
        continue;
      }
      cleanedLines.push(line);
    }

    if (cleanedLines.length === 0) {
      return {
        ok: false,
        baseSetText: "",
        relationText: "",
        errors: ["The uploaded .txt file is empty or contains only comments."]
      };
    }

    var baseSetText = "";
    var relationText = "";
    var activeSection = null;

    var hasLabels = cleanedLines.some(function (line) {
      return /^(A|BASE\s*SET|R|RELATION)\s*[:=]/i.test(line);
    });

    if (hasLabels) {
      for (var j = 0; j < cleanedLines.length; j++) {
        var current = cleanedLines[j];
        var baseMatch = current.match(/^(?:A|BASE\s*SET)\s*[:=]\s*(.*)$/i);
        var relMatch = current.match(/^(?:R|RELATION)\s*[:=]\s*(.*)$/i);

        if (baseMatch) {
          activeSection = "A";
          baseSetText += baseMatch[1].trim();
        } else if (relMatch) {
          activeSection = "R";
          relationText += relMatch[1].trim();
        } else if (activeSection === "A") {
          baseSetText += " " + current;
        } else if (activeSection === "R") {
          relationText += " " + current;
        }
      }
    } else if (cleanedLines.length >= 2) {
      baseSetText = cleanedLines[0];
      relationText = cleanedLines.slice(1).join(" ");
    } else {
      relationText = cleanedLines[0];
    }

    return {
      ok: true,
      baseSetText: baseSetText.trim(),
      relationText: relationText.trim(),
      errors: []
    };
  }

  // Shared Module Export Contract (Do not rename keys)
  global.RelationApp.Parser = {
    parseBaseSet: parseBaseSet,
    parseRelation: parseRelation,
    parseAndValidate: parseAndValidate,
    parseTextFileContent: parseTextFileContent
  };
})(window);
