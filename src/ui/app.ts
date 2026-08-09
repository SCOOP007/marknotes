import '../style.css';
import { NoteStore, parseTags, type Note } from '../engine/notes/store';
import { renderMarkdown } from '../engine/markdown/parser';
import { loadNotes, saveNotes } from './storage';

/** Query a required element, failing fast if the markup is out of sync. */
function el<T extends HTMLElement = HTMLElement>(selector: string): T {
  const node = document.querySelector(selector);
  if (!node) throw new Error(`Missing element: ${selector}`);
  return node as T;
}

/**
 * Wire up the whole single-page app. Separated from module side-effects so the
 * engine/UI boundary stays clean and the module is safe to import anywhere.
 */
export function initApp(): void {
  const store = new NoteStore();
  store.load(loadNotes());

  // Seed a welcome note on first run.
  if (store.list().length === 0) {
    store.add({
      title: '欢迎使用 MarkNotes',
      content:
        '# 欢迎使用 MarkNotes\n\n这是一个**纯前端**的 Markdown 笔记应用，所有数据保存在浏览器的 `localStorage` 中，不会上传到任何服务器。\n\n## 功能\n\n- 实时 Markdown 预览\n- 标签管理与筛选\n- 全文搜索\n- 本地持久化\n\n> 在左侧编辑，右侧会即时渲染。试试 **加粗**、*斜体* 和 `行内代码`。',
      tags: ['示例', '指南'],
    });
    persist();
  }

  let activeId: string | null = store.list()[0]?.id ?? null;
  let activeTag: string | null = null;
  let searchQuery = '';
  let saveTimer = 0;

  const titleInput = el<HTMLInputElement>('#note-title');
  const tagsInput = el<HTMLInputElement>('#note-tags');
  const contentArea = el<HTMLTextAreaElement>('#note-content');
  const preview = el<HTMLDivElement>('#preview');
  const noteList = el<HTMLUListElement>('#note-list');
  const searchInput = el<HTMLInputElement>('#search');
  const tagsContainer = el<HTMLDivElement>('#tags');
  const statusEl = el<HTMLSpanElement>('#status');

  function persist(): void {
    saveNotes(store.list());
  }

  function currentNote(): Note | null {
    return activeId ? store.get(activeId) : null;
  }

  function updateStatus(text: string): void {
    statusEl.textContent = text;
  }

  function renderTags(): void {
    tagsContainer.innerHTML = '';
    const tags = store.allTags();
    if (tags.length === 0) {
      tagsContainer.innerHTML = '<span class="muted">暂无标签</span>';
      return;
    }
    for (const { tag, count } of tags) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'chip' + (activeTag === tag ? ' active' : '');
      chip.textContent = `#${tag} (${count})`;
      chip.addEventListener('click', () => {
        activeTag = activeTag === tag ? null : tag;
        renderTags();
        renderList();
      });
      tagsContainer.appendChild(chip);
    }
  }

  function renderList(): void {
    let notes = store.search(searchQuery);
    if (activeTag) {
      notes = notes.filter((n) => n.tags.includes(activeTag as string));
    }
    noteList.innerHTML = '';
    if (notes.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'muted';
      empty.textContent = '没有匹配的笔记';
      noteList.appendChild(empty);
      return;
    }
    for (const note of notes) {
      const li = document.createElement('li');
      li.className = 'note-item' + (note.id === activeId ? ' active' : '');
      const titleEl = document.createElement('div');
      titleEl.className = 'note-title';
      titleEl.textContent = note.title || '未命名笔记';
      const meta = document.createElement('div');
      meta.className = 'note-meta';
      const when = new Date(note.updatedAt).toLocaleString();
      meta.textContent = note.tags.length ? `#${note.tags.join(' #')} · ${when}` : when;
      li.appendChild(titleEl);
      li.appendChild(meta);
      li.addEventListener('click', () => selectNote(note.id));
      noteList.appendChild(li);
    }
  }

  function renderEditor(): void {
    const note = currentNote();
    if (!note) {
      titleInput.value = '';
      tagsInput.value = '';
      contentArea.value = '';
      preview.innerHTML = '<p class="muted">选择或新建一篇笔记</p>';
      return;
    }
    titleInput.value = note.title;
    tagsInput.value = note.tags.join(', ');
    contentArea.value = note.content;
    preview.innerHTML = renderMarkdown(note.content);
  }

  function selectNote(id: string): void {
    activeId = id;
    renderList();
    renderEditor();
  }

  function scheduleSave(): void {
    updateStatus('编辑中…');
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(() => {
      const note = currentNote();
      if (!note) return;
      store.update(note.id, {
        title: titleInput.value,
        content: contentArea.value,
        tags: parseTags(tagsInput.value),
      });
      persist();
      renderTags();
      renderList();
      updateStatus('已保存');
    }, 400);
  }

  function refreshPreviewAndSave(): void {
    if (!currentNote()) return;
    preview.innerHTML = renderMarkdown(contentArea.value);
    scheduleSave();
  }

  titleInput.addEventListener('input', refreshPreviewAndSave);
  contentArea.addEventListener('input', refreshPreviewAndSave);
  tagsInput.addEventListener('input', () => {
    if (!currentNote()) return;
    scheduleSave();
  });

  el<HTMLButtonElement>('#new-note').addEventListener('click', () => {
    const note = store.add({ title: '未命名笔记', content: '', tags: [] });
    persist();
    activeId = note.id;
    activeTag = null;
    searchInput.value = '';
    searchQuery = '';
    renderTags();
    renderList();
    renderEditor();
    titleInput.focus();
  });

  el<HTMLButtonElement>('#delete-note').addEventListener('click', () => {
    const note = currentNote();
    if (!note) return;
    if (!window.confirm(`确定删除「${note.title}」？此操作不可撤销。`)) return;
    store.remove(note.id);
    persist();
    activeId = store.list()[0]?.id ?? null;
    renderTags();
    renderList();
    renderEditor();
  });

  searchInput.addEventListener('input', () => {
    searchQuery = searchInput.value;
    renderList();
  });

  // First paint.
  renderTags();
  renderList();
  renderEditor();
  updateStatus('就绪');
}
