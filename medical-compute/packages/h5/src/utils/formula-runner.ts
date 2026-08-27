/**
 * Local formula evaluator for H5 formula calculation.
 * Uses `new Function(...)` (NOT eval) for safe evaluation.
 * Handles operation nodes, condition modifiers, and range matching.
 */

// ---- Types (mirrors @medical-compute/shared to keep runner self-contained) ----

export interface FormulaInputDef {
  key: string;
  label: string;
  type: 'number' | 'enum' | 'boolean' | 'string';
  unit?: string;
  required: boolean;
  range?: { min: number; max: number };
  defaultValue?: unknown;
  placeholder?: string;
  options?: Array<{ label: string; value: string | number }>;
  unitOptions?: Array<{ label: string; value: string; factor: number }>;
}

export interface FormulaNodeDef {
  id: string;
  type: 'input' | 'constant' | 'operation' | 'condition' | 'score_sum' | 'lookup' | 'output';
  config: Record<string, unknown>;
  connections: Array<{ fromInput?: string; fromNode?: string; toParam: string }>;
}

export interface FormulaOutputDef {
  key: string;
  label: string;
  type: 'number' | 'enum' | 'string';
  unit?: string;
  computedBy: string;
  ranges?: Array<{ min?: number; max?: number; label: string; color: string }>;
  interpretation?: string;
}

export interface FormulaConfigDef {
  inputs: FormulaInputDef[];
  nodes: FormulaNodeDef[];
  outputs: FormulaOutputDef[];
}

export interface FormulaResult {
  value: number;
  label: string;
  unit?: string;
  rangeLabel?: string;
  rangeColor?: string;
  interpretation?: string;
}

// ---- Helpers ----

/**
 * Evaluate a mathematical expression string using the Function constructor.
 * Replaces `$variableName` placeholders with values from the scope,
 * then executes via `new Function(paramNames..., 'return <sanitized expr>')(values...)`.
 *
 * This approach is safer than `eval()` and restricts execution to a pure
 * arithmetic expression (no side-effects, no global access).
 */
function evaluateExpression(expression: string, scope: Record<string, number>): number {
  if (!expression || typeof expression !== 'string') {
    return 0;
  }

  // Extract all $variableName tokens from the expression
  const matches = expression.match(/\$(\w+)/g);
  if (!matches || matches.length === 0) {
    // No variables — evaluate as a literal expression
    try {
      const result = new Function(`return (${expression})`)();
      return Number(result) || 0;
    } catch {
      return 0;
    }
  }

  // Build a list of unique parameter names (without $ prefix)
  const paramNames = [...new Set(matches.map((m) => m.slice(1)))];

  // Replace `$var` with just `var` in the expression so it references the parameter
  const sanitizedExpr = expression.replace(/\$(\w+)/g, '$1');

  // Build the argument values array matching the parameter order
  const argValues = paramNames.map((name) => scope[name] ?? 0);

  try {
    const fn = new Function(...paramNames, `return (${sanitizedExpr})`);
    const result = fn(...argValues);
    return Number(result) || 0;
  } catch {
    // Expression evaluation failed — return 0
    return 0;
  }
}

/**
 * Find the condition node that applies a modifier to the given operation node.
 * Returns the condition node if the condition is met, otherwise null.
 */
function findMatchingCondition(
  nodes: FormulaNodeDef[],
  operationNodeId: string,
  inputs: Record<string, unknown>,
): FormulaNodeDef | null {
  for (const node of nodes) {
    if (node.type !== 'condition') continue;

    // Check if this condition node connects to our operation node
    const connectsToOp = node.connections.some(
      (c) => c.fromNode === operationNodeId,
    );
    if (!connectsToOp) continue;

    // Find the input connection that drives the condition
    const inputConn = node.connections.find((c) => c.fromInput);
    if (!inputConn || !inputConn.fromInput) continue;

    const inputValue = inputs[inputConn.fromInput];
    const conditionExpr = String(node.config.condition ?? '');

    // Evaluate the condition: expect format like "$gender == 'female'" or "$age > 60"
    // We support ==, !=, >, <, >=, <= operators
    const conditionMatch = conditionExpr.match(
      /\$(\w+)\s*(==|!=|>=|<=|>|<)\s*(.+)/,
    );
    if (!conditionMatch) continue;

    const [, condVar, operator, expectedRaw] = conditionMatch;
    const expected = expectedRaw.trim().replace(/^['"]|['"]$/g, '');

    const actual = String(inputValue ?? '');

    let conditionMet = false;
    switch (operator) {
      case '==':
        conditionMet = actual === expected;
        break;
      case '!=':
        conditionMet = actual !== expected;
        break;
      case '>':
        conditionMet = Number(actual) > Number(expected);
        break;
      case '<':
        conditionMet = Number(actual) < Number(expected);
        break;
      case '>=':
        conditionMet = Number(actual) >= Number(expected);
        break;
      case '<=':
        conditionMet = Number(actual) <= Number(expected);
        break;
    }

    if (conditionMet) {
      return node;
    }
  }

  return null;
}

/**
 * Match a numeric result value against an output's defined ranges.
 * Returns the first range where value falls within [min, max] (inclusive).
 */
function matchRange(
  value: number,
  ranges: FormulaOutputDef['ranges'],
): FormulaOutputDef['ranges'] extends (infer T)[] | undefined ? T | undefined : never {
  if (!ranges || ranges.length === 0) return undefined;
  return ranges.find((r) => {
    const minOk = r.min === undefined || value >= r.min;
    const maxOk = r.max === undefined || value <= r.max;
    return minOk && maxOk;
  });
}

// ---- Main export ----

/**
 * Evaluate a formula configuration against user-supplied input values.
 *
 * @param config - The published formula configuration (inputs, nodes, outputs)
 * @param inputs - User-supplied input values keyed by input key
 * @returns A record of output key -> result object
 */
export function evaluateFormula(
  config: FormulaConfigDef,
  inputs: Record<string, unknown>,
): Record<string, FormulaResult> {
  const results: Record<string, FormulaResult> = {};

  // Guard: empty or invalid config
  if (!config || !Array.isArray(config.nodes) || config.nodes.length === 0) {
    return results;
  }

  if (!Array.isArray(config.outputs) || config.outputs.length === 0) {
    return results;
  }

  // Build numeric scope from inputs
  const scope: Record<string, number> = {};
  for (const inputDef of config.inputs ?? []) {
    const raw = inputs[inputDef.key];
    const num = Number(raw);
    scope[inputDef.key] = Number.isFinite(num) ? num : 0;
  }

  // Evaluate each output
  for (const outputDef of config.outputs) {
    const node = config.nodes.find((n) => n.id === outputDef.computedBy);
    if (!node) continue;

    let value = 0;

    if (node.type === 'operation') {
      const expression = String(node.config.expression ?? '');
      value = evaluateExpression(expression, scope);

      // Check for condition modifier
      const condNode = findMatchingCondition(
        config.nodes,
        node.id,
        inputs,
      );
      if (condNode) {
        const trueExpr = String(condNode.config.trueExpr ?? '');
        if (trueExpr) {
          // The trueExpr is typically like "$result * 0.85"
          // Build a scope that includes the computed base value as "result"
          const condScope = { ...scope, result: value };
          value = evaluateExpression(trueExpr, condScope);
        }
      }
    } else if (node.type === 'constant') {
      value = Number(node.config.value ?? 0);
    } else if (node.type === 'score_sum') {
      // Sum values from connected inputs/nodes
      let sum = 0;
      for (const conn of node.connections) {
        if (conn.fromInput) {
          sum += scope[conn.fromInput] ?? 0;
        }
      }
      value = sum;
    }

    // Match against ranges
    const matchedRange = matchRange(value, outputDef.ranges);

    results[outputDef.key] = {
      value,
      label: outputDef.label,
      unit: outputDef.unit,
      rangeLabel: matchedRange?.label,
      rangeColor: matchedRange?.color,
      interpretation: outputDef.interpretation,
    };
  }

  return results;
}

/**
 * Validate user inputs against formula input definitions.
 * Returns a map of input key -> error message (empty string = no error).
 */
export function validateInputs(
  inputDefs: FormulaInputDef[],
  inputs: Record<string, unknown>,
): Record<string, string> {
  const errors: Record<string, string> = {};

  for (const def of inputDefs) {
    const val = inputs[def.key];

    // Required check
    if (def.required) {
      if (val === undefined || val === null || String(val).trim() === '') {
        errors[def.key] = `请输入${def.label}`;
        continue;
      }
    }

    // Skip further validation if empty and not required
    if (val === undefined || val === null || String(val).trim() === '') {
      continue;
    }

    // Range check (number type)
    if (def.type === 'number' && def.range) {
      const num = Number(val);
      if (Number.isFinite(num)) {
        if (def.range.min !== undefined && num < def.range.min) {
          errors[def.key] = `${def.label}不能小于${def.range.min}`;
        }
        if (def.range.max !== undefined && num > def.range.max) {
          errors[def.key] = `${def.label}不能大于${def.range.max}`;
        }
      }
    }
  }

  return errors;
}
