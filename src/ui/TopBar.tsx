import { useAtlas } from '@/state/atlasStore';
import { FILAMENT_BY_ID } from '@/data/filaments';

const LEVEL_LABEL: Record<string, string> = {
  filament: 'Branch',
  supercluster: 'Domain',
  galaxy: 'Field',
  star: 'Concept',
  system: 'Work',
};

function Breadcrumb() {
  const atlas = useAtlas((s) => s.atlas);
  const focusId = useAtlas((s) => s.focusId);
  const focusNode = useAtlas((s) => s.focusNode);

  const crumb = focusId ? atlas.breadcrumb(focusId) : [];

  return (
    <nav className="breadcrumb">
      <button className={`crumb ${!focusId ? 'active' : ''}`} onClick={() => focusNode(null)}>
        Universe
      </button>
      {crumb.map((n) => (
        <span key={n.id} className="crumb-wrap">
          <span className="crumb-sep">›</span>
          <button
            className={`crumb ${n.id === focusId ? 'active' : ''}`}
            style={{ color: FILAMENT_BY_ID[n.filamentId]?.color }}
            onClick={() => focusNode(n.id)}
          >
            {n.label}
          </button>
        </span>
      ))}
    </nav>
  );
}

export function TopBar() {
  const atlas = useAtlas((s) => s.atlas);
  const focusId = useAtlas((s) => s.focusId);
  const setSearchOpen = useAtlas((s) => s.setSearchOpen);
  const setAgentOpen = useAtlas((s) => s.setAgentOpen);
  const agentOpen = useAtlas((s) => s.agentOpen);
  const resetView = useAtlas((s) => s.resetView);
  const goUp = useAtlas((s) => s.goUp);

  const node = focusId ? atlas.get(focusId) : undefined;

  return (
    <header className="topbar">
      <div className="brand-block">
        <div className="brand">
          <span className="brand-mark">✦</span> QTR&nbsp;ATLAS
          <span className="brand-sub">an explorable universe of knowledge</span>
        </div>
        <Breadcrumb />
      </div>

      <div className="topbar-center">
        {node ? (
          <div className="level-hud">
            <span className="level-tag">{LEVEL_LABEL[node.level]}</span>
            <span className="level-name">{node.label}</span>
          </div>
        ) : (
          <div className="level-hud">
            <span className="level-tag">Overview</span>
            <span className="level-name">{atlas.size} nodes · {atlas.edges.length} connections</span>
          </div>
        )}
      </div>

      <div className="topbar-actions">
        {focusId && (
          <button className="btn" onClick={goUp} title="Ascend one level">
            ↑ Up
          </button>
        )}
        <button className="btn" onClick={() => setSearchOpen(true)} title="Search (⌘K)">
          ⌕ Search
        </button>
        <button
          className={`btn ${agentOpen ? 'btn-accent' : ''}`}
          onClick={() => setAgentOpen(!agentOpen)}
          title="Open the AI Navigator"
        >
          ◈ Navigator
        </button>
        <button className="btn" onClick={resetView} title="Return to overview">
          ⟳ Reset
        </button>
      </div>
    </header>
  );
}
