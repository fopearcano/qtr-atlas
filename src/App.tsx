import { useEffect } from 'react';
import { Universe } from '@/three/Universe';
import { TopBar } from '@/ui/TopBar';
import { FilamentLegend } from '@/ui/FilamentLegend';
import { DetailCard } from '@/ui/DetailCard';
import { CommandPalette } from '@/ui/CommandPalette';
import { AgentPanel } from '@/ui/AgentPanel';
import { useAtlas } from '@/state/atlasStore';

export default function App() {
  const focusId = useAtlas((s) => s.focusId);

  // Keyboard shortcuts.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = useAtlas.getState();
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        s.setSearchOpen(!s.searchOpen);
      } else if (e.key === '/' && !s.searchOpen && !(e.target instanceof HTMLInputElement)) {
        e.preventDefault();
        s.setSearchOpen(true);
      } else if (e.key === 'Escape') {
        if (s.searchOpen) s.setSearchOpen(false);
        else if (s.selectedId) s.selectNode(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Deep-link: read #/<id> on load.
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.replace(/^#\/?/, ''));
    if (id && useAtlas.getState().atlas.has(id)) {
      useAtlas.getState().focusNode(id);
    }
  }, []);

  // Keep the URL hash in sync with the focused node (shareable views).
  useEffect(() => {
    const hash = focusId ? `#/${encodeURIComponent(focusId)}` : '#/';
    if (window.location.hash !== hash) {
      window.history.replaceState(null, '', hash);
    }
  }, [focusId]);

  return (
    <div className="app">
      <Universe />
      <TopBar />
      <FilamentLegend />
      <DetailCard />
      <AgentPanel />
      <CommandPalette />
      <div className="hint-bar">
        Click a node to fly in · drag to orbit · scroll to zoom · <kbd>⌘K</kbd> search · <b>◈ Navigator</b> to
        pilot by conversation
      </div>
    </div>
  );
}
