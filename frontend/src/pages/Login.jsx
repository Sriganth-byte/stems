import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Layers3, LockKeyhole, Mail, ShieldCheck } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { getHomeRoute } from '../utils/roleRoutes';

const Login = () => {
  const [email, setEmail] = useState('admin@stems.com');
  const [password, setPassword] = useState('admin123');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const result = await login(email, password);
      if (result.success) {
        const storedUser = JSON.parse(localStorage.getItem('user'));
        navigate(getHomeRoute(storedUser?.role), { replace: true });
      } else {
        setError(result.message || 'Login failed');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please check your credentials and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen overflow-hidden bg-background text-foreground">
      <div className="grid min-h-screen lg:grid-cols-[1fr_0.92fr]">
        <section className="relative hidden border-r border-border/80 bg-[linear-gradient(180deg,hsl(var(--muted))_0%,hsl(var(--background))_100%)] p-10 lg:block">
          <Link to="/" className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm font-bold shadow-sm transition hover:border-primary/30 hover:text-primary">
            <ArrowLeft size={16} />
            Back to overview
          </Link>

          <div className="mt-16 max-w-xl login-rise">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-foreground text-background shadow-sm">
              <Layers3 size={24} />
            </div>
            <h1 className="mt-8 text-5xl font-black leading-tight tracking-normal">
              One secure workspace for every delivery role.
            </h1>
            <p className="mt-5 text-lg leading-8 text-muted-foreground">
              Sign in to access role-aware dashboards, project governance, task execution, client progress views, reports, and audit-ready operations.
            </p>
          </div>

          <div className="absolute bottom-10 left-10 right-10 rounded-lg border border-border/80 bg-card p-5 shadow-[0_24px_70px_rgba(15,23,42,0.12)] login-float">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Access posture</p>
                <p className="mt-1 text-xl font-black">Protected role-based routing</p>
              </div>
              <div className="rounded-lg bg-success/10 p-3 text-success">
                <ShieldCheck size={24} />
              </div>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {['Admin control', 'Scoped teams', 'Client-safe views'].map((item) => (
                <div key={item} className="rounded-lg border border-border bg-background p-3 text-sm font-bold">
                  {item}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="flex min-h-screen items-center justify-center px-5 py-10">
          <div className="w-full max-w-md login-rise">
            <div className="mb-8 flex items-center justify-between">
              <Link to="/" className="inline-flex items-center gap-2 text-sm font-bold text-muted-foreground transition hover:text-primary lg:hidden">
                <ArrowLeft size={16} />
                Overview
              </Link>
              <div className="ml-auto inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-bold uppercase tracking-wide text-muted-foreground shadow-sm">
                <LockKeyhole size={14} className="text-primary" />
                Secure login
              </div>
            </div>

            <div className="rounded-lg border border-border/80 bg-card p-6 shadow-[0_24px_70px_rgba(15,23,42,0.10)]">
              <div className="mb-7">
                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/15">
                  <Layers3 size={24} />
                </div>
                <h2 className="text-3xl font-black tracking-normal">Welcome back</h2>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  Continue to the Smart Task & Employee Management workspace.
                </p>
              </div>

              {error && (
                <div className="mb-5 rounded-lg border border-danger/25 bg-danger/10 px-4 py-3 text-sm font-semibold text-danger">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label className="mb-2 block text-sm font-bold text-foreground">Email address</label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <input
                      className="h-11 w-full rounded-lg border border-input bg-background pl-10 pr-4 text-sm font-semibold shadow-[inset_0_1px_2px_rgba(15,23,42,0.04)] transition placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@company.com"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-bold text-foreground">Password</label>
                  <div className="relative">
                    <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <input
                      className="h-11 w-full rounded-lg border border-input bg-background pl-10 pr-11 text-sm font-semibold shadow-[inset_0_1px_2px_rgba(15,23,42,0.04)] transition placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      required
                    />
                    <button
                      type="button"
                      className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition hover:bg-muted hover:text-foreground"
                      onClick={() => setShowPassword((value) => !value)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-primary px-5 text-sm font-black text-primary-foreground shadow-sm transition hover:bg-primary/90 disabled:pointer-events-none disabled:opacity-60"
                  disabled={loading}
                >
                  {loading ? 'Signing in...' : 'Sign in to workspace'}
                </button>
              </form>

              <div className="mt-6 rounded-lg border border-border bg-muted/25 p-4">
                <p className="text-xs font-black uppercase tracking-wide text-muted-foreground">Seeded credentials</p>
                <div className="mt-3 space-y-2 text-sm">
                  <p><span className="font-bold text-foreground">Admin:</span> admin@stems.com / admin123</p>
                  <p><span className="font-bold text-foreground">Other users:</span> any seeded email / Stems@2026</p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
};

export default Login;
