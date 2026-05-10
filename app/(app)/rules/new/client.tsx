'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  BookOpen,
  Check,
  Clock,
  EyeOff,
  FileX,
  Hourglass,
  ListFilter,
  Shield,
} from 'lucide-react';
import {
  actionsForType,
  detectedDataOptions,
  operationOptions,
  ruleTemplates,
  sensitivityOptions,
  severityOptions,
  tagOptions,
  templateForType,
  ttlPresets,
} from '@/lib/rules/catalog';
import { actionMeta } from '@/lib/rules/labels';
import { describeRule, formatPolicyExpression } from '@/lib/rules/describe';
import type { Action, Operator, RuleType, ScopeMode, Severity } from '@/lib/rules/types';
import type { rules } from '@/lib/db/schema';
import type {
  CapabilityPanelProps,
  ChipGroupProps,
  ClassificationPanelProps,
  DataDetectorPanelProps,
  FieldShellProps,
  OperationPanelProps,
  PathPatternPanelProps,
  RadioRowProps,
  RateLimitPanelProps,
  ScopePickerProps,
  TimeWindowPanelProps,
} from '@/types/ui';

const iconMap: Record<string, typeof Shield> = {
  Shield,
  EyeOff,
  FileX,
  AlertTriangle,
  ListFilter,
  Clock,
  BookOpen,
  Ban,
  Hourglass,
};

type Rule = typeof rules.$inferSelect;
type BuilderProps = { initialRule?: Rule };

function operatorForScope(mode: ScopeMode): Operator {
  if (mode === 'tag') return 'matches_tag';
  if (mode === 'path') return 'matches_path';
  return 'applies_to_all';
}

function parseRuleConfig(raw: string | null | undefined): Record<string, unknown> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function inferScopeMode(operator: string, config: Record<string, unknown>): ScopeMode {
  if (typeof config.scopeMode === 'string' && (config.scopeMode === 'all' || config.scopeMode === 'tag' || config.scopeMode === 'path')) {
    return config.scopeMode;
  }
  if (operator === 'matches_tag') return 'tag';
  if (operator === 'matches_path') return 'path';
  if (operator === 'applies_to_all') return 'all';
  return 'all';
}

function splitValues(value: string): string[] {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function toggleMembership(current: string, option: string): string {
  const values = new Set(splitValues(current));
  if (values.has(option)) values.delete(option);
  else values.add(option);
  return Array.from(values).join(', ');
}

const sectionStyle: React.CSSProperties = {
  background: 'var(--surface)',
  border: '0.5px solid var(--line)',
  borderRadius: 'var(--radius)',
};
const sunkStyle: React.CSSProperties = {
  background: 'var(--surface-sunk)',
  border: '0.5px solid var(--line)',
  borderRadius: 'var(--radius)',
};
const inputStyle: React.CSSProperties = {
  height: '32px',
  background: 'var(--surface-sunk)',
  border: '0.5px solid var(--line)',
  borderRadius: 'var(--radius)',
  color: 'var(--ink)',
};
const sectionLabel: React.CSSProperties = { color: 'var(--muted-2)' };
const mutedText: React.CSSProperties = { color: 'var(--muted)' };

export default function RuleBuilderPage({ initialRule }: BuilderProps = {}) {
  const router = useRouter();
  const editing = Boolean(initialRule);
  const initialConfig = initialRule ? parseRuleConfig(initialRule.config) : null;
  const initialType = (initialRule?.ruleType as RuleType) || 'classification';
  const initialTemplate = templateForType(initialType);

  const [selectedType, setSelectedType] = useState<RuleType>(initialType);
  const template = useMemo(() => templateForType(selectedType), [selectedType]);
  const [title, setTitle] = useState(initialRule?.title ?? initialTemplate.defaults.title);
  const [conditionField, setConditionField] = useState<string>(
    initialRule?.conditionField ?? initialTemplate.defaults.field,
  );
  const [operator, setOperator] = useState<Operator>(
    (initialRule?.operator as Operator) ?? initialTemplate.defaults.operator,
  );
  const [conditionValue, setConditionValue] = useState(
    initialRule?.conditionValue ?? initialTemplate.defaults.value,
  );
  const [action, setAction] = useState<Action>((initialRule?.action as Action) ?? initialTemplate.defaults.action);
  const [severity, setSeverity] = useState<Severity>(
    (initialRule?.severity as Severity) ?? initialTemplate.defaults.severity,
  );
  const [config, setConfig] = useState<Record<string, unknown>>(
    initialConfig ?? { ...initialTemplate.defaults.config },
  );
  const [scopeMode, setScopeMode] = useState<ScopeMode>(
    initialRule && initialConfig
      ? inferScopeMode(initialRule.operator, initialConfig)
      : initialTemplate.defaults.scopeMode,
  );
  const [active, setActive] = useState(initialRule?.active ?? true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [dynamicSensitivities, setDynamicSensitivities] = useState<string[]>([]);
  const [dynamicTags, setDynamicTags] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/metadata').then(async (r) => {
      if (!r.ok) return;
      const data = (await r.json()) as { sensitivityLevels: string[]; tags: string[] };
      if (cancelled) return;
      setDynamicSensitivities(data.sensitivityLevels);
      setDynamicTags(data.tags);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  async function addSensitivityLevel(level: string) {
    const value = level.trim();
    if (!value) return;
    if (dynamicSensitivities.includes(value)) {
      setConditionValue(toggleMembership(conditionValue, value));
      return;
    }
    const response = await fetch('/api/metadata', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sensitivityLevel: value }),
    });
    if (response.ok) {
      const data = (await response.json()) as { sensitivityLevels: string[] };
      setDynamicSensitivities(data.sensitivityLevels);
    } else {
      setDynamicSensitivities((prev) => (prev.includes(value) ? prev : [...prev, value]));
    }
    setConditionValue(toggleMembership(conditionValue, value));
  }

  function addTagOption(tag: string) {
    const value = tag.trim();
    if (!value) return;
    setDynamicTags((prev) => (prev.includes(value) ? prev : [...prev, value]));
    setConditionValue(toggleMembership(conditionValue, value));
  }

  const selectedValues = splitValues(conditionValue);

  function chooseType(typeId: RuleType) {
    // No-op when user clicks the currently selected tile — otherwise we'd wipe
    // their in-flight edits (e.g. unchecked flags, modified chips) back to the
    // template defaults.
    if (typeId === selectedType) return;
    const next = templateForType(typeId);
    setSelectedType(next.id);
    setTitle(next.defaults.title);
    setConditionField(next.defaults.field);
    setOperator(next.defaults.operator);
    setConditionValue(next.defaults.value);
    setAction(next.defaults.action);
    setSeverity(next.defaults.severity);
    setConfig({ ...next.defaults.config });
    setScopeMode(next.defaults.scopeMode);
  }

  function changeScopeMode(mode: ScopeMode) {
    setScopeMode(mode);
    setOperator(operatorForScope(mode));
    if (mode === 'all') setConditionValue('all');
    else if (mode === 'tag') setConditionValue('Restricted');
    else setConditionValue('/hr/**');
  }

  function patchConfig(patch: Record<string, unknown>) {
    setConfig((prev) => ({ ...prev, ...patch }));
  }

  const description = describeRule({ type: selectedType, action, conditionValue, config, scopeMode });

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError('');

    const payload = {
      title,
      vaultId: editing ? undefined : null,
      active,
      ruleType: selectedType,
      conditionField,
      operator,
      conditionValue,
      action,
      severity,
      config: { version: 1, type: selectedType, scopeMode, ...config },
      icon: template.iconName,
      color: template.color,
      description,
    };

    const url = editing ? `/api/rules/${initialRule?.id}` : '/api/rules';
    const method = editing ? 'PATCH' : 'POST';
    const response = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const data = await response.json().catch(() => null);
      setError(data?.error || (editing ? 'Could not save changes' : 'Could not create rule'));
      setSaving(false);
      return;
    }

    setSaving(false);
    router.replace('/rules');
    router.refresh();
  }

  const availableActions = actionsForType[selectedType];
  const showActionPicker = availableActions.length > 1;

  return (
    <form onSubmit={handleSubmit} className="flex flex-col h-full p-4 min-w-0">
      <div className="flex items-center gap-3 mb-5 shrink-0">
        <Link href="/rules" className="btn" style={{ padding: '6px 8px' }}>
          <ArrowLeft size={14} />
        </Link>
        <div className="flex-1 min-w-0">
          <div className="text-[15px] font-semibold tracking-tight">{editing ? 'Edit rule' : 'New reusable rule'}</div>
          <div className="text-[11px]" style={mutedText}>
            {editing
              ? 'Update this policy. Changes apply to future agent requests immediately.'
              : 'Build a structured policy that AI agents must satisfy before reading or acting on a document.'}
          </div>
        </div>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          <Check size={13} /> {saving ? (editing ? 'Saving...' : 'Creating...') : editing ? 'Save changes' : 'Create rule'}
        </button>
      </div>

      <div className="grid gap-4 flex-1 min-h-0" style={{ gridTemplateColumns: 'minmax(220px, 280px) minmax(0, 1fr)' }}>
        <div className="flex flex-col gap-2 min-w-0 min-h-0 overflow-y-auto pr-1">
          {ruleTemplates.map((item) => {
            const Icon = iconMap[item.iconName] || Shield;
            const selected = item.id === selectedType;
            return (
              <button
                type="button"
                key={item.id}
                onClick={() => chooseType(item.id)}
                className="text-left p-3"
                style={{
                  background: selected ? 'var(--surface-sunk)' : 'var(--surface)',
                  border: selected ? '0.5px solid var(--accent)' : '0.5px solid var(--line)',
                  borderRadius: 'var(--radius)',
                  color: 'var(--ink)',
                }}
              >
                <div className="flex items-center gap-2 mb-1">
                  <Icon size={15} />
                  <span className="text-[13px] font-medium">{item.label}</span>
                </div>
                <div className="text-[11.5px] leading-relaxed" style={mutedText}>
                  {item.description}
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-4 min-w-0 min-h-0 overflow-y-auto pr-1">
          <div className="p-4" style={sectionStyle}>
            <div className="flex items-center justify-between mb-3">
              <div className="text-[11px] font-semibold uppercase tracking-wider" style={sectionLabel}>
                {template.label} rule
              </div>
              <span className="chip chip-info">{template.label}</span>
            </div>

            <label className="flex flex-col gap-1.5 mb-3">
              <span className="text-[11px] font-semibold uppercase tracking-wider" style={sectionLabel}>
                Rule name
              </span>
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                required
                className="px-3 w-full"
                style={inputStyle}
              />
            </label>

            <div className="p-3 mb-3" style={sunkStyle}>
              <div className="text-[11px] font-semibold uppercase tracking-wider mb-1" style={sectionLabel}>
                What this rule does
              </div>
              <div className="text-[12.5px]" style={{ color: 'var(--ink-2)' }}>
                {description}
              </div>
            </div>

            {selectedType === 'classification' && (
              <ClassificationPanel
                conditionField={conditionField}
                onConditionField={setConditionField}
                operator={operator}
                onOperator={setOperator}
                conditionValue={conditionValue}
                onConditionValue={setConditionValue}
                selectedValues={selectedValues}
                sensitivityOptions={dynamicSensitivities.length ? dynamicSensitivities : sensitivityOptions}
                tagOptions={dynamicTags.length ? dynamicTags : tagOptions}
                onAddSensitivity={addSensitivityLevel}
                onAddTag={addTagOption}
              />
            )}

            {selectedType === 'data-detector' && (
              <DataDetectorPanel
                operator={operator}
                onOperator={setOperator}
                conditionValue={conditionValue}
                onConditionValue={setConditionValue}
                selectedValues={selectedValues}
                action={action}
                config={config}
                onConfigPatch={patchConfig}
              />
            )}

            {selectedType === 'path-pattern' && (
              <PathPatternPanel
                conditionValue={conditionValue}
                onConditionValue={setConditionValue}
                operator={operator}
                onOperator={setOperator}
                config={config}
                onConfigPatch={patchConfig}
              />
            )}

            {selectedType === 'operation' && (
              <OperationPanel
                conditionValue={conditionValue}
                onConditionValue={setConditionValue}
                selectedValues={selectedValues}
              />
            )}

            {selectedType === 'rate-limit' && (
              <RateLimitPanel
                conditionValue={conditionValue}
                onConditionValue={setConditionValue}
                config={config}
                onConfigPatch={patchConfig}
              />
            )}

            {selectedType === 'time-window' && (
              <TimeWindowPanel conditionValue={conditionValue} onConditionValue={setConditionValue} />
            )}

            {selectedType === 'read-scope' && (
              <ReadScopePanel
                config={config}
                onConfigPatch={patchConfig}
                scopeMode={scopeMode}
                onScopeMode={changeScopeMode}
                conditionValue={conditionValue}
                onConditionValue={setConditionValue}
                selectedValues={selectedValues}
                tagOptionsDynamic={dynamicTags}
                sensitivityOptionsDynamic={dynamicSensitivities}
                onAddTag={addTagOption}
              />
            )}

            {selectedType === 'copy-protection' && (
              <CopyProtectionPanel
                config={config}
                onConfigPatch={patchConfig}
                scopeMode={scopeMode}
                onScopeMode={changeScopeMode}
                conditionValue={conditionValue}
                onConditionValue={setConditionValue}
                selectedValues={selectedValues}
                tagOptionsDynamic={dynamicTags}
                sensitivityOptionsDynamic={dynamicSensitivities}
                onAddTag={addTagOption}
              />
            )}

            {selectedType === 'session-ttl' && (
              <SessionTtlPanel
                config={config}
                onConfigPatch={patchConfig}
                scopeMode={scopeMode}
                onScopeMode={changeScopeMode}
                conditionValue={conditionValue}
                onConditionValue={setConditionValue}
                selectedValues={selectedValues}
                tagOptionsDynamic={dynamicTags}
                sensitivityOptionsDynamic={dynamicSensitivities}
                onAddTag={addTagOption}
              />
            )}
          </div>

          <div className="grid gap-4 items-start" style={{ gridTemplateColumns: 'minmax(0, 1.25fr) minmax(260px, 0.75fr)' }}>
            <div className="p-4" style={sectionStyle}>
              <div className="text-[11px] font-semibold uppercase tracking-wider mb-3" style={sectionLabel}>
                Enforcement action
              </div>
              {showActionPicker ? (
                <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
                  {availableActions.map((id) => {
                    const meta = actionMeta[id];
                    const selected = id === action;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setAction(id)}
                        className="text-left p-2.5 min-w-0"
                        style={{
                          background: selected ? 'var(--surface-sunk)' : 'transparent',
                          border: selected ? '0.5px solid var(--accent)' : '0.5px solid var(--line)',
                          borderRadius: 'var(--radius)',
                          color: 'var(--ink)',
                        }}
                      >
                        <div className="flex items-center gap-2 mb-1 min-w-0">
                          <span className="text-[12.5px] font-medium tracking-tight truncate">{meta.label}</span>
                          <span className={selected ? 'chip chip-accent' : 'chip'}>{meta.chip}</span>
                        </div>
                        <div className="text-[11px] leading-snug" style={mutedText}>
                          {meta.description}
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="p-3" style={sunkStyle}>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[12.5px] font-medium tracking-tight">{actionMeta[action].label}</span>
                    <span className="chip chip-accent">{actionMeta[action].chip}</span>
                  </div>
                  <div className="text-[11.5px] leading-snug" style={mutedText}>
                    {actionMeta[action].description}
                  </div>
                </div>
              )}

              {action === 'require_approval' && (
                <div className="mt-3 p-3" style={sunkStyle}>
                  <div className="text-[11px] font-semibold uppercase tracking-wider mb-2" style={sectionLabel}>
                    Re-ask after approval
                  </div>
                  <div className="text-[11.5px] mb-2" style={mutedText}>
                    Once a human approves a request, how long should that approval stay valid before the agent must ask again for the same document + operation?
                  </div>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {[
                      { label: 'Every time', seconds: 0 },
                      { label: '10 minutes', seconds: 600 },
                      { label: '1 hour', seconds: 3600 },
                      { label: '24 hours', seconds: 86400 },
                      { label: '7 days', seconds: 604800 },
                    ].map((preset) => {
                      const isSelected =
                        !config.approvalBypassForever && Number(config.approvalBypassSeconds ?? 600) === preset.seconds;
                      return (
                        <button
                          key={preset.seconds}
                          type="button"
                          className={isSelected ? 'chip chip-accent' : 'chip'}
                          style={{ height: 26, padding: '0 9px' }}
                          onClick={() =>
                            patchConfig({ approvalBypassSeconds: preset.seconds, approvalBypassForever: false })
                          }
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      className={config.approvalBypassForever ? 'chip chip-accent' : 'chip'}
                      style={{ height: 26, padding: '0 9px' }}
                      onClick={() => patchConfig({ approvalBypassForever: true })}
                    >
                      Approve forever
                    </button>
                  </div>
                  {!config.approvalBypassForever && (
                    <label className="flex items-center gap-2 text-[11.5px]" style={{ color: 'var(--ink-2)' }}>
                      <span>Custom (seconds):</span>
                      <input
                        type="number"
                        min={0}
                        value={Number(config.approvalBypassSeconds ?? 600)}
                        onChange={(e) =>
                          patchConfig({
                            approvalBypassSeconds: Math.max(0, Number(e.target.value) || 0),
                            approvalBypassForever: false,
                          })
                        }
                        style={{
                          width: 110,
                          height: 26,
                          padding: '0 8px',
                          fontSize: 12,
                          border: '0.5px solid var(--line)',
                          borderRadius: 'var(--radius)',
                          background: 'var(--surface)',
                        }}
                      />
                    </label>
                  )}
                </div>
              )}
            </div>

            <div className="p-4 flex flex-col gap-4 min-w-0" style={sectionStyle}>
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider mb-3" style={sectionLabel}>
                  Severity
                </div>
                <div className="flex flex-wrap gap-2">
                  {severityOptions.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      className={severity === option.value ? `chip ${option.className}` : 'chip'}
                      style={{ height: '26px', padding: '0 9px' }}
                      onClick={() => setSeverity(option.value)}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center gap-2 text-[12.5px]" style={{ color: 'var(--ink-2)' }}>
                <input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} />
                Enable rule immediately
              </label>

              <div className="p-3" style={sunkStyle}>
                <div className="text-[11px] font-semibold uppercase tracking-wider mb-2" style={sectionLabel}>
                  Policy expression
                </div>
                <div className="font-mono text-[11.5px] leading-relaxed break-words whitespace-pre-line" style={{ color: 'var(--ink-2)' }}>
                  {formatPolicyExpression({ type: selectedType, action, conditionValue, config, scopeMode })}
                </div>
              </div>

              {error && (
                <div className="text-[12px]" style={{ color: 'var(--err)' }}>
                  {error}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}

function FieldShell({ label, children }: FieldShellProps) {
  return (
    <div className="flex flex-col gap-1.5 min-w-0">
      <span className="text-[11px] font-semibold uppercase tracking-wider" style={sectionLabel}>
        {label}
      </span>
      {children}
    </div>
  );
}

function ChipGroup({ options, selected, onToggle }: ChipGroupProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => {
        const isSelected = selected.includes(option);
        return (
          <button
            key={option}
            type="button"
            className={isSelected ? 'chip chip-accent' : 'chip'}
            style={{ height: '26px', padding: '0 9px' }}
            onClick={() => onToggle(option)}
          >
            {option}
          </button>
        );
      })}
    </div>
  );
}

function RadioRow({ options, value, onChange }: RadioRowProps) {
  return (
    <div className="flex flex-col gap-1.5">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            className="text-left p-2.5"
            style={{
              background: selected ? 'var(--surface-sunk)' : 'transparent',
              border: selected ? '0.5px solid var(--accent)' : '0.5px solid var(--line)',
              borderRadius: 'var(--radius)',
              color: 'var(--ink)',
            }}
          >
            <div className="flex items-center gap-2">
              <span
                className="rounded-full"
                style={{
                  width: 12,
                  height: 12,
                  border: '1.5px solid var(--accent)',
                  background: selected ? 'var(--accent)' : 'transparent',
                  flexShrink: 0,
                }}
              />
              <span className="text-[12.5px] font-medium">{option.label}</span>
            </div>
            {option.hint && (
              <div className="text-[11px] mt-0.5 ml-5" style={mutedText}>
                {option.hint}
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}

function ScopePicker({
  scopeMode,
  onScopeMode,
  conditionValue,
  onConditionValue,
  selectedValues,
  allowPath,
  tagOptions: tagOptionsProp,
  sensitivityOptions: sensitivityOptionsProp,
  onAddTag,
}: ScopePickerProps) {
  const tags = tagOptionsProp && tagOptionsProp.length ? tagOptionsProp : tagOptions;
  const sensitivities = sensitivityOptionsProp && sensitivityOptionsProp.length ? sensitivityOptionsProp : sensitivityOptions;
  const merged = Array.from(new Set([...tags, ...sensitivities]));
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');

  function commitAdd() {
    const value = draft.trim();
    if (value) {
      if (onAddTag) onAddTag(value);
      onConditionValue(toggleMembership(conditionValue, value));
    }
    setDraft('');
    setAdding(false);
  }

  return (
    <FieldShell label="Applies to">
      <div className="flex flex-wrap gap-2 mb-2">
        <button
          type="button"
          className={scopeMode === 'all' ? 'chip chip-accent' : 'chip'}
          style={{ height: '26px', padding: '0 9px' }}
          onClick={() => onScopeMode('all')}
        >
          All documents
        </button>
        <button
          type="button"
          className={scopeMode === 'tag' ? 'chip chip-accent' : 'chip'}
          style={{ height: '26px', padding: '0 9px' }}
          onClick={() => onScopeMode('tag')}
        >
          Tagged documents
        </button>
        {allowPath && (
          <button
            type="button"
            className={scopeMode === 'path' ? 'chip chip-accent' : 'chip'}
            style={{ height: '26px', padding: '0 9px' }}
            onClick={() => onScopeMode('path')}
          >
            Path pattern
          </button>
        )}
      </div>
      {scopeMode === 'tag' && (
        <div className="flex flex-wrap gap-2 items-center">
          {merged.map((option) => {
            const isSelected = selectedValues.includes(option);
            return (
              <button
                key={option}
                type="button"
                className={isSelected ? 'chip chip-accent' : 'chip'}
                style={{ height: '26px', padding: '0 9px' }}
                onClick={() => onConditionValue(toggleMembership(conditionValue, option))}
              >
                {option}
              </button>
            );
          })}
          {adding ? (
            <span style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}>
              <input
                autoFocus
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    commitAdd();
                  }
                  if (e.key === 'Escape') {
                    setAdding(false);
                    setDraft('');
                  }
                }}
                placeholder="New tag"
                style={{ height: 26, padding: '0 9px', fontSize: 12, border: '0.5px solid var(--line)', borderRadius: 'var(--radius)', background: 'var(--surface-sunk)' }}
              />
              <button type="button" className="chip" style={{ height: 26 }} onClick={commitAdd}>
                Save
              </button>
            </span>
          ) : (
            <button type="button" className="chip" style={{ height: 26, padding: '0 9px' }} onClick={() => setAdding(true)}>
              + Add
            </button>
          )}
        </div>
      )}
      {scopeMode === 'path' && (
        <input
          value={conditionValue}
          onChange={(event) => onConditionValue(event.target.value)}
          required
          placeholder="/hr/payroll/**"
          className="px-3 w-full"
          style={inputStyle}
        />
      )}
      {scopeMode === 'all' && (
        <div className="text-[11.5px]" style={mutedText}>
          Applies to every document in vaults that import this rule.
        </div>
      )}
    </FieldShell>
  );
}

function ClassificationPanel({
  conditionField,
  onConditionField,
  operator,
  onOperator,
  conditionValue,
  onConditionValue,
  selectedValues,
  sensitivityOptions: sensitivityOptionsProp,
  tagOptions: tagOptionsProp,
  onAddSensitivity,
  onAddTag,
}: ClassificationPanelProps & {
  sensitivityOptions: string[];
  tagOptions: string[];
  onAddSensitivity: (value: string) => void;
  onAddTag: (value: string) => void;
}) {
  const isTags = conditionField === 'document.tags';
  const options = isTags ? tagOptionsProp : sensitivityOptionsProp;
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');

  function commitAdd() {
    const value = draft.trim();
    if (!value) {
      setAdding(false);
      return;
    }
    if (isTags) onAddTag(value);
    else onAddSensitivity(value);
    setDraft('');
    setAdding(false);
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
        <FieldShell label="Match field">
          <select
            value={conditionField}
            onChange={(event) => {
              onConditionField(event.target.value);
              onConditionValue('');
            }}
            className="px-3 w-full"
            style={inputStyle}
          >
            <option value="document.sensitivity">Document sensitivity</option>
            <option value="document.tags">Document tags</option>
          </select>
        </FieldShell>
        <FieldShell label="Match behavior">
          <select
            value={operator}
            onChange={(event) => {
              const next = event.target.value as Operator;
              onOperator(next);
              if (next === 'equals' || next === 'not_equals') {
                // single-value operators: collapse to the first selected chip if multiple
                const first = selectedValues[0] ?? '';
                if (selectedValues.length !== 1) onConditionValue(first);
              }
            }}
            className="px-3 w-full"
            style={inputStyle}
          >
            <option value="in">matches any selected value</option>
            <option value="equals">is exactly one value</option>
            <option value="not_equals">is not this value</option>
          </select>
        </FieldShell>
      </div>
      <FieldShell label={isTags ? 'Tags (from your documents)' : 'Sensitivity levels (from your documents)'}>
        <div className="flex flex-wrap gap-2 items-center">
          {options.map((option) => {
            const isSelected = selectedValues.includes(option);
            return (
              <button
                key={option}
                type="button"
                className={isSelected ? 'chip chip-accent' : 'chip'}
                style={{ height: '26px', padding: '0 9px' }}
                onClick={() => {
                  if (operator === 'equals' || operator === 'not_equals') {
                    // single-select semantics: replace the value entirely
                    onConditionValue(isSelected ? '' : option);
                  } else {
                    const next = toggleMembership(conditionValue, option);
                    onConditionValue(next);
                    // If the user just added a 2nd value while operator says "exactly one", auto-promote to "in"
                    const nextCount = next.split(',').map((v) => v.trim()).filter(Boolean).length;
                    if (nextCount > 1 && operator !== 'in') onOperator('in' as Operator);
                  }
                }}
              >
                {option}
              </button>
            );
          })}
          {adding ? (
            <span style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}>
              <input
                autoFocus
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    commitAdd();
                  }
                  if (e.key === 'Escape') {
                    setAdding(false);
                    setDraft('');
                  }
                }}
                placeholder={isTags ? 'New tag' : 'New level'}
                style={{
                  height: 26,
                  padding: '0 9px',
                  fontSize: 12,
                  border: '0.5px solid var(--line)',
                  borderRadius: 'var(--radius)',
                  background: 'var(--surface-sunk)',
                }}
              />
              <button type="button" className="chip" style={{ height: 26 }} onClick={commitAdd}>
                Save
              </button>
            </span>
          ) : (
            <button
              type="button"
              className="chip"
              style={{ height: 26, padding: '0 9px', cursor: 'pointer' }}
              onClick={() => setAdding(true)}
            >
              + Add
            </button>
          )}
        </div>
      </FieldShell>
    </div>
  );
}

function DataDetectorPanel({
  operator,
  onOperator,
  conditionValue,
  onConditionValue,
  selectedValues,
  action,
  config,
  onConfigPatch,
}: DataDetectorPanelProps) {
  const redactTypes = (config.redactTypes as string[]) || [];

  return (
    <div className="flex flex-col gap-3">
      <FieldShell label="Match behavior">
        <select
          value={operator}
          onChange={(event) => onOperator(event.target.value as Operator)}
          className="px-3 w-full max-w-[320px]"
          style={inputStyle}
        >
          <option value="contains">contains any selected data type</option>
          <option value="in">is limited to selected data types</option>
        </select>
      </FieldShell>
      <FieldShell label="Detected data types">
        <ChipGroup
          options={detectedDataOptions}
          selected={selectedValues}
          onToggle={(option) => onConditionValue(toggleMembership(conditionValue, option))}
        />
      </FieldShell>
      {action === 'redact_then_allow' && (
        <FieldShell label="Redact these from agent responses">
          <ChipGroup
            options={detectedDataOptions}
            selected={redactTypes}
            onToggle={(option) => {
              const next = new Set(redactTypes);
              if (next.has(option)) next.delete(option);
              else next.add(option);
              onConfigPatch({ redactTypes: Array.from(next) });
            }}
          />
        </FieldShell>
      )}
    </div>
  );
}

function PathPatternPanel({
  conditionValue,
  onConditionValue,
}: PathPatternPanelProps) {
  const phrases = conditionValue
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);
  const [draft, setDraft] = useState('');

  function commit(value: string) {
    const v = value.trim();
    if (!v) return;
    if (phrases.includes(v)) {
      setDraft('');
      return;
    }
    onConditionValue([...phrases, v].join(', '));
    setDraft('');
  }

  function remove(value: string) {
    onConditionValue(phrases.filter((p) => p !== value).join(', '));
  }

  return (
    <div className="flex flex-col gap-3">
      <FieldShell label="Phrases to scan for inside the document">
        <div
          className="px-2 py-2 flex flex-wrap gap-1.5 items-center"
          style={{
            background: 'var(--surface-sunk)',
            border: '0.5px solid var(--line)',
            borderRadius: 'var(--radius)',
            minHeight: 36,
          }}
        >
          {phrases.map((phrase) => (
            <span
              key={phrase}
              className="chip chip-info"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 4, height: 24, padding: '0 8px' }}
            >
              {phrase}
              <button
                type="button"
                onClick={() => remove(phrase)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: 0, lineHeight: 0 }}
                aria-label={`remove ${phrase}`}
              >
                ×
              </button>
            </span>
          ))}
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                commit(draft);
              }
              if (e.key === 'Backspace' && draft === '' && phrases.length > 0) {
                remove(phrases[phrases.length - 1]);
              }
            }}
            onBlur={() => draft && commit(draft)}
            placeholder={phrases.length === 0 ? 'Type a phrase and press Enter (e.g. "salary", "ssn", "merger")' : 'Add another'}
            style={{
              flex: 1,
              minWidth: 180,
              height: 24,
              border: 'none',
              outline: 'none',
              background: 'transparent',
              fontSize: 12.5,
              color: 'var(--ink)',
            }}
          />
        </div>
      </FieldShell>
      <div className="text-[11.5px]" style={{ color: 'var(--muted)' }}>
        The rule fires when the document&apos;s extracted text contains any of these phrases (case-insensitive). The enforcement action above decides what happens then.
      </div>
    </div>
  );
}

function OperationPanel({ conditionValue, onConditionValue, selectedValues }: OperationPanelProps) {
  return (
    <div className="flex flex-col gap-3">
      <FieldShell label="Operations to control">
        <ChipGroup
          options={operationOptions}
          selected={selectedValues}
          onToggle={(option) => onConditionValue(toggleMembership(conditionValue, option))}
        />
      </FieldShell>
    </div>
  );
}

function RateLimitPanel({ conditionValue, onConditionValue }: RateLimitPanelProps) {
  return (
    <div className="flex flex-col gap-3">
      <FieldShell label="Hourly read limit">
        <div className="grid gap-2 max-w-[320px]" style={{ gridTemplateColumns: 'minmax(0, 1fr) 110px' }}>
          <input
            type="number"
            min="1"
            value={conditionValue}
            onChange={(event) => onConditionValue(event.target.value)}
            required
            className="px-3 w-full min-w-0"
            style={inputStyle}
          />
          <div className="px-3 flex items-center text-[12px]" style={{ ...sunkStyle, color: 'var(--muted)' }}>
            reads per hour
          </div>
        </div>
      </FieldShell>
      <div className="text-[11.5px]" style={{ color: 'var(--muted)' }}>
        The limit is enforced across the vault this rule is attached to — every agent and key together share this counter.
      </div>
    </div>
  );
}

function TimeWindowPanel({ conditionValue, onConditionValue }: TimeWindowPanelProps) {
  const parsed = parseTimeWindow(conditionValue);
  const [days, setDays] = useState<Set<string>>(new Set(parsed.days));
  const [start, setStart] = useState<string>(parsed.start);
  const [end, setEnd] = useState<string>(parsed.end);

  function commit(nextDays: Set<string>, nextStart: string, nextEnd: string) {
    const ordered = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].filter((d) => nextDays.has(d));
    const dayPart = ordered.length === 7 ? 'Mon-Sun' : ordered.join(',');
    onConditionValue(`${dayPart} ${nextStart}-${nextEnd}`);
  }

  function toggleDay(day: string) {
    const next = new Set(days);
    if (next.has(day)) next.delete(day);
    else next.add(day);
    setDays(next);
    commit(next, start, end);
  }

  function applyPreset(preset: 'weekdays' | 'weekends' | 'all') {
    const next =
      preset === 'weekdays'
        ? new Set(['Mon', 'Tue', 'Wed', 'Thu', 'Fri'])
        : preset === 'weekends'
          ? new Set(['Sat', 'Sun'])
          : new Set(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);
    setDays(next);
    commit(next, start, end);
  }

  const dayOrder = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  return (
    <div className="flex flex-col gap-3">
      <FieldShell label="Days">
        <div className="flex flex-wrap gap-2 items-center">
          {dayOrder.map((d) => {
            const isOn = days.has(d);
            return (
              <button
                key={d}
                type="button"
                className={isOn ? 'chip chip-accent' : 'chip'}
                style={{ height: 26, padding: '0 9px' }}
                onClick={() => toggleDay(d)}
              >
                {d}
              </button>
            );
          })}
          <span style={{ width: 12 }} />
          <button type="button" className="chip" style={{ height: 26, padding: '0 9px' }} onClick={() => applyPreset('weekdays')}>
            Weekdays
          </button>
          <button type="button" className="chip" style={{ height: 26, padding: '0 9px' }} onClick={() => applyPreset('weekends')}>
            Weekends
          </button>
          <button type="button" className="chip" style={{ height: 26, padding: '0 9px' }} onClick={() => applyPreset('all')}>
            All days
          </button>
        </div>
      </FieldShell>
      <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', maxWidth: 480 }}>
        <FieldShell label="Start time">
          <input
            type="time"
            value={start}
            onChange={(e) => {
              setStart(e.target.value);
              commit(days, e.target.value, end);
            }}
            className="px-3 w-full"
            style={inputStyle}
          />
        </FieldShell>
        <FieldShell label="End time">
          <input
            type="time"
            value={end}
            onChange={(e) => {
              setEnd(e.target.value);
              commit(days, start, e.target.value);
            }}
            className="px-3 w-full"
            style={inputStyle}
          />
        </FieldShell>
      </div>
      <div className="text-[11.5px]" style={{ color: 'var(--muted)' }}>
        Requests are denied outside these hours on the selected days. The agent&apos;s clock is the server&apos;s clock.
      </div>
    </div>
  );
}

function parseTimeWindow(value: string): { days: string[]; start: string; end: string } {
  const dayOrder = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const timeMatch = value.match(/(\d{2}):(\d{2})-(\d{2}):(\d{2})/);
  const start = timeMatch ? `${timeMatch[1]}:${timeMatch[2]}` : '09:00';
  const end = timeMatch ? `${timeMatch[3]}:${timeMatch[4]}` : '18:00';
  const prefix = value.replace(/\d{2}:\d{2}-\d{2}:\d{2}.*/, '').trim();
  if (!prefix || /^Mon-Sun$/i.test(prefix) || /^All$/i.test(prefix)) return { days: dayOrder, start, end };
  if (/^Mon-Fri$/i.test(prefix)) return { days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], start, end };
  if (/^Mon-Sat$/i.test(prefix)) return { days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], start, end };
  if (/^Sat-Sun$/i.test(prefix)) return { days: ['Sat', 'Sun'], start, end };
  const tokens = prefix.split(/[,\s]+/).map((t) => t.trim()).filter(Boolean);
  const days = tokens.filter((t) => dayOrder.some((d) => d.toLowerCase() === t.toLowerCase())).map((t) => dayOrder.find((d) => d.toLowerCase() === t.toLowerCase()) as string);
  return { days: days.length ? days : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], start, end };
}

function ReadScopePanel({
  config,
  onConfigPatch,
  scopeMode,
  onScopeMode,
  conditionValue,
  onConditionValue,
  selectedValues,
  tagOptionsDynamic,
  sensitivityOptionsDynamic,
  onAddTag,
}: CapabilityPanelProps) {
  const capability = (config.capability as string) || 'content';
  const maxPages = Number(config.maxPages) || 5;

  return (
    <div className="flex flex-col gap-3">
      <FieldShell label="Capability the agent receives">
        <RadioRow
          value={capability}
          onChange={(value) => onConfigPatch({ capability: value })}
          options={[
            { value: 'metadata', label: 'Metadata only', hint: 'Agent gets the document card (title, tags, modified). No body.' },
            { value: 'content', label: 'Full content', hint: 'Agent receives the full extracted text or rendered body.' },
            { value: 'excerpt', label: 'Excerpt only', hint: 'Agent receives at most the first N pages, server-truncated.' },
          ]}
        />
      </FieldShell>
      {capability === 'excerpt' && (
        <FieldShell label="Maximum pages returned">
          <div className="grid gap-2 max-w-[280px]" style={{ gridTemplateColumns: 'minmax(0, 1fr) 90px' }}>
            <input
              type="number"
              min="1"
              max="100"
              value={maxPages}
              onChange={(event) => onConfigPatch({ maxPages: Number(event.target.value) })}
              className="px-3 w-full min-w-0"
              style={inputStyle}
            />
            <div className="px-3 flex items-center text-[12px]" style={{ ...sunkStyle, color: 'var(--muted)' }}>
              pages
            </div>
          </div>
        </FieldShell>
      )}
      <ScopePicker
        scopeMode={scopeMode}
        onScopeMode={onScopeMode}
        conditionValue={conditionValue}
        onConditionValue={onConditionValue}
        selectedValues={selectedValues}
        allowPath={false}
        tagOptions={tagOptionsDynamic}
        sensitivityOptions={sensitivityOptionsDynamic}
        onAddTag={onAddTag}
      />
    </div>
  );
}

function CopyProtectionPanel({
  config,
  onConfigPatch,
  scopeMode,
  onScopeMode,
  conditionValue,
  onConditionValue,
  selectedValues,
  tagOptionsDynamic,
  sensitivityOptionsDynamic,
  onAddTag,
}: CapabilityPanelProps) {
  const flags = [
    { key: 'noDownload', label: 'Block downloads', hint: 'Reject the /download endpoint so agents cannot fetch the raw file.' },
    { key: 'watermark', label: 'Add watermark', hint: 'Stamp the agent ID and timestamp into rendered text responses.' },
  ];

  return (
    <div className="flex flex-col gap-3">
      <FieldShell label="Capabilities to enforce">
        <div className="flex flex-col gap-2">
          {flags.map((flag) => {
            const checked = Boolean(config[flag.key]);
            return (
              <label
                key={flag.key}
                className="flex items-start gap-2.5 p-2.5"
                style={{
                  background: checked ? 'var(--surface-sunk)' : 'transparent',
                  border: checked ? '0.5px solid var(--accent)' : '0.5px solid var(--line)',
                  borderRadius: 'var(--radius)',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(event) => onConfigPatch({ [flag.key]: event.target.checked })}
                  style={{ marginTop: 2 }}
                />
                <div>
                  <div className="text-[12.5px] font-medium">{flag.label}</div>
                  <div className="text-[11px]" style={mutedText}>
                    {flag.hint}
                  </div>
                </div>
              </label>
            );
          })}
        </div>
      </FieldShell>
      <ScopePicker
        scopeMode={scopeMode}
        onScopeMode={onScopeMode}
        conditionValue={conditionValue}
        onConditionValue={onConditionValue}
        selectedValues={selectedValues}
        allowPath={false}
        tagOptions={tagOptionsDynamic}
        sensitivityOptions={sensitivityOptionsDynamic}
        onAddTag={onAddTag}
      />
    </div>
  );
}

function SessionTtlPanel({
  config,
  onConfigPatch,
  scopeMode,
  onScopeMode,
  conditionValue,
  onConditionValue,
  selectedValues,
  tagOptionsDynamic,
  sensitivityOptionsDynamic,
  onAddTag,
}: CapabilityPanelProps) {
  const ttlSeconds = Number(config.ttlSeconds) || 900;

  return (
    <div className="flex flex-col gap-3">
      <FieldShell label="Lease duration">
        <div className="flex flex-wrap gap-2 mb-2">
          {ttlPresets.map((preset) => (
            <button
              key={preset.seconds}
              type="button"
              className={ttlSeconds === preset.seconds ? 'chip chip-accent' : 'chip'}
              style={{ height: '26px', padding: '0 9px' }}
              onClick={() => onConfigPatch({ ttlSeconds: preset.seconds })}
            >
              {preset.label}
            </button>
          ))}
        </div>
        <div className="grid gap-2 max-w-[280px]" style={{ gridTemplateColumns: 'minmax(0, 1fr) 110px' }}>
          <input
            type="number"
            min="30"
            step="30"
            value={ttlSeconds}
            onChange={(event) => onConfigPatch({ ttlSeconds: Number(event.target.value) })}
            className="px-3 w-full min-w-0"
            style={inputStyle}
          />
          <div className="px-3 flex items-center text-[12px]" style={{ ...sunkStyle, color: 'var(--muted)' }}>
            seconds
          </div>
        </div>
      </FieldShell>
      <ScopePicker
        scopeMode={scopeMode}
        onScopeMode={onScopeMode}
        conditionValue={conditionValue}
        onConditionValue={onConditionValue}
        selectedValues={selectedValues}
        allowPath={false}
        tagOptions={tagOptionsDynamic}
        sensitivityOptions={sensitivityOptionsDynamic}
        onAddTag={onAddTag}
      />
    </div>
  );
}
