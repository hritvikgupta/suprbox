import type { Action, Operator, ScopeMode } from '@/lib/rules/types';

export type ChipGroupProps = {
  options: string[];
  selected: string[];
  onToggle: (option: string) => void;
};

export type RadioOption = { value: string; label: string; hint?: string };

export type RadioRowProps = {
  options: RadioOption[];
  value: string;
  onChange: (value: string) => void;
};

export type FieldShellProps = {
  label: string;
  children: React.ReactNode;
};

export type ScopePickerProps = {
  scopeMode: ScopeMode;
  onScopeMode: (mode: ScopeMode) => void;
  conditionValue: string;
  onConditionValue: (value: string) => void;
  selectedValues: string[];
  allowPath: boolean;
  tagOptions?: string[];
  sensitivityOptions?: string[];
  onAddTag?: (tag: string) => void;
};

export type ClassificationPanelProps = {
  conditionField: string;
  onConditionField: (value: string) => void;
  operator: Operator;
  onOperator: (value: Operator) => void;
  conditionValue: string;
  onConditionValue: (value: string) => void;
  selectedValues: string[];
};

export type DataDetectorPanelProps = {
  operator: Operator;
  onOperator: (value: Operator) => void;
  conditionValue: string;
  onConditionValue: (value: string) => void;
  selectedValues: string[];
  action: Action;
  config: Record<string, unknown>;
  onConfigPatch: (patch: Record<string, unknown>) => void;
};

export type PathPatternPanelProps = {
  conditionValue: string;
  onConditionValue: (value: string) => void;
  operator: Operator;
  onOperator: (value: Operator) => void;
  config: Record<string, unknown>;
  onConfigPatch: (patch: Record<string, unknown>) => void;
};

export type OperationPanelProps = {
  conditionValue: string;
  onConditionValue: (value: string) => void;
  selectedValues: string[];
};

export type RateLimitPanelProps = {
  conditionValue: string;
  onConditionValue: (value: string) => void;
  config: Record<string, unknown>;
  onConfigPatch: (patch: Record<string, unknown>) => void;
};

export type TimeWindowPanelProps = {
  conditionValue: string;
  onConditionValue: (value: string) => void;
};

export type CapabilityPanelProps = {
  config: Record<string, unknown>;
  onConfigPatch: (patch: Record<string, unknown>) => void;
  scopeMode: ScopeMode;
  onScopeMode: (mode: ScopeMode) => void;
  conditionValue: string;
  onConditionValue: (value: string) => void;
  selectedValues: string[];
  tagOptionsDynamic?: string[];
  sensitivityOptionsDynamic?: string[];
  onAddTag?: (tag: string) => void;
};
