import { useEffect, useMemo, useRef, useState } from 'react';
import { useAtlas } from '@/state/atlasStore';
import { FILAMENT_BY_ID } from '@/data/filaments';

const LEVEL_LABEL: Record<string, string> = {
  filament: 'Branch',
  supercluster: 'Domain',
  galaxy: 'Field',
  star: 'Concept',
  system: 'Work',
};

export function CommandPalette() {
  const open = useAtlas((s) => s.searchOpen);
  const setOpen = useAtlas((s) => s.setSearchOpen);
  const runSearch = useAtlas((s) => s.runSearch);
  const focusNode = useAtlas((s) => s.focusNode);

  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const results = useMemo(() => (open ? runSearch(query) : []), [open, query, runSearch]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActive(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => setActive(0), [query]);

  if (!open) return null;

  const choose = (id: string) => {
    focusNode(id);
    setOpen(false);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') setOpen(false);
    else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === 'Enter' && results[active]) {
      choose(results[active].node.id);
    }
  };

  return (
    <div className="palette-backdrop" onClick={() => setOpen(false)}>
      <div className="palette" onClick={(e) => e.stopPropagation()}>
        <input
          ref={inputRef}
          className="palette-input"
          placeholder="Search the universe — a topic, work, person, or idea…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKey}
        />
        <div className="palette-results">
          {results.length === 0 && query && <div className="palette-empty">No matches. Try a broader term.</div>}
          {results.length === 0 && !query && (
            <div className="palette-hint">
              Try “quantum”, “Kubrick”, “Frankenstein”, “entropy”, or a whole branch like “physics”.
            </div>
          )}
          {results.map((r, i) => {
            const fil = FILAMENT_BY_ID[r.node.filamentId];
            return (
              <button
                key={r.node.id}
                className={`palette-item ${i === active ? 'active' : ''}`}
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(r.node.id)}
              >
                <span className="pi-dot" style={{ background: fil?.color }} />
                <span className="pi-label">{r.node.label}</span>
                <span className="pi-level">{LEVEL_LABEL[r.node.level]}</span>
                <span className="pi-branch" style={{ color: fil?.color }}>
                  {fil?.label}
                </span>
              </button>
            );
          })}
        </div>
        <div className="palette-foot">
          <span>↑↓ navigate</span>
          <span>↵ fly to</span>
          <span>esc close</span>
        </div>
      </div>
    </div>
  );
}
