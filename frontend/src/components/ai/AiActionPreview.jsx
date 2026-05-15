import { CheckCircle2, X } from 'lucide-react';

const AiActionPreview = ({ actions = [] }) => {
  if (!actions.length) return null;

  return (
    <div className="space-y-2 border-t border-border p-4">
      {actions.map((action, index) => (
        <div key={`${action.label}-${index}`} className="rounded-lg border border-border bg-background p-3">
          <div className="text-sm font-medium text-foreground">{action.label}</div>
          <div className="mt-3 flex gap-2">
            <button type="button" className="inline-flex items-center gap-1 rounded-md bg-muted px-2.5 py-1.5 text-xs font-medium">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Apply manually
            </button>
            <button type="button" className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted">
              <X className="h-3.5 w-3.5" />
              Cancel
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};

export default AiActionPreview;
