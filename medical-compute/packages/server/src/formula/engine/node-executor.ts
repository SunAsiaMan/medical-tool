import type { IFormulaNode } from '@medical-compute/shared';
import { ExpressionEvaluator } from './expression-evaluator';

export class NodeExecutor {
  constructor(private evaluator: ExpressionEvaluator) {}

  executeNode(
    node: IFormulaNode,
    inputs: Record<string, unknown>,
    nodeResults: Map<string, number>,
  ): number | string {
    switch (node.type) {
      case 'operation': {
        const scope: Record<string, unknown> = {};
        for (const conn of node.connections) {
          if (conn.fromNode) scope[conn.toParam] = nodeResults.get(conn.fromNode) ?? 0;
          if (conn.fromInput) scope[conn.toParam] = inputs[conn.fromInput];
        }
        return Number(this.evaluator.evaluate(node.config.expression as string, scope));
      }
      case 'condition': {
        const scope: Record<string, unknown> = {};
        for (const conn of node.connections) {
          if (conn.fromNode) scope[conn.toParam] = nodeResults.get(conn.fromNode) ?? 0;
          if (conn.fromInput) scope[conn.toParam] = inputs[conn.fromInput];
        }
        // Use JavaScript's new Function() for condition evaluation because
        // mathjs's == operator does not support string comparison (mathjs 15+).
        const scopeKeys = Object.keys(scope);
        const scopeValues = scopeKeys.map((k) => scope[k]);
        const conditionFn = new Function(...scopeKeys, `return (${node.config.condition as string});`);
        const conditionMet = conditionFn(...scopeValues);

        if (conditionMet) {
          return Number(this.evaluator.evaluate(node.config.trueExpr as string, scope));
        }
        return Number(this.evaluator.evaluate(node.config.falseExpr as string, scope));
      }
      case 'score_sum': {
        let sum = 0;
        for (const conn of node.connections) {
          if (conn.fromInput) sum += Number(inputs[conn.fromInput]) || 0;
        }
        return sum;
      }
      case 'lookup': {
        const table = node.config.table as Array<{ input: number; output: number }>;
        const conn = node.connections[0];
        const val = conn?.fromInput
          ? Number(inputs[conn.fromInput])
          : conn?.fromNode
            ? nodeResults.get(conn.fromNode)
            : 0;
        const match = table.find((row) => row.input === val);
        return match?.output ?? 0;
      }
      default:
        return 0;
    }
  }
}
