/**
 * Pure discrete mathematics algorithms for relation properties,
 * counterexamples, adjacency matrices, and closures (no DOM access).
 * Module: window.RelationApp.MathEngine
 */

(function (global) {
  "use strict";

  global.RelationApp = global.RelationApp || {};

  /**
   * Builds a unique, collision-free lookup key for an ordered pair (a, b).
   *
   * @param {string} a - Source element.
   * @param {string} b - Target element.
   * @returns {string} Serialized lookup key.
   */
  function pairKey(a, b) {
    return JSON.stringify([a, b]);
  }

  /**
   * Creates an O(1) lookup map of all pairs in a relation.
   *
   * @param {Array<{a: string, b: string}>} pairs - List of ordered pairs.
   * @returns {Object.<string, boolean>} Hash map keyed by pairKey(a, b).
   */
  function createPairSet(pairs) {
    var map = Object.create(null);
    for (var i = 0; i < pairs.length; i++) {
      map[pairKey(pairs[i].a, pairs[i].b)] = true;
    }
    return map;
  }

  /**
   * Builds an n x n boolean adjacency matrix for relation R over Base Set A.
   * Entry matrix[i][j] is true iff (elements[i], elements[j]) is in pairs.
   *
   * @param {string[]} elements - Ordered elements of Base Set A.
   * @param {Array<{a: string, b: string}>} pairs - Ordered pairs of relation R.
   * @returns {boolean[][]} n x n boolean adjacency matrix.
   */
  function buildAdjacencyMatrix(elements, pairs) {
    var n = elements.length;
    var indexOf = Object.create(null);
    var matrix = [];

    for (var idx = 0; idx < n; idx++) {
      indexOf[elements[idx]] = idx;
    }

    for (var i = 0; i < n; i++) {
      var row = [];
      for (var j = 0; j < n; j++) {
        row.push(false);
      }
      matrix.push(row);
    }

    for (var p = 0; p < pairs.length; p++) {
      var rowIdx = indexOf[pairs[p].a];
      var colIdx = indexOf[pairs[p].b];
      if (rowIdx !== undefined && colIdx !== undefined) {
        matrix[rowIdx][colIdx] = true;
      }
    }

    return matrix;
  }

  /**
   * Checks whether relation R is Reflexive on Base Set A.
   * Definition: For all a in A, (a, a) must be in R.
   *
   * @param {string[]} elements - Elements of Base Set A.
   * @param {Array<{a: string, b: string}>} pairs - Ordered pairs in R.
   * @returns {{ isValid: boolean, missingPairs: Array<{a: string, b: string}> }}
   */
  function checkReflexive(elements, pairs) {
    var pairSet = createPairSet(pairs);
    var missingPairs = [];

    for (var i = 0; i < elements.length; i++) {
      var a = elements[i];
      if (!pairSet[pairKey(a, a)]) {
        missingPairs.push({ a: a, b: a });
      }
    }

    return {
      isValid: missingPairs.length === 0,
      missingPairs: missingPairs
    };
  }

  /**
   * Checks whether relation R is Symmetric.
   * Definition: For all (a, b) in R, the reverse pair (b, a) must also be in R.
   *
   * @param {Array<{a: string, b: string}>} pairs - Ordered pairs in R.
   * @returns {{
   *   isValid: boolean,
   *   counterexamples: Array<{ pair: {a: string, b: string}, missing: {a: string, b: string} }>
   * }}
   */
  function checkSymmetric(pairs) {
    var pairSet = createPairSet(pairs);
    var counterexamples = [];

    for (var i = 0; i < pairs.length; i++) {
      var current = pairs[i];

      // Self-loops are trivially symmetric
      if (current.a === current.b) {
        continue;
      }

      if (!pairSet[pairKey(current.b, current.a)]) {
        counterexamples.push({
          pair: { a: current.a, b: current.b },
          missing: { a: current.b, b: current.a }
        });
      }
    }

    return {
      isValid: counterexamples.length === 0,
      counterexamples: counterexamples
    };
  }

  /**
   * Checks whether relation R is Transitive.
   * Definition: Whenever (a, b) in R and (b, c) in R, (a, c) must also be in R.
   *
   * @param {Array<{a: string, b: string}>} pairs - Ordered pairs in R.
   * @returns {{
   *   isValid: boolean,
   *   counterexamples: Array<{
   *     first: {a: string, b: string},
   *     second: {a: string, b: string},
   *     missing: {a: string, b: string}
   *   }>
   * }}
   */
  function checkTransitive(pairs) {
    var pairSet = createPairSet(pairs);
    var counterexamples = [];
    var seenExamples = Object.create(null);

    for (var i = 0; i < pairs.length; i++) {
      var first = pairs[i];

      for (var j = 0; j < pairs.length; j++) {
        var second = pairs[j];

        if (first.b === second.a) {
          var targetKey = pairKey(first.a, second.b);

          if (!pairSet[targetKey]) {
            var traceKey = JSON.stringify([first.a, first.b, second.b]);
            if (!seenExamples[traceKey]) {
              seenExamples[traceKey] = true;
              counterexamples.push({
                first: { a: first.a, b: first.b },
                second: { a: second.a, b: second.b },
                missing: { a: first.a, b: second.b }
              });
            }
          }
        }
      }
    }

    return {
      isValid: counterexamples.length === 0,
      counterexamples: counterexamples
    };
  }

  /**
   * Computes the Reflexive Closure of R over Base Set A: R U {(a, a) | a in A}.
   *
   * @param {string[]} elements - Elements of Base Set A.
   * @param {Array<{a: string, b: string}>} pairs - Original ordered pairs of R.
   * @returns {{
   *   originalPairs: Array<{a: string, b: string}>,
   *   addedPairs: Array<{a: string, b: string}>,
   *   closurePairs: Array<{a: string, b: string}>
   * }}
   */
  function getReflexiveClosure(elements, pairs) {
    var originalPairs = pairs.slice();
    var pairSet = createPairSet(originalPairs);
    var addedPairs = [];

    for (var i = 0; i < elements.length; i++) {
      var a = elements[i];
      if (!pairSet[pairKey(a, a)]) {
        addedPairs.push({ a: a, b: a });
      }
    }

    return {
      originalPairs: originalPairs,
      addedPairs: addedPairs,
      closurePairs: originalPairs.concat(addedPairs)
    };
  }

  /**
   * Computes the Symmetric Closure of R: R U R^(-1).
   *
   * @param {Array<{a: string, b: string}>} pairs - Original ordered pairs of R.
   * @returns {{
   *   originalPairs: Array<{a: string, b: string}>,
   *   addedPairs: Array<{a: string, b: string}>,
   *   closurePairs: Array<{a: string, b: string}>
   * }}
   */
  function getSymmetricClosure(pairs) {
    var originalPairs = pairs.slice();
    var pairSet = createPairSet(originalPairs);
    var addedSet = Object.create(null);
    var addedPairs = [];

    for (var i = 0; i < originalPairs.length; i++) {
      var p = originalPairs[i];
      if (p.a === p.b) {
        continue;
      }

      var reverseKey = pairKey(p.b, p.a);
      if (!pairSet[reverseKey] && !addedSet[reverseKey]) {
        addedSet[reverseKey] = true;
        addedPairs.push({ a: p.b, b: p.a });
      }
    }

    return {
      originalPairs: originalPairs,
      addedPairs: addedPairs,
      closurePairs: originalPairs.concat(addedPairs)
    };
  }

  /**
   * Computes the Transitive Closure of R over Base Set A via Warshall's Algorithm (O(n^3)).
   *
   * @param {string[]} elements - Elements of Base Set A.
   * @param {Array<{a: string, b: string}>} pairs - Original ordered pairs of R.
   * @returns {{
   *   originalPairs: Array<{a: string, b: string}>,
   *   addedPairs: Array<{a: string, b: string}>,
   *   closurePairs: Array<{a: string, b: string}>,
   *   matrix: boolean[][]
   * }}
   */
  function getTransitiveClosure(elements, pairs) {
    var n = elements.length;
    var originalPairs = pairs.slice();
    var originalSet = createPairSet(originalPairs);

    var matrix = buildAdjacencyMatrix(elements, originalPairs);

    // Warshall's algorithm: k = intermediate vertex
    for (var k = 0; k < n; k++) {
      for (var i = 0; i < n; i++) {
        for (var j = 0; j < n; j++) {
          matrix[i][j] = matrix[i][j] || (matrix[i][k] && matrix[k][j]);
        }
      }
    }

    var addedPairs = [];
    for (var row = 0; row < n; row++) {
      for (var col = 0; col < n; col++) {
        if (matrix[row][col]) {
          var source = elements[row];
          var target = elements[col];
          if (!originalSet[pairKey(source, target)]) {
            addedPairs.push({ a: source, b: target });
          }
        }
      }
    }

    return {
      originalPairs: originalPairs,
      addedPairs: addedPairs,
      closurePairs: originalPairs.concat(addedPairs),
      matrix: matrix
    };
  }

  /**
   * Formats the human-readable property verdict sentence.
   * Accepts either booleans or property check result objects ({ isValid: boolean }).
   *
   * @param {boolean|{isValid: boolean}} reflexive - Reflexive status or check result.
   * @param {boolean|{isValid: boolean}} symmetric - Symmetric status or check result.
   * @param {boolean|{isValid: boolean}} transitive - Transitive status or check result.
   * @returns {string} Formatted verdict text.
   */
  function formatVerdict(reflexive, symmetric, transitive) {
    var isRef = typeof reflexive === "object" && reflexive !== null ? Boolean(reflexive.isValid) : Boolean(reflexive);
    var isSym = typeof symmetric === "object" && symmetric !== null ? Boolean(symmetric.isValid) : Boolean(symmetric);
    var isTrans = typeof transitive === "object" && transitive !== null ? Boolean(transitive.isValid) : Boolean(transitive);

    var passed = [];
    var failed = [];

    if (isRef) {
      passed.push("REFLEXIVE");
    } else {
      failed.push("Not Reflexive");
    }

    if (isSym) {
      passed.push("SYMMETRIC");
    } else {
      failed.push("Not Symmetric");
    }

    if (isTrans) {
      passed.push("TRANSITIVE");
    } else {
      failed.push("Not Transitive");
    }

    if (passed.length === 3) {
      return "The set properties is REFLEXIVE, SYMMETRIC, AND TRANSITIVE.";
    }

    if (passed.length === 0) {
      return "The set properties is NONE (Not Reflexive, Not Symmetric, and Not Transitive).";
    }

    var passedText = passed.length === 2 ? passed[0] + " AND " + passed[1] : passed[0];
    var failedText = failed.length === 2 ? failed[0] + " and " + failed[1] : failed[0];

    return "The set properties is " + passedText + " (" + failedText + ").";
  }

  /**
   * Formats a pair array into standard set notation: "{(1, 1), (1, 2)}".
   *
   * @param {Array<{a: string, b: string}>} pairs - List of ordered pairs.
   * @returns {string} Formatted set string.
   */
  function formatPairSet(pairs) {
    if (!pairs || pairs.length === 0) {
      return "{}";
    }
    var formatted = pairs.map(function (p) {
      return "(" + p.a + ", " + p.b + ")";
    });
    return "{" + formatted.join(", ") + "}";
  }

  // Shared Module Export Contract (Do not rename keys)
  global.RelationApp.MathEngine = {
    pairKey: pairKey,
    createPairSet: createPairSet,
    buildAdjacencyMatrix: buildAdjacencyMatrix,
    checkReflexive: checkReflexive,
    checkSymmetric: checkSymmetric,
    checkTransitive: checkTransitive,
    getReflexiveClosure: getReflexiveClosure,
    getSymmetricClosure: getSymmetricClosure,
    getTransitiveClosure: getTransitiveClosure,
    formatVerdict: formatVerdict,
    formatPairSet: formatPairSet
  };
})(window);
