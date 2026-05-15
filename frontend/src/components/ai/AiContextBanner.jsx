import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2, ShieldCheck, Wifi } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import aiApi from './aiApi';

const pageNames = {
  admin: 'Admin Workspace',
  department: 'Department Workspace',
  manager: 'Project Manager Workspace',
  employee: 'Employee Workspace',
  client: 'Client Workspace',
  viewer: 'Viewer Workspace',
};

const AiContextBanner = ({ user }) => {
  const location = useLocation();
  const section = location.pathname.split('/').filter(Boolean)[0];
  const page = pageNames[section] || 'Current Page';
  const [ollamaStatus, setOllamaStatus] = useState(null);
  const [models, setModels] = useState([]);

  useEffect(() => {
    let cancelled = false;
    const check = async () => {
      try {
        const res = await aiApi.health();
        if (cancelled) return;
        const data = res?.data || res || {};
        setOllamaStatus(data.ollama_available === true);
        setModels(data.models || (data.model ? [data.model] : []));
      } catch {
        if (!cancelled) setOllamaStatus(false);
      }
    };
    check();
    return () => { cancelled = true; };
  }, []);

  return (
    <div className="border-b border-border bg-muted/30 px-4 py-3 text-xs text-muted-foreground">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2 font-medium text-foreground">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-primary" />
          <span className="truncate">{user?.role?.replaceAll('_', ' ') || 'User'}</span>
          <span className="font-normal text-muted-foreground">- {page}</span>
        </div>

        {ollamaStatus === null ? (
          <span className="flex items-center gap-1 rounded-full border border-border bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
            <Loader2 size={9} className="animate-spin" /> Checking
          </span>
        ) : ollamaStatus ? (
          <span className="flex items-center gap-1 rounded-full border border-success/30 bg-success/10 px-2 py-0.5 text-[10px] font-bold text-success">
            <CheckCircle2 size={9} /> {models.length ? `${models.length} models` : 'Ollama'} live
          </span>
        ) : (
          <span className="flex items-center gap-1 rounded-full border border-warning/30 bg-warning/10 px-2 py-0.5 text-[10px] font-bold text-warning">
            <Wifi size={9} /> Fallback mode
          </span>
        )}
      </div>

      {ollamaStatus && models.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {models.map(model => (
            <span key={model} className="rounded-full border border-border bg-background px-2 py-0.5 text-[10px] font-bold text-muted-foreground">
              {model}
            </span>
          ))}
        </div>
      )}

      {ollamaStatus === false && (
        <div className="mt-2 flex items-start gap-1.5 rounded-md bg-warning/5 px-2 py-1.5 text-[10px] text-warning">
          <AlertTriangle size={10} className="mt-0.5 shrink-0" />
          <span>Local AI is offline. Responses use rule-based fallback until Ollama is running.</span>
        </div>
      )}
    </div>
  );
};

export default AiContextBanner;
