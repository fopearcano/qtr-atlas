import { useAtlas } from '@/state/atlasStore';

/**
 * The branch legend + filter. Click a branch to isolate it; click it again (or
 * "All") to restore the full universe.
 */
export function FilamentLegend() {
  const filaments = useAtlas((s) => s.filaments);
  const filter = useAtlas((s) => s.filamentFilter);
  const soloFilament = useAtlas((s) => s.soloFilament);
  const focusNode = useAtlas((s) => s.focusNode);

  const soloed = filter.size === 1 ? [...filter][0] : null;

  return (
    <div className="legend">
      <button
        className={`legend-item all ${filter.size === 0 ? 'active' : ''}`}
        onClick={() => soloFilament(null)}
      >
        All branches
      </button>
      {filaments.map((f) => {
        const active = filter.size === 0 || filter.has(f.id);
        return (
          <button
            key={f.id}
            className={`legend-item ${active ? 'active' : 'dim'} ${soloed === f.id ? 'soloed' : ''}`}
            style={{ ['--dot' as string]: f.color }}
            title={`${f.summary}\n\nClick to isolate · double-click to fly there`}
            onClick={() => soloFilament(soloed === f.id ? null : f.id)}
            onDoubleClick={() => focusNode(f.id)}
          >
            <span className="dot" style={{ background: f.color }} />
            <span className="legend-label">
              {f.label}
              {f.epithet && <span className="legend-epithet"> · {f.epithet}</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}
