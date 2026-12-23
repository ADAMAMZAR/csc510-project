// Pure discrete mathematics for relation properties, closures, and adjacency matrices.
// Module: window.RelationApp.MathEngine. No DOM access.
(function (global) {
  "use strict";

  global.RelationApp = global.RelationApp || {};

  // Builds a collision-free lookup key for an ordered pair.
  function pairKey(a, b) {
    return JSON.stringify([a, b]);
  }

  // Creates a lookup map of all pairs in a relation.
  function createPairSet(pairs) {
    var map = Object.create(null);
    for (var i = 0; i < pairs.length; i++) {
      map[pairKey(pairs[i].a, pairs[i].b)] = true;
    }
    return map;
  }

  // Builds the n x n matrix; matrix[i][j] is true when (elements[i], elements[j]) is in R.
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

  // Checks reflexivity: every a in A must have (a, a) in R.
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

  // Checks symmetry: every (a, b) in R must have its reverse (b, a) in R.
  function checkSymmetric(pairs) {
    var pairSet = createPairSet(pairs);
    var counterexamples = [];
    for (var i = 0; i < pairs.length; i++) {
      var current = pairs[i];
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

  // Checks transitivity: every (a, b), (b, c) in R must have (a, c) in R.
  function checkTransitive(pairs) {
    var check = {
      pairSet: createPairSet(pairs),
      seenExamples: Object.create(null),
      counterexamples: []
    };
    for (var i = 0; i < pairs.length; i++) {
      for (var j = 0; j < pairs.length; j++) {
        if (pairs[i].b === pairs[j].a) {
          addTransitiveExample(check, pairs[i], pairs[j]);
        }
      }
    }
    return {
      isValid: check.counterexamples.length === 0,
      counterexamples: check.counterexamples
    };
  }

  // Records one missing shortcut pair, skipping repeated traces.
  function addTransitiveExample(check, first, second) {
    if (check.pairSet[pairKey(first.a, second.b)]) {
      return;
    }
    var traceKey = JSON.stringify([first.a, first.b, second.b]);
    if (check.seenExamples[traceKey]) {
      return;
    }
    check.seenExamples[traceKey] = true;
    check.counterexamples.push({
      first: { a: first.a, b: first.b },
      second: { a: second.a, b: second.b },
      missing: { a: first.a, b: second.b }
    });
  }

  // Computes the reflexive closure: R plus every missing (a, a).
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

  // Computes the symmetric closure: R plus the reverse of every one-way pair.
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

  // Computes the transitive closure of R with Warshall's algorithm.
  function getTransitiveClosure(elements, pairs) {
    var originalPairs = pairs.slice();
    var matrix = buildAdjacencyMatrix(elements, originalPairs);
    applyWarshall(elements, matrix);
    var addedPairs = collectAddedPairs(elements, matrix, createPairSet(originalPairs));
    return {
      originalPairs: originalPairs,
      addedPairs: addedPairs,
      closurePairs: originalPairs.concat(addedPairs),
      matrix: matrix
    };
  }

  // Warshall's pass: matrix[i][j] becomes true when a path through k connects them.
  function applyWarshall(elements, matrix) {
    var n = elements.length;
    for (var k = 0; k < n; k++) {
      for (var i = 0; i < n; i++) {
        for (var j = 0; j < n; j++) {
          matrix[i][j] = matrix[i][j] || (matrix[i][k] && matrix[k][j]);
        }
      }
    }
  }

  // Lists the pairs Warshall's pass added beyond the original relation.
  function collectAddedPairs(elements, matrix, originalSet) {
    var addedPairs = [];
    for (var row = 0; row < elements.length; row++) {
      for (var col = 0; col < elements.length; col++) {
        if (matrix[row][col] && !originalSet[pairKey(elements[row], elements[col])]) {
          addedPairs.push({ a: elements[row], b: elements[col] });
        }
      }
    }
    return addedPairs;
  }

  // Formats the verdict; the capitalisation matches the assignment sample output.
  function formatVerdict(reflexive, symmetric, transitive) {
    var isReflexive = readPropertyFlag(reflexive);
    var isSymmetric = readPropertyFlag(symmetric);
    var isTransitive = readPropertyFlag(transitive);
    var passed = [];
    var failed = [];
    if (isReflexive) {
      passed.push("REFLEXIVE");
    } else {
      failed.push("Not Reflexive");
    }
    if (isSymmetric) {
      passed.push("SYMMETRIC");
    } else {
      failed.push("Not Symmetric");
    }
    if (isTransitive) {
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

  // Reads a boolean, or a check result object with an isValid field.
  function readPropertyFlag(value) {
    if (typeof value === "object" && value !== null) {
      return Boolean(value.isValid);
    }
    return Boolean(value);
  }

  // Formats a pair array into standard set notation: "{(1, 1), (1, 2)}".
  function formatPairSet(pairs) {
    if (!pairs || pairs.length === 0) {
      return "{}";
    }
    var formatted = pairs.map(function (p) {
      return "(" + p.a + ", " + p.b + ")";
    });
    return "{" + formatted.join(", ") + "}";
  }

  // Exported keys are the shared module contract.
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
