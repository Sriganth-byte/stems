import { useEffect, useMemo, useState } from 'react';
import {
  CalendarClock, CheckCircle2, Database, Lock, Play,
  RefreshCcw, Save, Settings as SettingsIcon, Shield, UploadCloud, Zap
} from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import DataTable from '../../components/common/DataTable';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import ErrorState from '../../components/common/ErrorState';
import { Checkbox, Input, Label, Select } from '../../components/common/FormElements';
import { toast } from '../../components/common/Toast';
import settingsApi from '../../api/settingsApi';
import automationApi from '../../api/automationApi';

const SETTINGS_GROUPS = [
  {
    id: 'general',
    label: 'General',
    icon: SettingsIcon,
    keys: ['default_task_priority', 'allow_client_feedback', 'allow_viewer_exports'],
  },
  {
    id: 'security',
    label: 'Security',
    icon: Shield,
    keys: ['password_min_length', 'session_timeout_minutes'],
  },
  {
    id: 'files',
    label: 'Files',
    icon: UploadCloud,
    keys: ['max_upload_size_mb', 'allowed_file_extensions'],
  },
  {
    id: 'automation',
    label: 'Automation',
    icon: Zap,
    keys: ['enable_automation_jobs'],
  },
];

const PRIORITY_OPTIONS = [
  { label: 'Low', value: 'LOW' },
  { label: 'Medium', value: 'MEDIUM' },
  { label: 'High', value: 'HIGH' },
  { label: 'Critical', value: 'CRITICAL' },
];

const JOB_TYPES = [
  { value: 'overdue_check', label: 'Overdue Check' },
  { value: 'deadline_reminders', label: 'Deadline Reminders' },
  { value: 'workload_check', label: 'Workload Check' },
  { value: 'daily_summary', label: 'Daily Summary' },
];

const parseValue = (setting) => {
  if (!setting) return '';
  if (setting.value_type === 'boolean') return setting.value === true || setting.value === 'true';
  return setting.value ?? '';
};

const serializeValue = (setting, value) => {
  if (setting.value_type === 'boolean') return value ? 'true' : 'false';
  return String(value ?? '');
};

const SettingControl = ({ setting, value, onChange }) => {
  if (!setting) return null;

  if (setting.value_type === 'boolean') {
    return (
      <Checkbox
        checked={Boolean(value)}
        onChange={(event) => onChange(setting.key, event.target.checked)}
        label={Boolean(value) ? 'Enabled' : 'Disabled'}
      />
    );
  }

  if (setting.key === 'default_task_priority') {
    return (
      <Select
        value={value}
        onChange={(event) => onChange(setting.key, event.target.value)}
        options={PRIORITY_OPTIONS}
      />
    );
  }

  return (
    <Input
      type={setting.value_type === 'integer' ? 'number' : 'text'}
      value={value}
      min={setting.value_type === 'integer' ? 1 : undefined}
      onChange={(event) => onChange(setting.key, event.target.value)}
    />
  );
};

const SystemSettings = () => {
  const [activeTab, setActiveTab] = useState('general');
  const [settings, setSettings] = useState([]);
  const [draft, setDraft] = useState({});
  const [jobs, setJobs] = useState([]);
  const [newJob, setNewJob] = useState({ name: '', job_type: 'overdue_check', schedule: 'manual', is_active: true });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [jobActionId, setJobActionId] = useState(null);
  const [error, setError] = useState('');

  const settingsByKey = useMemo(
    () => Object.fromEntries(settings.map((setting) => [setting.key, setting])),
    [settings]
  );

  const activeGroup = SETTINGS_GROUPS.find((group) => group.id === activeTab) || SETTINGS_GROUPS[0];
  const activeSettings = activeGroup.keys.map((key) => settingsByKey[key]).filter(Boolean);

  const load = async () => {
    setError('');
    setLoading(true);
    try {
      const [settingsResponse, jobsResponse] = await Promise.all([
        settingsApi.list(),
        automationApi.jobs(),
      ]);
      const loadedSettings = settingsResponse.data || [];
      setSettings(loadedSettings);
      setDraft(Object.fromEntries(loadedSettings.map((setting) => [setting.key, parseValue(setting)])));
      setJobs(jobsResponse.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load system settings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleDraftChange = (key, value) => {
    setDraft((current) => ({ ...current, [key]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const dirtySettings = settings.filter((setting) => serializeValue(setting, draft[setting.key]) !== String(setting.value ?? ''));
      await Promise.all(dirtySettings.map((setting) => settingsApi.update(setting.key, {
        value: serializeValue(setting, draft[setting.key]),
        value_type: setting.value_type,
        description: setting.description,
        is_public: setting.is_public,
      })));
      toast.success(dirtySettings.length ? 'System settings updated successfully' : 'No settings changed');
      await load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateJob = async () => {
    if (!newJob.name.trim()) {
      toast.error('Job name is required');
      return;
    }

    setJobActionId('create');
    try {
      await automationApi.createJob(newJob);
      setNewJob({ name: '', job_type: 'overdue_check', schedule: 'manual', is_active: true });
      toast.success('Automation job created');
      await load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to create automation job');
    } finally {
      setJobActionId(null);
    }
  };

  const handleRunJob = async (job) => {
    setJobActionId(`run-${job.id}`);
    try {
      await automationApi.runJob(job.id);
      toast.success(`${job.name} completed`);
      await load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to run job');
    } finally {
      setJobActionId(null);
    }
  };

  const handleToggleJob = async (job) => {
    setJobActionId(`toggle-${job.id}`);
    try {
      await automationApi.toggleJob(job.id, !job.is_active);
      toast.success(`${job.name} ${job.is_active ? 'disabled' : 'enabled'}`);
      await load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to update job');
    } finally {
      setJobActionId(null);
    }
  };

  const jobColumns = [
    { key: 'name', title: 'Job' },
    { key: 'job_type', title: 'Type', render: (value) => value.replaceAll('_', ' ') },
    { key: 'schedule', title: 'Schedule' },
    { key: 'status', title: 'Status', render: (value) => <Badge variant={value === 'SUCCESS' ? 'success' : 'neutral'}>{value || 'IDLE'}</Badge> },
    { key: 'last_run_at', title: 'Last Run', render: (value) => value ? new Date(value).toLocaleString() : 'Never' },
    {
      key: 'is_active',
      title: 'Active',
      render: (value, row) => (
        <Button
          size="sm"
          variant={value ? 'success' : 'outline'}
          isLoading={jobActionId === `toggle-${row.id}`}
          onClick={() => handleToggleJob(row)}
        >
          {value ? 'Active' : 'Paused'}
        </Button>
      ),
    },
    {
      key: 'run',
      title: 'Run',
      render: (_, row) => (
        <Button
          size="sm"
          variant="outline"
          leftIcon={<Play size={14} />}
          isLoading={jobActionId === `run-${row.id}`}
          onClick={() => handleRunJob(row)}
        >
          Run
        </Button>
      ),
    },
  ];

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader title="System Settings" subtitle="Configure platform controls and automation." />
        <LoadingSkeleton rows={6} />
      </div>
    );
  }

  if (error) {
    return <ErrorState title="Settings unavailable" message={error} onRetry={load} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="System Settings"
        subtitle="Manage operational controls, security policy, files, and automation jobs."
      >
        <Button variant="outline" leftIcon={<RefreshCcw size={18} />} onClick={load}>
          Reload
        </Button>
        <Button leftIcon={<Save size={18} />} onClick={handleSave} isLoading={saving}>
          Save Changes
        </Button>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
        <Card className="lg:col-span-1" padding="p-3">
          <div className="space-y-1">
            {SETTINGS_GROUPS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-bold transition ${
                  activeTab === tab.id
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                <tab.icon size={17} />
                {tab.label}
              </button>
            ))}
          </div>
        </Card>

        <div className="space-y-4 lg:col-span-3">
          <Card>
            <div className="mb-5 flex items-center gap-3">
              <div className="rounded-lg bg-primary/10 p-2 text-primary">
                <activeGroup.icon size={20} />
              </div>
              <div>
                <h3 className="text-lg font-bold text-foreground">{activeGroup.label} Settings</h3>
                <p className="text-sm text-muted-foreground">Changes are persisted through the backend settings API.</p>
              </div>
            </div>

            <div className="space-y-5">
              {activeSettings.map((setting) => (
                <div key={setting.key} className="grid grid-cols-1 gap-3 rounded-lg border border-border p-4 md:grid-cols-[1fr_240px] md:items-center">
                  <div>
                    <Label className="mb-1">{setting.key.replaceAll('_', ' ')}</Label>
                    <p className="text-sm text-muted-foreground">{setting.description}</p>
                    <div className="mt-2 flex gap-2">
                      <Badge variant={setting.is_public ? 'info' : 'neutral'}>{setting.is_public ? 'Public' : 'Private'}</Badge>
                      <Badge variant="neutral">{setting.value_type}</Badge>
                    </div>
                  </div>
                  <SettingControl setting={setting} value={draft[setting.key]} onChange={handleDraftChange} />
                </div>
              ))}
            </div>
          </Card>

          {activeTab === 'automation' && (
            <>
              <Card>
                <div className="mb-5 flex items-center gap-3">
                  <div className="rounded-lg bg-info/10 p-2 text-info">
                    <CalendarClock size={20} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-foreground">Create Automation Job</h3>
                    <p className="text-sm text-muted-foreground">Manual and scheduled workers use these job definitions.</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_220px_180px_auto] md:items-end">
                  <div>
                    <Label>Job Name</Label>
                    <Input value={newJob.name} onChange={(event) => setNewJob({ ...newJob, name: event.target.value })} placeholder="Daily overdue detection" />
                  </div>
                  <div>
                    <Label>Job Type</Label>
                    <Select value={newJob.job_type} onChange={(event) => setNewJob({ ...newJob, job_type: event.target.value })} options={JOB_TYPES} />
                  </div>
                  <div>
                    <Label>Schedule</Label>
                    <Input value={newJob.schedule} onChange={(event) => setNewJob({ ...newJob, schedule: event.target.value })} placeholder="daily 09:00" />
                  </div>
                  <Button leftIcon={<CheckCircle2 size={16} />} onClick={handleCreateJob} isLoading={jobActionId === 'create'}>
                    Add Job
                  </Button>
                </div>
              </Card>

              <Card>
                <div className="mb-5 flex items-center gap-3">
                  <div className="rounded-lg bg-muted p-2 text-foreground">
                    <Database size={20} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-foreground">Automation Jobs</h3>
                    <p className="text-sm text-muted-foreground">Run jobs now, pause noisy workflows, and inspect last execution status.</p>
                  </div>
                </div>
                <DataTable columns={jobColumns} data={jobs} emptyMessage="No automation jobs created yet." />
              </Card>
            </>
          )}

          {activeTab === 'security' && (
            <Card className="border-warning/30 bg-warning/5">
              <div className="flex gap-3">
                <Lock className="mt-0.5 h-5 w-5 text-warning" />
                <div>
                  <p className="text-sm font-bold text-foreground">Security-sensitive changes</p>
                  <p className="text-sm text-muted-foreground">
                    Password and session settings are stored centrally. Existing sessions continue until token expiry or logout.
                  </p>
                </div>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

export default SystemSettings;
