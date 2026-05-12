'use client';

import { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';

export type Metadata = {
  sensitivity: string;
  tags: string[];
};

export default function MetadataPanel({
  sensitivity,
  tags,
  onChange,
}: {
  sensitivity: string;
  tags: string[];
  onChange: (next: Metadata) => void;
}) {
  const [levels, setLevels] = useState<string[]>([]);
  const [tagOptions, setTagOptions] = useState<string[]>([]);
  const [addingLevel, setAddingLevel] = useState(false);
  const [newLevel, setNewLevel] = useState('');
  const [tagInput, setTagInput] = useState('');

  useEffect(() => {
    let cancelled = false;
    fetch('/api/metadata').then(async (r) => {
      if (!r.ok) return;
      const data = (await r.json()) as { sensitivityLevels: string[]; tags: string[] };
      if (cancelled) return;
      setLevels(data.sensitivityLevels);
      setTagOptions(data.tags);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleAddLevel() {
    const value = newLevel.trim();
    if (!value) return;
    const response = await fetch('/api/metadata', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sensitivityLevel: value }),
    });
    if (response.ok) {
      const data = (await response.json()) as { sensitivityLevels: string[] };
      setLevels(data.sensitivityLevels);
      onChange({ sensitivity: value, tags });
    }
    setNewLevel('');
    setAddingLevel(false);
  }

  function addTag(value: string) {
    const v = value.trim();
    if (!v || tags.includes(v)) return;
    onChange({ sensitivity, tags: [...tags, v] });
    setTagInput('');
  }
  function removeTag(t: string) {
    onChange({ sensitivity, tags: tags.filter((x) => x !== t) });
  }

  return (
    <div
      style={{
        background: 'var(--surface)',
        border: '0.5px solid var(--line)',
        borderRadius: 'var(--radius)',
        padding: 12,
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}
    >
      <div>
        <div className="text-[11px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--muted-2)' }}>
          Sensitivity
        </div>
        <div className="flex flex-wrap gap-1.5">
          {levels.map((level) => (
            <button
              key={level}
              type="button"
              onClick={() => onChange({ sensitivity: level === sensitivity ? '' : level, tags })}
              className={`chip ${sensitivity === level ? 'chip-warn' : ''}`}
              style={{ cursor: 'pointer', border: sensitivity === level ? '1px solid var(--accent)' : '0.5px solid var(--line)' }}
            >
              {level}
            </button>
          ))}
          {addingLevel ? (
            <span style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}>
              <input
                autoFocus
                value={newLevel}
                onChange={(e) => setNewLevel(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAddLevel();
                  if (e.key === 'Escape') {
                    setAddingLevel(false);
                    setNewLevel('');
                  }
                }}
                placeholder="New level"
                style={{
                  height: 22,
                  padding: '0 8px',
                  fontSize: 11.5,
                  border: '0.5px solid var(--line)',
                  borderRadius: 'var(--radius)',
                  background: 'var(--surface)',
                }}
              />
              <button type="button" onClick={handleAddLevel} className="chip">
                Save
              </button>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setAddingLevel(true)}
              className="chip"
              style={{ cursor: 'pointer', display: 'inline-flex', gap: 3, alignItems: 'center' }}
            >
              <Plus size={11} /> Add
            </button>
          )}
        </div>
      </div>

      <div>
        <div className="text-[11px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--muted-2)' }}>
          Tags
        </div>
        <div className="flex flex-wrap gap-1.5 mb-1.5">
          {tags.map((t) => (
            <span key={t} className="chip chip-info" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              {t}
              <button
                type="button"
                onClick={() => removeTag(t)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: 0, lineHeight: 0 }}
              >
                <X size={10} />
              </button>
            </span>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5 mb-1.5">
          {tagOptions
            .filter((t) => !tags.includes(t))
            .map((t) => (
              <button key={t} type="button" onClick={() => addTag(t)} className="chip" style={{ cursor: 'pointer' }}>
                + {t}
              </button>
            ))}
        </div>
        <input
          value={tagInput}
          onChange={(e) => setTagInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addTag(tagInput);
            }
          }}
          placeholder="Type a tag and press Enter"
          style={{
            width: '100%',
            height: 28,
            padding: '0 10px',
            fontSize: 12.5,
            border: '0.5px solid var(--line)',
            borderRadius: 'var(--radius)',
            background: 'var(--surface)',
          }}
        />
      </div>
    </div>
  );
}
