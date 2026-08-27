import { FormulaEngineService } from './formula-engine.service';
import type { IFormulaConfig } from '@medical-compute/shared';

describe('FormulaEngineService', () => {
  let service: FormulaEngineService;

  beforeEach(() => {
    service = new FormulaEngineService();
  });

  it('should calculate eGFR with Cockcroft-Gault formula (male)', () => {
    const config: IFormulaConfig = {
      inputs: [
        { key: 'age', label: '年龄', type: 'number', required: true },
        {
          key: 'gender',
          label: '性别',
          type: 'enum',
          required: true,
          options: [
            { label: '男', value: 'male' },
            { label: '女', value: 'female' },
          ],
        },
        { key: 'weight', label: '体重', type: 'number', unit: 'kg', required: true },
        { key: 'creatinine', label: '血清肌酐', type: 'number', unit: 'mg/dL', required: true },
      ],
      nodes: [
        {
          id: 'n1',
          type: 'operation',
          config: { expression: '(140 - age) * weight / (creatinine * 72)' },
          connections: [
            { fromInput: 'age', toParam: 'age' },
            { fromInput: 'weight', toParam: 'weight' },
            { fromInput: 'creatinine', toParam: 'creatinine' },
          ],
        },
        {
          id: 'n2',
          type: 'condition',
          config: { condition: 'gender == "female"', trueExpr: 'n1 * 0.85', falseExpr: 'n1' },
          connections: [
            { fromInput: 'gender', toParam: 'gender' },
            { fromNode: 'n1', toParam: 'n1' },
          ],
        },
      ],
      outputs: [
        { key: 'ccr', label: '肌酐清除率', type: 'number', unit: 'mL/min', computedBy: 'n2' },
      ],
    };

    const result = service.execute(config, { age: 45, gender: 'male', weight: 70, creatinine: 1.2 });
    // (140-45)*70/(1.2*72) = 95*70/86.4 ≈ 76.97 ≈ 77.0
    expect(result[0].value).toBeCloseTo(77.0, 0);
    expect(result[0].key).toBe('ccr');
    expect(result[0].unit).toBe('mL/min');
  });

  it('should calculate eGFR with Cockcroft-Gault formula (female) — applies 0.85 factor', () => {
    const config: IFormulaConfig = {
      inputs: [
        { key: 'age', label: '年龄', type: 'number', required: true },
        {
          key: 'gender',
          label: '性别',
          type: 'enum',
          required: true,
          options: [
            { label: '男', value: 'male' },
            { label: '女', value: 'female' },
          ],
        },
        { key: 'weight', label: '体重', type: 'number', unit: 'kg', required: true },
        { key: 'creatinine', label: '血清肌酐', type: 'number', unit: 'mg/dL', required: true },
      ],
      nodes: [
        {
          id: 'n1',
          type: 'operation',
          config: { expression: '(140 - age) * weight / (creatinine * 72)' },
          connections: [
            { fromInput: 'age', toParam: 'age' },
            { fromInput: 'weight', toParam: 'weight' },
            { fromInput: 'creatinine', toParam: 'creatinine' },
          ],
        },
        {
          id: 'n2',
          type: 'condition',
          config: { condition: 'gender == "female"', trueExpr: 'n1 * 0.85', falseExpr: 'n1' },
          connections: [
            { fromInput: 'gender', toParam: 'gender' },
            { fromNode: 'n1', toParam: 'n1' },
          ],
        },
      ],
      outputs: [
        { key: 'ccr', label: '肌酐清除率', type: 'number', unit: 'mL/min', computedBy: 'n2' },
      ],
    };

    const result = service.execute(config, { age: 45, gender: 'female', weight: 70, creatinine: 1.2 });
    // Female: 77.0 * 0.85 ≈ 65.4
    expect(result[0].value).toBeCloseTo(65.4, 0);
    expect(result[0].key).toBe('ccr');
  });
});
