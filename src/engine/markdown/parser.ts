/**
 * A small, dependency-free Markdown → HTML renderer.
 *
 * Design goals:
 *  - Predictable, testable block + inline parsing (no regex spaghetti).
 *  - XSS-safe by default: all raw text is HTML-escaped before any markup is
 *    added, and only http(s)/mailto/relative link protocols are allowed.
 *
 * Supported syntax: headings, bold, italic, inline code, fenced code blocks,
 * links, unordered/ordered lists, blockquotes, horizontal rules, paragraphs.
 * Nested lists are intentionally out of scope (kept small & predictable).
 */

/** Escape the five characters that matter for HTML injection. */
export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Only allow safe link targets; return escaped href or null to reject. */
function safeHref(url: string): string | null {
  const trimmed = url.trim();
  if (/^(https?:\/\/|mailto:|\/|#)/i.test(trimmed)) {
    return escapeHtml(trimmed);
  }
  // Bare relative path without a scheme (e.g. "page.html").
  if (/^[^:]+$/.test(trimmed)) {
    return escapeHtml(trimmed);
  }
  return null;
}

// Use a private-use unicode char as an inline-code placeholder so it can never
// collide with user text and survives the subsequent escapeHtml() step.
const INLINE_CODE_SENTINEL = '';

function parseInline(text: string): string {
  // 1. Protect inline code spans first (their contents must not be transformed).
  const codes: string[] = [];
  let s = text.replace(/`([^`]+)`/g, (_m, code: string) => {
    const idx = codes.length;
    codes.push(`<code>${escapeHtml(code)}</code>`);
    return `${INLINE_CODE_SENTINEL}${idx}${INLINE_CODE_SENTINEL}`;
  });

  // 2. Escape everything else.
  s = escapeHtml(s);

  // 3. Bold (do before italic so ** isn't eaten by *).
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/__([^_]+)__/g, '<strong>$1</strong>');

  // 4. Italic.
  s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  s = s.replace(/_([^_]+)_/g, '<em>$1</em>');

  // 5. Links [label](url).
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, label: string, url: string) => {
    const href = safeHref(url);
    if (href === null) return label;
    return `<a href="${href}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  });

  // 6. Restore inline code.
  s = s.replace(
    new RegExp(`${INLINE_CODE_SENTINEL}(\\d+)${INLINE_CODE_SENTINEL}`, 'g'),
    (_m, i: string) => codes[Number(i)] ?? '',
  );

  return s;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w一-龥]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const FENCE_RE = /```(\w*)\n([\s\S]*?)```/g;
const CODEBLOCK_RE = /^CODEBLOCK\d+$/;

/**
 * Render a Markdown string to an HTML string.
 */
export function renderMarkdown(src: string): string {
  const normalized = src.replace(/\r\n?/g, '\n');

  // Extract fenced code blocks up front so their contents are never parsed.
  const codeBlocks: string[] = [];
  const withoutFences = normalized.replace(FENCE_RE, (_m, lang: string, code: string) => {
    const idx = codeBlocks.length;
    const cls = lang ? ` class="language-${lang}"` : '';
    codeBlocks.push(`<pre><code${cls}>${escapeHtml(code.replace(/\n$/, ''))}</code></pre>`);
    return `\nCODEBLOCK${idx}\n`;
  });

  const lines = withoutFences.split('\n');
  const out: string[] = [];
  const n = lines.length;
  let i = 0;

  while (i < n) {
    const line = lines[i];
    const trimmed = line.trim();

    if (trimmed === '') {
      i++;
      continue;
    }

    if (CODEBLOCK_RE.test(trimmed)) {
      const idx = Number(trimmed.slice('CODEBLOCK'.length));
      out.push(codeBlocks[idx] ?? '');
      i++;
      continue;
    }

    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    if (heading) {
      const level = heading[1].length;
      const raw = heading[2].trim();
      out.push(`<h${level} id="${slugify(raw)}">${parseInline(raw)}</h${level}>`);
      i++;
      continue;
    }

    if (/^(\*\*\*|---|___)\s*$/.test(trimmed)) {
      out.push('<hr>');
      i++;
      continue;
    }

    if (/^>\s?/.test(line)) {
      const buf: string[] = [];
      while (i < n && /^>\s?/.test(lines[i] ?? '')) {
        buf.push((lines[i] ?? '').replace(/^>\s?/, ''));
        i++;
      }
      out.push(
        `<blockquote><p>${parseInline(buf.join('\n')).replace(/\n/g, '<br>')}</p></blockquote>`,
      );
      continue;
    }

    if (/^[-*+]\s+/.test(line)) {
      const items: string[] = [];
      while (i < n && /^[-*+]\s+/.test(lines[i] ?? '')) {
        items.push(`<li>${parseInline((lines[i] ?? '').replace(/^[-*+]\s+/, ''))}</li>`);
        i++;
      }
      out.push(`<ul>${items.join('')}</ul>`);
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < n && /^\d+\.\s+/.test(lines[i] ?? '')) {
        items.push(`<li>${parseInline((lines[i] ?? '').replace(/^\d+\.\s+/, ''))}</li>`);
        i++;
      }
      out.push(`<ol>${items.join('')}</ol>`);
      continue;
    }

    // Paragraph: gather lines until a blank line or the start of another block.
    const buf: string[] = [];
    while (
      i < n &&
      (lines[i] ?? '').trim() !== '' &&
      !/^(#{1,6})\s+/.test(lines[i] ?? '') &&
      !/^>\s?/.test(lines[i] ?? '') &&
      !/^[-*+]\s+/.test(lines[i] ?? '') &&
      !/^\d+\.\s+/.test(lines[i] ?? '') &&
      !/^(\*\*\*|---|___)\s*$/.test((lines[i] ?? '').trim()) &&
      !CODEBLOCK_RE.test((lines[i] ?? '').trim())
    ) {
      buf.push(lines[i] ?? '');
      i++;
    }
    out.push(`<p>${parseInline(buf.join('\n')).replace(/\n/g, '<br>')}</p>`);
  }

  return out.join('\n');
}
