import { parse } from 'mathjs';

export class ExpressionEvaluator {
  evaluate(expression: string, scope: Record<string, unknown>): number | string | boolean {
    const node = parse(expression);
    const compiled = node.compile();
    return compiled.evaluate(scope) as number | string | boolean;
  }

  compile(expression: string): string {
    // Return a JavaScript function string that can be executed in browser
    return `return (${expression});`;
  }
}
