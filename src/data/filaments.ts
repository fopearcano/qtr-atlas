import type { FilamentDef } from '@/core/ontology';

/**
 * The great branches of knowledge — the filaments of the cosmic web.
 *
 * Two are developed deeply in this build:
 *   • Literature & Cinema — "the myth of today"
 *   • Science & Technology — "the god of today"
 *
 * The rest are seeded as threads so the universe reads as complete and the
 * cross-filament connections have somewhere to reach. Each is extensible with
 * its own content pack (see docs/ONTOLOGY.md).
 */
export const FILAMENTS: FilamentDef[] = [
  {
    id: 'lit-cinema',
    label: 'Literature & Cinema',
    epithet: 'the myth of today',
    summary:
      'The stories a civilization tells itself — the novel, poetry, drama, and film. Where myth, once cosmic, now runs on the screen and the page.',
    color: '#f2b134',
    accent: '#ffd782',
  },
  {
    id: 'science-tech',
    label: 'Science & Technology',
    epithet: 'the god of today',
    summary:
      'The systematic interrogation of nature and its instruments — physics, life, computation, matter, and the machines that reshape the world.',
    color: '#37d0e6',
    accent: '#8ef2ff',
  },
  {
    id: 'philosophy',
    label: 'Philosophy & Thought',
    epithet: 'the questions beneath',
    summary:
      'The examined foundations — metaphysics, epistemology, ethics, logic, and mind. The soil every other filament grows from.',
    color: '#a274ff',
    accent: '#c9b0ff',
  },
  {
    id: 'mathematics',
    label: 'Mathematics',
    epithet: 'the language of pattern',
    summary:
      'The pure study of structure, quantity, space, and change — the grammar shared by physics, computation, art, and music.',
    color: '#35d6a4',
    accent: '#8ff0d4',
  },
  {
    id: 'arts-music',
    label: 'Art & Music',
    epithet: 'the shape of feeling',
    summary:
      'The visual and sonic arts — painting, sculpture, architecture, and the whole edifice of music from plainchant to the algorithm.',
    color: '#ff6ec7',
    accent: '#ffb3e6',
  },
  {
    id: 'history-society',
    label: 'History & Society',
    epithet: 'the memory of the species',
    summary:
      'The record and study of human collective life — civilizations, politics, economics, and the long argument of history.',
    color: '#ff8a5c',
    accent: '#ffc4a3',
  },
];

export const FILAMENT_BY_ID: Record<string, FilamentDef> = Object.fromEntries(
  FILAMENTS.map((f) => [f.id, f]),
);

/** The two filaments developed in depth in this build. */
export const DEEP_FILAMENTS = ['lit-cinema', 'science-tech'] as const;
