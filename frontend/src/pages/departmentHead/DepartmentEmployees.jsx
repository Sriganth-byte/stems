import { useEffect, useMemo, useState } from 'react';
import {
  Activity, CheckCircle2, ChevronDown, ChevronUp, Mail, RefreshCw,
  Shield, User, Users, Power,
} from 'lucide-react';
import { departmentHeadApi } from '../../api/roleApi';
import Card from '../../components/common/Card';
import PageHeader from '../../components/common/PageHeader';
import Loading from '../../components/common/Loading';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import ProgressBar from '../../components/common/ProgressBar';
import Badge, { RoleBadge } from '../../components/common/Badge';
import Button from '../../components/common/Button';
import { toast } from '../../components/common/Toast';

/* ── helpers ────────────────────────────────────────────── */
const workloadVariant = level => ({ HIGH: 'danger', MEDIUM: 'warning', LOW: 'success' }[level] || 'neutral');
const workloadLevel = active => active > 8 ? 'HIGH' : active >= 4 ? 'MEDIUM' : 'LOW';

const Kpi = ({ label, value, icon: Icon, tone = 'primary' }) => {
  const tones = {
    primary: 'bg-primary/10 text-primary', success: 'bg-success/10 text-success',
    danger: 'bg-danger/10 text-danger', info: 'bg-info/10 text-info',
  };
  return (
    <Card>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{label}</p>
          <p className="mt-2 text-3xl font-black text-foreground">{value ?? 0}</p>
        </div>
        <div className={`rounded-xl p-3 ${tones[tone]}`}><Icon size={22} /></div>
      </div>
    </Card>
  );
};

/* ── employee detail drawer inline card ─────────────────── */
const EmployeeCard = ({ emp, onToggleStatus }) => {
  const [open, setOpen] = useState(false);
  const level = workloadLevel(emp.active_tasks ?? 0);
  const completion = emp.active_tasks + emp.completed_tasks > 0
    ? Math.round((emp.completed_tasks / (emp.active_tasks + emp.completed_tasks)) * 100) : 0;

  return (
    <Card className="overflow-hidden transition-shadow hover:shadow-md">
      {/* avatar + header row */}
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-lg font-black text-primary">
          {(emp.name || '?')[0].toUpperCase()}
        </div>
        <div className="flex-1 min-w-0">
          <p className="truncate font-bold text-foreground">{emp.name || '—'}</p>
          <p className="flex items-center gap-1 text-xs text-muted-foreground truncate">
            <Mail size={10} /> {emp.email || '—'}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">{emp.designation || 'No designation'}</p>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <RoleBadge role={emp.role} />
          <Badge variant={workloadVariant(level)}>{level} LOAD</Badge>
          {['EMPLOYEE', 'PROJECT_MANAGER'].includes(emp.role) && (
            <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => onToggleStatus(emp)}>
              <Power size={14} />
            </Button>
          )}
        </div>
      </div>

      {/* task summary row */}
      <div className="mt-3 grid grid-cols-3 divide-x divide-border rounded-lg bg-muted/40 text-center text-xs">
        <div className="py-2">
          <p className={`font-black ${emp.active_tasks > 8 ? 'text-danger' : 'text-foreground'}`}>{emp.active_tasks ?? 0}</p>
          <p className="text-muted-foreground">Active</p>
        </div>
        <div className="py-2">
          <p className="font-black text-success">{emp.completed_tasks ?? 0}</p>
          <p className="text-muted-foreground">Done</p>
        </div>
        <div className="py-2">
          <p className="font-black text-foreground">{completion}%</p>
          <p className="text-muted-foreground">Rate</p>
        </div>
      </div>

      {/* completion bar */}
      <div className="mt-3">
        <div className="mb-1 flex justify-between text-xs text-muted-foreground">
          <span>Completion</span><span className="font-semibold">{completion}%</span>
        </div>
        <ProgressBar value={completion} />
      </div>

      {/* expand for more details */}
      <button onClick={() => setOpen(o => !o)} className="mt-3 flex w-full items-center justify-between text-xs font-semibold text-primary hover:underline">
        {open ? 'Less details' : 'More details'}
        {open ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
      </button>
      {open && (
        <div className="mt-3 grid grid-cols-2 gap-2 rounded-lg bg-muted/30 p-3 text-xs">
          <div><span className="font-semibold text-muted-foreground">Employee Code</span><p className="font-bold">{emp.employee_code || '—'}</p></div>
          <div><span className="font-semibold text-muted-foreground">Department</span><p className="font-bold">{emp.department_name || '—'}</p></div>
          <div><span className="font-semibold text-muted-foreground">Manager</span><p className="font-bold">{emp.manager_name || '—'}</p></div>
          <div><span className="font-semibold text-muted-foreground">Skills</span><p className="font-bold truncate">{emp.skills || '—'}</p></div>
        </div>
      )}
    </Card>
  );
};

/* ── main ────────────────────────────────────────────────── */
const DepartmentEmployees = () => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [loadFilter, setLoadFilter] = useState('');
  const [view, setView] = useState('grid'); // 'grid' | 'table'

  const load = async () => {
    setLoading(true); setError('');
    try {
      const res = await departmentHeadApi.employees();
      setRows(res.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load employees');
    } finally { setLoading(false); }
  };

  const toggleStatus = async (emp) => {
    try {
      await departmentHeadApi.updateEmployeeStatus(emp.user_id, !emp.is_active);
      toast.success(!emp.is_active ? 'Employee activated' : 'Employee deactivated');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update employee status');
    }
  };

  useEffect(() => { load(); }, []);

  const roles = useMemo(() => [...new Set(rows.map(r => r.role).filter(Boolean))], [rows]);

  const filtered = useMemo(() => rows.filter(r => {
    const level = workloadLevel(r.active_tasks ?? 0);
    return (
      (!roleFilter || r.role === roleFilter) &&
      (!loadFilter || level === loadFilter) &&
      (!search || [r.name, r.email, r.designation, r.role].filter(Boolean).join(' ').toLowerCase().includes(search.toLowerCase()))
    );
  }), [rows, search, roleFilter, loadFilter]);

  /* summary counts */
  const summary = useMemo(() => ({
    total: rows.length,
    highLoad: rows.filter(r => workloadLevel(r.active_tasks) === 'HIGH').length,
    totalActive: rows.reduce((s, r) => s + (r.active_tasks ?? 0), 0),
    totalCompleted: rows.reduce((s, r) => s + (r.completed_tasks ?? 0), 0),
  }), [rows]);

  if (loading) return <Loading message="Loading department employees..." />;
  if (error) return <ErrorState description={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <PageHeader title="Department Employees" description="Workload, productivity, and team capacity at a glance.">
        <button onClick={load} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium hover:bg-muted">
          <RefreshCw size={14} /> Refresh
        </button>
      </PageHeader>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Kpi label="Total Employees" value={summary.total} icon={Users} />
        <Kpi label="High Workload" value={summary.highLoad} icon={Activity} tone="danger" />
        <Kpi label="Active Tasks" value={summary.totalActive} icon={User} tone="info" />
        <Kpi label="Tasks Completed" value={summary.totalCompleted} icon={CheckCircle2} tone="success" />
      </div>

      {/* Filters + view toggle */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search by name, email, or designation…"
          className="h-9 flex-1 rounded-lg border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary/20"
        />
        <div className="flex flex-wrap gap-1.5">
          <button onClick={() => setRoleFilter('')}
            className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${!roleFilter ? 'border-primary bg-primary text-white' : 'border-border bg-card text-muted-foreground hover:bg-muted'}`}>
            All Roles
          </button>
          {roles.map(r => (
            <button key={r} onClick={() => setRoleFilter(r === roleFilter ? '' : r)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${roleFilter === r ? 'border-primary bg-primary text-white' : 'border-border bg-card text-muted-foreground hover:bg-muted'}`}>
              {r.replace('_', ' ')}
            </button>
          ))}
        </div>
        <div className="flex gap-1.5">
          {['', 'HIGH', 'MEDIUM', 'LOW'].map(l => (
            <button key={l || 'ALL'} onClick={() => setLoadFilter(l)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${loadFilter === l ? 'border-primary bg-primary text-white' : 'border-border bg-card text-muted-foreground hover:bg-muted'}`}>
              {l || 'All Load'}
            </button>
          ))}
        </div>
        <div className="flex gap-1 rounded-lg border border-border bg-muted p-1">
          <button onClick={() => setView('grid')} className={`rounded px-3 py-1 text-xs font-bold transition-colors ${view === 'grid' ? 'bg-card shadow' : ''}`}>Grid</button>
          <button onClick={() => setView('table')} className={`rounded px-3 py-1 text-xs font-bold transition-colors ${view === 'table' ? 'bg-card shadow' : ''}`}>Table</button>
        </div>
      </div>

      {/* Empty */}
      {filtered.length === 0 && <EmptyState icon={Users} title="No employees match the filter" />}

      {/* Grid view */}
      {filtered.length > 0 && view === 'grid' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map(emp => <EmployeeCard key={emp.user_id || emp.id} emp={emp} onToggleStatus={toggleStatus} />)}
        </div>
      )}

      {/* Table view */}
      {filtered.length > 0 && view === 'table' && (
        <Card className="overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Designation</th>
                <th className="px-4 py-3">Active</th>
                <th className="px-4 py-3">Completed</th>
                <th className="px-4 py-3">Load</th>
                <th className="px-4 py-3">Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map(emp => {
                const level = workloadLevel(emp.active_tasks ?? 0);
                const rate = (emp.active_tasks + emp.completed_tasks) > 0
                  ? Math.round((emp.completed_tasks / (emp.active_tasks + emp.completed_tasks)) * 100) : 0;
                return (
                  <tr key={emp.user_id || emp.id} className="transition-colors hover:bg-muted/30">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-black text-primary">
                          {(emp.name || '?')[0].toUpperCase()}
                        </div>
                        <div>
                          <p className="font-semibold">{emp.name}</p>
                          <p className="text-xs text-muted-foreground">{emp.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3"><RoleBadge role={emp.role} /></td>
                    <td className="px-4 py-3 text-muted-foreground">{emp.designation || '—'}</td>
                    <td className="px-4 py-3 font-bold">{emp.active_tasks ?? 0}</td>
                    <td className="px-4 py-3 font-bold text-success">{emp.completed_tasks ?? 0}</td>
                    <td className="px-4 py-3"><Badge variant={workloadVariant(level)}>{level}</Badge></td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 min-w-24">
                        <ProgressBar value={rate} className="flex-1" />
                        <span className="text-xs font-bold">{rate}%</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
};

export default DepartmentEmployees;
