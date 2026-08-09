import { describe, it, expect } from 'vitest';
import { renderMarkdown, escapeHtml } from './parser';

describe('escapeHtml', () => {
  it('escapes the five dangerous characters', () => {
    expect(escapeHtml('<a href="x">&')).toBe('&lt;a href=&quot;x&quot;&gt;&amp;');
  });
});

describe('renderMarkdown - headings', () => {
  it('renders all six levels with slug ids', () => {
    expect(renderMarkdown('# Hello')).toBe('<h1 id="hello">Hello</h1>');
    expect(renderMarkdown('###### Deep')).toBe('<h6 id="deep">Deep</h6>');
  });

  it('slugifies Chinese headings', () => {
    expect(renderMarkdown('# 欢迎')).toContain('id="欢迎"');
  });
});

describe('renderMarkdown - inline', () => {
  it('renders bold and italic', () => {
    expect(renderMarkdown('**bold**')).toBe('<p><strong>bold</strong></p>');
    expect(renderMarkdown('*italic*')).toBe('<p><em>italic</em></p>');
  });

  it('renders inline code without transforming its contents', () => {
    const html = renderMarkdown('use `a * b` here');
    expect(html).toContain('<code>a * b</code>');
    expect(html).not.toContain('<em>');
  });

  it('renders links with safe protocols', () => {
    expect(renderMarkdown('[site](https://example.com)')).toBe(
      '<p><a href="https://example.com" target="_blank" rel="noopener noreferrer">site</a></p>',
    );
  });

  it('drops javascript: links instead of creating them', () => {
    const html = renderMarkdown('[click](javascript:alert(1))');
    expect(html).not.toContain('<a ');
    expect(html).toContain('click');
  });
});

describe('renderMarkdown - blocks', () => {
  it('renders unordered and ordered lists', () => {
    expect(renderMarkdown('- a\n- b')).toBe('<ul><li>a</li><li>b</li></ul>');
    expect(renderMarkdown('1. a\n2. b')).toBe('<ol><li>a</li><li>b</li></ol>');
  });

  it('renders blockquotes', () => {
    expect(renderMarkdown('> quoted')).toBe('<blockquote><p>quoted</p></blockquote>');
  });

  it('renders horizontal rules', () => {
    expect(renderMarkdown('---')).toBe('<hr>');
  });

  it('renders fenced code blocks verbatim', () => {
    const html = renderMarkdown('```\nconst x = 1 < 2;\n```');
    expect(html).toContain('<pre><code>const x = 1 &lt; 2;</code></pre>');
    expect(html).not.toContain('<p>');
  });

  it('converts single newlines inside a paragraph to <br>', () => {
    expect(renderMarkdown('line one\nline two')).toBe('<p>line one<br>line two</p>');
  });
});

describe('renderMarkdown - XSS safety', () => {
  it('escapes raw HTML', () => {
    const html = renderMarkdown('<script>alert(1)</script>');
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
  });

  it('escapes HTML inside link labels', () => {
    const html = renderMarkdown('[<b>x</b>](https://e.com)');
    expect(html).toContain('&lt;b&gt;x&lt;/b&gt;');
  });
});
