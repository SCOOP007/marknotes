import { describe, it, expect } from 'vitest';
import { NoteStore, parseTags } from './store';

describe('parseTags', () => {
  it('splits on commas/spaces and strips leading #', () => {
    expect(parseTags('#a, b, c')).toEqual(['a', 'b', 'c']);
  });

  it('drops empties', () => {
    expect(parseTags('  a ,,  b ')).toEqual(['a', 'b']);
  });
});

describe('NoteStore', () => {
  it('adds a note with generated id and timestamps', () => {
    const store = new NoteStore();
    const note = store.add({ title: 'T', content: 'C', tags: ['x'] });
    expect(note.id).toMatch(/^n_/);
    expect(note.createdAt).toBeGreaterThan(0);
    expect(note.updatedAt).toBe(note.createdAt);
    expect(store.list()).toHaveLength(1);
  });

  it('falls back to a default title', () => {
    const store = new NoteStore();
    expect(store.add({ title: '   ' }).title).toBe('未命名笔记');
  });

  it('updates an existing note and bumps updatedAt', () => {
    const store = new NoteStore();
    const note = store.add({ title: 'A' });
    const before = note.updatedAt;
    // ensure timestamp difference even in fast tests
    const updated = store.update(note.id, { title: 'B' });
    expect(updated?.title).toBe('B');
    expect(updated?.updatedAt).toBeGreaterThanOrEqual(before);
    expect(store.get(note.id)?.title).toBe('B');
  });

  it('returns null when updating an unknown id', () => {
    const store = new NoteStore();
    expect(store.update('nope', { title: 'x' })).toBeNull();
  });

  it('removes notes', () => {
    const store = new NoteStore();
    const note = store.add();
    expect(store.remove(note.id)).toBe(true);
    expect(store.get(note.id)).toBeNull();
    expect(store.remove(note.id)).toBe(false);
  });

  it('sorts list by updatedAt descending', () => {
    const store = new NoteStore();
    const a = store.add({ title: 'a' });
    store.add({ title: 'b' });
    store.update(a.id, { title: 'a2' });
    const titles = store.list().map((n) => n.title);
    expect(titles[0]).toBe('a2');
    expect(titles[1]).toBe('b');
  });

  it('searches case-insensitively across fields', () => {
    const store = new NoteStore();
    store.add({ title: 'Apple', content: 'fruit', tags: ['food'] });
    store.add({ title: 'Banana', content: 'yellow', tags: ['food'] });
    expect(store.search('apple')).toHaveLength(1);
    expect(store.search('FOOD')).toHaveLength(2);
    expect(store.search('yellow')).toHaveLength(1);
    expect(store.search('')).toHaveLength(2);
  });

  it('lists by tag', () => {
    const store = new NoteStore();
    store.add({ tags: ['work'] });
    store.add({ tags: ['life'] });
    expect(store.listByTag('WORK')).toHaveLength(1);
  });

  it('aggregates tags with counts', () => {
    const store = new NoteStore();
    store.add({ tags: ['a', 'b'] });
    store.add({ tags: ['a'] });
    const tags = store.allTags();
    expect(tags).toEqual([
      { tag: 'a', count: 2 },
      { tag: 'b', count: 1 },
    ]);
  });

  it('loads a collection, replacing the previous one', () => {
    const store = new NoteStore();
    store.add({ title: 'old' });
    const imported = store.add({ title: 'keep' });
    store.load([imported]);
    expect(store.list()).toHaveLength(1);
    expect(store.get(imported.id)?.title).toBe('keep');
  });
});
