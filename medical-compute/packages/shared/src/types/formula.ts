export interface IFormulaInput {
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

export interface IFormulaNode {
  id: string;
  type: 'input' | 'constant' | 'operation' | 'condition' | 'score_sum' | 'lookup' | 'output';
  config: Record<string, unknown>;
  connections: Array<{ fromInput?: string; fromNode?: string; toParam: string }>;
}

export interface IFormulaOutput {
  key: string;
  label: string;
  type: 'number' | 'enum' | 'string';
  unit?: string;
  computedBy: string; // node id
  ranges?: Array<{ min?: number; max?: number; label: string; color: string }>;
  interpretation?: string;
}

export interface IFormulaConfig {
  inputs: IFormulaInput[];
  nodes: IFormulaNode[];
  outputs: IFormulaOutput[];
}

export interface IFormula {
  formula_id: string;
  category_id: string;
  tenant_id: string;
  formula_name: string;
  description: string | null;
  icon: string | null;
  reference_text: string | null;
  status: number; // 0=draft, 1=pending_review, 2=published, 3=offline
  published_version_id: string | null;
  formula_config_json: IFormulaConfig | null;
  display_config_json: Record<string, unknown> | null;
  create_time: string;
  create_by: string | null;
  update_time: string | null;
  update_by: string | null;
  remark: string | null;
  del_flag: number;
}

export interface IFormulaVersion {
  version_id: string;
  formula_id: string;
  tenant_id: string;
  version_no: number;
  formula_config_json: IFormulaConfig;
  display_config_json: Record<string, unknown> | null;
  change_description: string | null;
  create_time: string;
  create_by: string | null;
  remark: string | null;
}

export interface ICalculationHistory {
  history_id: string;
  user_id: string;
  formula_id: string;
  tenant_id: string;
  input_data_json: Record<string, unknown>;
  output_data_json: Record<string, unknown>;
  create_time: string;
}
