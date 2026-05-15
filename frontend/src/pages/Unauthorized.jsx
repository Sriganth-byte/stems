import { ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import Button from '../components/common/Button';
import Card from '../components/common/Card';

const Unauthorized = () => (
  <div className="min-h-screen bg-background flex items-center justify-center px-4">
    <Card className="max-w-md w-full text-center">
      <div className="mx-auto mb-4 h-12 w-12 rounded-full bg-danger/10 text-danger flex items-center justify-center">
        <ShieldAlert size={26} />
      </div>
      <h1 className="text-2xl font-bold text-foreground">Access Restricted</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Your role does not have permission to view this area.
      </p>
      <div className="mt-6">
        <Link to="/login">
          <Button>Return to Sign In</Button>
        </Link>
      </div>
    </Card>
  </div>
);

export default Unauthorized;
