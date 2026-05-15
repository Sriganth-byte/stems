/**
 * AiMarkdown — lightweight markdown renderer for AI chat responses.
 * Handles: headings, bold, italic, inline code, code blocks,
 *          unordered lists, ordered lists, and horizontal rules.
 * No external dependencies.
 */

const escapeHtml = (text) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Render inline tokens: bold, italic, inline-code */
const renderInline = (text) => {
  const parts = [];
  // Split on bold (**text**), italic (*text*), inline-code (`text`)
  const regex = /(\*\*(.+?)\*\*)|(\*(.+?)\*)|(`([^`]+)`)/g;
  let last = 0;
  let match;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > last) {
      parts.push(text.slice(last, match.index));
    }
    if (match[1]) {
      // bold
      parts.push(<strong key={match.index} className="font-semibold text-foreground">{match[2]}</strong>);
    } else if (match[3]) {
      // italic
      parts.push(<em key={match.index} className="italic">{match[4]}</em>);
    } else if (match[5]) {
      // inline code
      parts.push(
        <code key={match.index} className="rounded bg-muted px-1 py-0.5 font-mono text-xs text-foreground">
          {match[6]}
        </code>
      );
    }
    last = regex.lastIndex;
  }

  if (last < text.length) {
    parts.push(text.slice(last));
  }

  return parts.length === 0 ? text : parts;
};

const AiMarkdown = ({ content = '' }) => {
  if (!content) return null;

  const lines = content.split('\n');
  const elements = [];
  let i = 0;
  let listItems = [];
  let listType = null; // 'ul' | 'ol'

  const flushList = () => {
    if (listItems.length === 0) return;
    if (listType === 'ol') {
      elements.push(
        <ol key={`ol-${i}`} className="my-2 ml-5 list-decimal space-y-1 text-sm">
          {listItems}
        </ol>
      );
    } else {
      elements.push(
        <ul key={`ul-${i}`} className="my-2 ml-5 list-disc space-y-1 text-sm">
          {listItems}
        </ul>
      );
    }
    listItems = [];
    listType = null;
  };

  while (i < lines.length) {
    const line = lines[i];

    // ── Fenced code block ──────────────────────────────────────
    if (line.startsWith('```')) {
      flushList();
      const lang = line.slice(3).trim();
      const codeLines = [];
      i++;
      while (i < lines.length && !lines[i].startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      elements.push(
        <pre key={`code-${i}`} className="my-3 overflow-x-auto rounded-lg bg-muted p-3 text-xs leading-5 text-foreground">
          <code>{codeLines.join('\n')}</code>
        </pre>
      );
      i++; // skip closing ```
      continue;
    }

    // ── Horizontal rule ────────────────────────────────────────
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line.trim())) {
      flushList();
      elements.push(<hr key={`hr-${i}`} className="my-3 border-border" />);
      i++;
      continue;
    }

    // ── Headings ───────────────────────────────────────────────
    const h3Match = line.match(/^###\s+(.*)/);
    const h2Match = line.match(/^##\s+(.*)/);
    const h1Match = line.match(/^#\s+(.*)/);

    if (h1Match || h2Match || h3Match) {
      flushList();
      const text = (h1Match || h2Match || h3Match)[1];
      if (h1Match) {
        elements.push(<h3 key={`h1-${i}`} className="mb-1 mt-3 text-base font-bold text-foreground">{renderInline(text)}</h3>);
      } else if (h2Match) {
        elements.push(<h4 key={`h2-${i}`} className="mb-1 mt-2 text-sm font-bold text-foreground">{renderInline(text)}</h4>);
      } else {
        elements.push(<h5 key={`h3-${i}`} className="mb-0.5 mt-2 text-sm font-semibold text-foreground">{renderInline(text)}</h5>);
      }
      i++;
      continue;
    }

    // ── Ordered list ───────────────────────────────────────────
    const olMatch = line.match(/^(\d+)\.\s+(.*)/);
    if (olMatch) {
      if (listType !== 'ol') { flushList(); listType = 'ol'; }
      listItems.push(
        <li key={`li-${i}`} className="leading-5">{renderInline(olMatch[2])}</li>
      );
      i++;
      continue;
    }

    // ── Unordered list ─────────────────────────────────────────
    const ulMatch = line.match(/^(\t|  )*[-*+]\s+(.*)/);
    if (ulMatch) {
      if (listType !== 'ul') { flushList(); listType = 'ul'; }
      // detect indentation for nested bullets
      const indent = (line.match(/^(\t|  )*/)?.[0]?.length ?? 0);
      const nestedClass = indent > 0 ? 'ml-4 list-[circle]' : '';
      listItems.push(
        <li key={`li-${i}`} className={`leading-5 ${nestedClass}`}>{renderInline(ulMatch[2])}</li>
      );
      i++;
      continue;
    }

    // ── Flush list before paragraph ────────────────────────────
    flushList();

    // ── Blank line ─────────────────────────────────────────────
    if (line.trim() === '') {
      i++;
      continue;
    }

    // ── Plain paragraph ────────────────────────────────────────
    elements.push(
      <p key={`p-${i}`} className="my-1 text-sm leading-6">
        {renderInline(line)}
      </p>
    );
    i++;
  }

  flushList();

  return <div className="ai-markdown space-y-0.5">{elements}</div>;
};

export default AiMarkdown;
