/**
 * NoteStore — an in-memory, dependency-free note repository.
 *
 * Pure logic only (no DOM / no storage): persistence is the UI layer's job via
 * `store.load()` / `store.list()` + a storage adapter. This keeps the engine
 * fully unit-testable in a Node environment.
 */

export interface Note {
  id: string;
  title: string;
  content: string;
  tags: string[];
  createdAt: number;
  updatedAt: number;
}

export interface NewNoteInput {
  title?: string;
  content?: string;
  tags?: string[];
}

/** Parse a free-form tag string (`"#a, b, c"`) into a clean string array. */
export function parseTags(input: string): string[] {
  return input
    .split(/[,\s]+/)
    .map((t) => t.replace(/^#/, '').trim())
    .filter((t) => t.length > 0);
}

function generateId(): string {
  return 'n_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export class NoteStore {
  private notes: Map<string, Note> = new Map();

  /** Create a note, returning the persisted entity (with id + timestamps). */
  add(input: NewNoteInput = {}): Note {
    const now = Date.now();
    const note: Note = {
      id: generateId(),
      title: (input.title ?? '').trim() || '未命名笔记',
      content: input.content ?? '',
      tags: input.tags ?? [],
      createdAt: now,
      updatedAt: now,
    };
    this.notes.set(note.id, note);
    return note;
  }

  /** Patch a note. Returns the updated note, or null if the id is unknown. */
  update(id: string, patch: NewNoteInput): Note | null {
    const existing = this.notes.get(id);
    if (!existing) return null;
    const updated: Note = {
      ...existing,
      title: patch.title !== undefined ? patch.title.trim() || '未命名笔记' : existing.title,
      content: patch.content !== undefined ? patch.content : existing.content,
      tags: patch.tags !== undefined ? patch.tags : existing.tags,
      updatedAt: Date.now(),
    };
    this.notes.set(id, updated);
    return updated;
  }

  /** Remove a note. Returns true if something was actually removed. */
  remove(id: string): boolean {
    return this.notes.delete(id);
  }

  get(id: string): Note | null {
    return this.notes.get(id) ?? null;
  }

  /** All notes, most-recently-updated first. */
  list(): Note[] {
    return [...this.notes.values()].sort((a, b) => b.updatedAt - a.updatedAt);
  }

  /** Case-insensitive search across title, content and tags. */
  search(query: string): Note[] {
    const q = query.trim().toLowerCase();
    if (!q) return this.list();
    return this.list().filter(
      (note) =>
        note.title.toLowerCase().includes(q) ||
        note.content.toLowerCase().includes(q) ||
        note.tags.some((t) => t.toLowerCase().includes(q)),
    );
  }

  listByTag(tag: string): Note[] {
    const t = tag.toLowerCase();
    return this.list().filter((note) => note.tags.some((tag2) => tag2.toLowerCase() === t));
  }

  /** Tag cloud: each tag with its note count, sorted by frequency then name. */
  allTags(): { tag: string; count: number }[] {
    const counts = new Map<string, number>();
    for (const note of this.notes.values()) {
      for (const tag of note.tags) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }
    return [...counts.entries()]
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
  }

  /** Replace the whole collection (used to hydrate from persistent storage). */
  load(notes: Note[]): void {
    this.notes.clear();
    for (const note of notes) {
      this.notes.set(note.id, note);
    }
  }
}
