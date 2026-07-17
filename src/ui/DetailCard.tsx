import { useAtlas } from '@/state/atlasStore';
import { FILAMENT_BY_ID } from '@/data/filaments';
import { sendUserTurn } from '@/agent/agentClient';

const LEVEL_LABEL: Record<string, string> = {
  filament: 'Branch',
  supercluster: 'Domain',
  galaxy: 'Field',
  star: 'Concept',
  system: 'Work',
};

export function DetailCard() {
  const atlas = useAtlas((s) => s.atlas);
  const selectedId = useAtlas((s) => s.selectedId);
  const focusNode = useAtlas((s) => s.focusNode);
  const selectNode = useAtlas((s) => s.selectNode);
  const highlightConnections = useAtlas((s) => s.highlightConnections);
  const related = useAtlas((s) => s.related);
  const setAgentOpen = useAtlas((s) => s.setAgentOpen);

  if (!selectedId) return null;
  const node = atlas.get(selectedId);
  if (!node) return null;

  const fil = FILAMENT_BY_ID[node.filamentId];
  const children = atlas.children(node.id);
  const neighbors = atlas.neighbors(node.id);
  const rel = related(node.id);

  const ask = () => {
    setAgentOpen(true);
    void sendUserTurn(`Tell me about ${node.label} and what it connects to.`);
  };

  return (
    <aside className="detail-card">
      <button className="detail-close" onClick={() => selectNode(null)} title="Close">
        ✕
      </button>

      <div className="detail-head">
        <span className="detail-level" style={{ color: fil?.color, borderColor: fil?.color }}>
          {LEVEL_LABEL[node.level]}
        </span>
        <span className="detail-branch" style={{ color: fil?.color }}>
          {fil?.label}
        </span>
      </div>

      <h2 className="detail-title">{node.label}</h2>
      <p className="detail-summary">{node.summary}</p>
      {node.description && <p className="detail-desc">{node.description}</p>}

      {(node.year || node.people?.length) && (
        <div className="detail-meta">
          {node.year && <span className="meta-year">{node.year}</span>}
          {node.people?.length ? <span className="meta-people">{node.people.join(' · ')}</span> : null}
        </div>
      )}

      {node.keyIdeas?.length ? (
        <div className="detail-ideas">
          {node.keyIdeas.map((k) => (
            <span key={k} className="idea-chip">
              {k}
            </span>
          ))}
        </div>
      ) : null}

      <div className="detail-actions">
        {children.length > 0 && (
          <button className="btn btn-accent" onClick={() => focusNode(node.id)}>
            Descend ↴ ({children.length})
          </button>
        )}
        {neighbors.length > 0 && (
          <button className="btn" onClick={() => highlightConnections(node.id)}>
            Light connections ({neighbors.length})
          </button>
        )}
        <button className="btn" onClick={ask}>
          ◈ Ask the Navigator
        </button>
      </div>

      {neighbors.length > 0 && (
        <div className="detail-section">
          <div className="section-title">Cross-connections</div>
          <ul className="conn-list">
            {neighbors.slice(0, 6).map(({ node: nb, edge }) => (
              <li key={edge.id}>
                <button className="conn-link" onClick={() => focusNode(nb.id)}>
                  <span className="conn-dot" style={{ background: FILAMENT_BY_ID[nb.filamentId]?.color }} />
                  <span className="conn-name">{nb.label}</span>
                  <span className="conn-type">{edge.type}</span>
                </button>
                {edge.label && <div className="conn-why">{edge.label}</div>}
              </li>
            ))}
          </ul>
        </div>
      )}

      {rel.length > 0 && (
        <div className="detail-section">
          <div className="section-title">Thematically related</div>
          <div className="rel-chips">
            {rel.slice(0, 8).map((r) => (
              <button
                key={r.node.id}
                className="rel-chip"
                style={{ borderColor: FILAMENT_BY_ID[r.node.filamentId]?.color }}
                title={r.sharedTags.join(', ')}
                onClick={() => focusNode(r.node.id)}
              >
                {r.node.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
}
