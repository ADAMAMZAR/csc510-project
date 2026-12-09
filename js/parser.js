/**
 * ============================================================================
 * OWNER       : Member 2 — Input Parser & Validator
 * FILE        : js/parser.js
 * MODULE      : window.RelationApp.Parser
 * DESCRIPTION : Parses and validates Base Set A, Relation R, and uploaded .txt
 *               files into clean data structures for the Math Engine.
 *
 * DEPENDENCIES: None (pure string/regex parsing, no DOM access).
 *
 * EXPORTS (consumed by Member 5 in js/app.js):
 *   - parseBaseSet(rawInput)
 *   - parseRelation(rawInput)
 *   - parseAndValidate(baseSetRaw, relationRaw, autoDetect)
 *   - parseTextFileContent(rawText)
 *
 * MEMBER 2 CHECKLIST:
 * [ ] 1. Implement unwrapBraces() to validate optional outer `{ ... }`.
 * [ ] 2. Implement sortElementsNaturally() for numeric vs. lexicographic sorting.
 * [ ] 3. Implement parseBaseSet() to split, validate, and deduplicate Base Set A.
 * [ ] 4. Implement parseRelation() using a character scanner for ordered pairs (a, b).
 * [ ] 5. Implement parseAndValidate() for strict membership checks + auto-detect mode.
 * [ ] 6. Implement parseTextFileContent() to read labeled or two-line .txt files.
 * ============================================================================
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
    // TODO (Member 2):
    // 1. Trim rawText; if empty, return { ok: false, inner: "", error: fieldLabel + " cannot be empty." }.
    // 2. Allow omitted outer braces as shorthand (when neither '{' nor '}' exists).
    // 3. Reject mismatched braces, stray text outside '{...}', nested braces, or empty '{}'.
    // 4. Return { ok: true, inner: <trimmed content inside braces>, error: null }.
    return {
      ok: false,
      inner: "",
      error: "TODO (Member 2): Implement unwrapBraces() for " + fieldLabel + "."
    };
  }

  /**
   * Sorts auto-detected elements cleanly: ascending numerically when all tokens
   * are numbers, or ascending lexicographically otherwise.
   *
   * @param {string[]} tokens - Deduplicated element list.
   * @returns {string[]} Sorted copy of tokens.
   */
  function sortElementsNaturally(tokens) {
    // TODO (Member 2):
    // 1. Copy `tokens` (do not mutate the input array).
    // 2. Check if every token is numeric (!isNaN(Number(token))).
    // 3. Sort numerically (Number(a) - Number(b)) if all numeric; else a.localeCompare(b).
    return tokens.slice();
  }

  /**
   * Parses and validates Base Set A from user text (e.g., "{1, 2, 3, 4}" or "a, b, c").
   * Duplicate elements should be collapsed while preserving insertion order.
   *
   * @param {string} rawInput - Raw Base Set A text.
   * @returns {{ ok: boolean, elements: string[], errors: string[] }} Parsed set result.
   */
  function parseBaseSet(rawInput) {
    // TODO (Member 2):
    // 1. Call unwrapBraces(rawInput, "Base Set A").
    // 2. Reject if '(' or ')' appears (users should enter single elements, not pairs).
    // 3. Split by ',', trim each token, reject empty tokens (trailing/double commas),
    //    and validate each token against VALID_TOKEN_REGEX.
    // 4. Deduplicate tokens while preserving order and return { ok, elements, errors }.
    void rawInput;
    void VALID_TOKEN_REGEX;
    return {
      ok: false,
      elements: [],
      errors: ["TODO (Member 2): Implement parseBaseSet() in js/parser.js."]
    };
  }

  /**
   * Parses and validates Relation R from text like "{(1, 1), (1, 2), (2, 1)}".
   * Should catch malformed parentheses, missing/extra commas, non-pair tuples,
   * and stray tokens. Duplicate pairs should be ignored.
   *
   * @param {string} rawInput - Raw Relation R text.
   * @returns {{ ok: boolean, pairs: Array<{a: string, b: string}>, errors: string[] }} Parsed pairs result.
   */
  function parseRelation(rawInput) {
    // TODO (Member 2):
    // 1. Call unwrapBraces(rawInput, "Relation R").
    // 2. Scan character-by-character tracking `inTuple` and `expectCommaOrEnd`:
    //    - Outside tuple: skip whitespace, expect '(' (or ',' when expectCommaOrEnd is true).
    //    - Inside tuple: reject nested '(', collect chars until ')'.
    //    - On ')': split collected content by ',', require exactly 2 non-empty tokens
    //      matching VALID_TOKEN_REGEX.
    //    - Deduplicate using JSON.stringify([first, second]) and push { a: first, b: second }.
    // 3. After loop: check for unclosed '(', trailing comma, or empty relation.
    // 4. Return { ok: errors.length === 0, pairs, errors }.
    void rawInput;
    return {
      ok: false,
      pairs: [],
      errors: ["TODO (Member 2): Implement parseRelation() in js/parser.js."]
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
    // TODO (Member 2):
    // 1. Parse relationRaw with parseRelation().
    // 2. If autoDetect is true: collect unique pair.a and pair.b values and sort with sortElementsNaturally().
    // 3. If autoDetect is false: parse baseSetRaw with parseBaseSet(), then verify
    //    that every pair.a and pair.b in relationResult.pairs exists in Base Set A.
    //    Push a clear error message for any element outside Base Set A.
    // 4. Return { ok, elements, pairs, errors, autoDetected: Boolean(autoDetect) }.
    void baseSetRaw;
    void relationRaw;
    return {
      ok: false,
      elements: [],
      pairs: [],
      errors: ["TODO (Member 2): Implement parseAndValidate() in js/parser.js."],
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
   * Lines starting with '#' or '//' should be ignored as comments.
   *
   * @param {string} rawText - Full text content of the uploaded .txt file.
   * @returns {{ ok: boolean, baseSetText: string, relationText: string, errors: string[] }}
   */
  function parseTextFileContent(rawText) {
    // TODO (Member 2):
    // 1. Split rawText by /\r?\n/, trim each line, and skip empty lines or '#' / '//' comments.
    // 2. If no lines remain, return an error explaining the file is empty.
    // 3. Detect labeled lines (A=/BASE SET=/R=/RELATION=) vs. unlabeled 2-line format.
    // 4. Return { ok: true, baseSetText, relationText, errors: [] }.
    void rawText;
    return {
      ok: false,
      baseSetText: "",
      relationText: "",
      errors: ["TODO (Member 2): Implement parseTextFileContent() in js/parser.js."]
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
