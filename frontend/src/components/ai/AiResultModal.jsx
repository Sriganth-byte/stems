import { Copy, RotateCcw, X } from 'lucide-react';
import AiMarkdown from './AiMarkdown';
import Button from '../common/Button';

const humanizeKey = (key) =>
  String(key || '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());

const itemText = (item) => {
  if (!item) return '';
  if (typeof item === 'string') return item;
  if (typeof item === 'number') return String(item);
  if (item.label || item.action || item.title) {
    const label = item.label || item.action || item.title;
    return item.reason ? `${label} - ${item.reason}` : label;
  }
  if (item.name) return item.name;
  return Object.entries(item)
    .filter(([, value]) => value !== null && value !== undefined && value !== '')
    .map(([key, value]) => `${humanizeKey(key)}: ${Array.isArray(value) ? value.join(', ') : value}`)
    .join(', ');
};

const objectToMarkdown = (value) => {
  if (!value || typeof value !== 'object') return String(value || '');
  if (value.answer_markdown || value.markdown || value.answer) {
    return value.answer_markdown || value.markdown || value.answer;
  }

  const lines = [];
  const title = value.title || (value.risk_level ? `${value.risk_level} Risk` : 'AI Result');
  lines.push(`### ${title}`);

  const summary = value.summary || value.status_update || value.description || value.explanation;
  if (summary) lines.push('', summary);

  if (value.metrics && typeof value.metrics === 'object') {
    lines.push('', '**Key Numbers**');
    const metrics = Array.isArray(value.metrics) ? value.metrics : Object.entries(value.metrics).map(([label, metricValue]) => ({ label: humanizeKey(label), value: metricValue }));
    metrics.forEach((metric) => {
      if (metric && typeof metric === 'object') lines.push(`- ${metric.label || metric.name}: ${metric.value ?? ''}`);
    });
  }

  const sectionMap = [
    ['reasons', 'Reasons'],
    ['suggested_actions', 'Recommended Actions'],
    ['actions', 'Recommended Actions'],
    ['suggestions', 'Suggestions'],
    ['acceptance_criteria', 'Acceptance Criteria'],
    ['results', 'Results'],
    ['citations', 'Referenced Records'],
  ];

  sectionMap.forEach(([key, heading]) => {
    const items = value[key];
    if (!Array.isArray(items) || items.length === 0) return;
    lines.push('', `**${heading}**`);
    items.slice(0, 8).forEach((item) => {
      const text = itemText(item);
      if (text) lines.push(`- ${text}`);
    });
  });

  return lines.join('\n');
};

const AiResultModal = ({ open, title, result, loading, error, onClose, onRetry, onUse }) => {
  if (!open) return null;

  const text = typeof result === 'string' ? result : objectToMarkdown(result);
  const copyText = typeof result === 'string' ? result : JSON.stringify(result, null, 2);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
      <div className="w-full max-w-2xl rounded-xl border border-border bg-card shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 className="text-base font-semibold">{title}</h2>
          <button type="button" onClick={onClose} className="rounded-md p-2 hover:bg-muted">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="max-h-[60vh] overflow-auto p-5">
          {loading && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span className="inline-block h-2 w-2 animate-bounce rounded-full bg-primary" />
              <span className="inline-block h-2 w-2 animate-bounce rounded-full bg-primary [animation-delay:0.15s]" />
              <span className="inline-block h-2 w-2 animate-bounce rounded-full bg-primary [animation-delay:0.3s]" />
              <span className="ml-1">Generating AI response…</span>
            </div>
          )}
          {error && <p className="text-sm text-danger">{error}</p>}
          {!loading && !error && (
            <div className="rounded-lg bg-muted/50 p-4 text-sm leading-6 text-foreground">
              <AiMarkdown content={text} />
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap justify-end gap-2 border-t border-border px-5 py-4">
          <Button variant="outline" leftIcon={<Copy size={16} />} onClick={() => navigator.clipboard?.writeText(copyText)}>
            Copy
          </Button>
          <Button variant="outline" leftIcon={<RotateCcw size={16} />} onClick={onRetry}>
            Regenerate
          </Button>
          {onUse && <Button onClick={() => onUse(result)}>Use result</Button>}
          <Button variant="ghost" onClick={onClose}>Close</Button>
        </div>
      </div>
    </div>
  );
};

export default AiResultModal;
