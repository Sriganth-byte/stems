import { AlertTriangle } from 'lucide-react';
import Button from './Button';

const ErrorState = ({ title = 'Something went wrong', description = 'Please try again.', onRetry }) => (
  <div className="rounded-lg border border-danger/20 bg-danger/5 p-6 text-center">
    <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-danger/10 text-danger">
      <AlertTriangle size={22} />
    </div>
    <h3 className="text-base font-bold text-foreground">{title}</h3>
    <p className="mt-1 text-sm text-muted-foreground">{description}</p>
    {onRetry && (
      <Button className="mt-4" variant="outline" onClick={onRetry}>
        Retry
      </Button>
    )}
  </div>
);

export default ErrorState;
