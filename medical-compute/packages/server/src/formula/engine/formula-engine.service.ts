import { Injectable } from '@nestjs/common';
import type { IFormulaConfig } from '@medical-compute/shared';
import { ExpressionEvaluator } from './expression-evaluator';
import { NodeExecutor } from './node-executor';

export interface CalculationResult {
  key: string;
  label: string;
  value: number | string;
  unit?: string;
  rangeLabel?: string;
  rangeColor?: string;
}

@Injectable()
export class FormulaEngineService {
  private evaluator = new ExpressionEvaluator();
  private executor = new NodeExecutor(this.evaluator);

  execute(config: IFormulaConfig, inputs: Record<string, unknown>): CalculationResult[] {
    const nodeResults = new Map<string, number>();

    // Sort nodes topologically by connection/ dependency order
    const sorted = this.topologicalSort(config.nodes);
    for (const node of sorted) {
      const result = this.executor.executeNode(node, inputs, nodeResults);
      nodeResults.set(node.id, Number(result));
    }

    return config.outputs.map((output) => {
      const value = nodeResults.get(output.computedBy) ?? 0;
      const range = output.ranges?.find((r) => {
        const minOk = r.min === undefined || Number(value) >= r.min;
        const maxOk = r.max === undefined || Number(value) <= r.max;
        return minOk && maxOk;
      });
      return {
        key: output.key,
        label: output.label,
        value,
        unit: output.unit,
        rangeLabel: range?.label,
        rangeColor: range?.color,
      };
    });
  }

  private topologicalSort(nodes: IFormulaConfig['nodes']): IFormulaConfig['nodes'] {
    const sorted: IFormulaConfig['nodes'] = [];
    const visited = new Set<string>();
    const visiting = new Set<string>();

    const visit = (nodeId: string) => {
      if (visited.has(nodeId)) return;
      if (visiting.has(nodeId)) return; // skip cycles
      visiting.add(nodeId);
      const node = nodes.find((n) => n.id === nodeId);
      if (!node) return;
      for (const conn of node.connections) {
        if (conn.fromNode) visit(conn.fromNode);
      }
      visiting.delete(nodeId);
      visited.add(nodeId);
      sorted.push(node!);
    };

    for (const node of nodes) visit(node.id);
    return sorted;
  }

  compileToJs(config: IFormulaConfig): string {
    // Compile formula config to a self-contained JS function string
    // for H5 / offline execution
    const configJson = JSON.stringify(config);
    return `
(function() {
  var evaluate = function(expr, scope) {
    var keys = Object.keys(scope);
    var vals = keys.map(function(k) { return scope[k]; });
    var fn = new Function.apply(null, keys.concat(['return (' + expr + ');']));
    return fn.apply(null, vals);
  };
  var config = ${configJson};
  var nodeResults = {};
  var sorted = (function(nodes) {
    var result = [];
    var visited = {};
    var visiting = {};
    var visit = function(nodeId) {
      if (visited[nodeId] || visiting[nodeId]) return;
      visiting[nodeId] = true;
      var n = nodes.find(function(x) { return x.id === nodeId; });
      if (!n) return;
      n.connections.forEach(function(c) { if (c.fromNode) visit(c.fromNode); });
      delete visiting[nodeId];
      visited[nodeId] = true;
      result.push(n);
    };
    nodes.forEach(function(n) { visit(n.id); });
    return result;
  })(config.nodes);
  sorted.forEach(function(node) {
    var scope = JSON.parse(JSON.stringify(inputs));
    var result;
    switch (node.type) {
      case 'operation':
        node.connections.forEach(function(conn) {
          if (conn.fromNode) scope[conn.toParam] = nodeResults[conn.fromNode] || 0;
        });
        result = evaluate(node.config.expression, scope);
        break;
      case 'condition':
        node.connections.forEach(function(conn) {
          if (conn.fromNode) scope[conn.toParam] = nodeResults[conn.fromNode] || 0;
        });
        var cond = evaluate(node.config.condition, scope);
        result = cond ? evaluate(node.config.trueExpr, scope) : evaluate(node.config.falseExpr, scope);
        break;
      default: result = 0;
    }
    nodeResults[node.id] = Number(result);
  });
  return config.outputs.map(function(o) {
    var val = nodeResults[o.computedBy] || 0;
    var range;
    if (o.ranges) {
      range = o.ranges.find(function(r) {
        return (r.min === undefined || val >= r.min) && (r.max === undefined || val <= r.max);
      });
    }
    return { key: o.key, label: o.label, value: val, unit: o.unit, rangeLabel: range && range.label, rangeColor: range && range.color };
  });
})
`.trim();
  }
}
