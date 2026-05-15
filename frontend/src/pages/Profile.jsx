import { useEffect, useState } from 'react';
import { BriefcaseBusiness, CheckCircle2, KeyRound, Mail, Save, ShieldCheck, UserRound } from 'lucide-react';
import authApi from '../api/authApi';
import { useAuth } from '../auth/AuthContext';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import LoadingSkeleton from '../components/common/LoadingSkeleton';
import ErrorState from '../components/common/ErrorState';
import { RoleBadge } from '../components/common/Badge';

const Field = ({ label, children }) => (
  <label className="block">
    <span className="mb-2 block text-sm font-bold text-foreground">{label}</span>
    {children}
  </label>
);

const inputClass = 'h-11 w-full rounded-lg border border-input bg-background px-3 text-sm font-semibold shadow-[inset_0_1px_2px_rgba(15,23,42,0.04)] transition placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10 disabled:cursor-not-allowed disabled:bg-muted/40 disabled:text-muted-foreground';
const textareaClass = 'min-h-28 w-full rounded-lg border border-input bg-background px-3 py-3 text-sm font-semibold shadow-[inset_0_1px_2px_rgba(15,23,42,0.04)] transition placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10';

const Profile = () => {
  const { refreshUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({ name: '', email: '', phone: '', designation: '', skills: '' });
  const [passwordForm, setPasswordForm] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadProfile = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await authApi.getProfile();
      const data = response.data;
      setProfile(data);
      setForm({
        name: data.name || '',
        email: data.email || '',
        phone: data.profile?.phone || '',
        designation: data.profile?.designation || '',
        skills: data.profile?.skills || '',
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load your profile.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const response = await authApi.updateProfile(form);
      setProfile(response.data);
      refreshUser(response.data);
      setSuccess('Profile updated successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to update your profile.');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (event) => {
    event.preventDefault();
    setChangingPassword(true);
    setError('');
    setSuccess('');

    if (passwordForm.new_password !== passwordForm.confirm_password) {
      setError('New password and confirmation do not match.');
      setChangingPassword(false);
      return;
    }

    try {
      await authApi.changePassword(passwordForm.current_password, passwordForm.new_password);
      setPasswordForm({ current_password: '', new_password: '', confirm_password: '' });
      setSuccess('Password changed successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to change password.');
    } finally {
      setChangingPassword(false);
    }
  };

  if (loading) {
    return <LoadingSkeleton variant="card" count={3} />;
  }

  if (error && !profile) {
    return <ErrorState title="Profile unavailable" description={error} onRetry={loadProfile} />;
  }

  const accountStatus = profile?.is_active ? 'Active' : 'Inactive';

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="text-sm font-black uppercase tracking-wide text-primary">My Profile</p>
          <h1 className="mt-2 text-3xl font-black tracking-normal text-foreground">Account and personal details</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Update your own contact details, role context, and password from one shared page.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <RoleBadge role={profile?.role} />
          <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold ${profile?.is_active ? 'border-success/20 bg-success/10 text-success' : 'border-danger/20 bg-danger/10 text-danger'}`}>
            <CheckCircle2 size={13} />
            {accountStatus}
          </span>
        </div>
      </div>

      {(error || success) && (
        <div className={`rounded-lg border px-4 py-3 text-sm font-semibold ${error ? 'border-danger/25 bg-danger/10 text-danger' : 'border-success/25 bg-success/10 text-success'}`}>
          {error || success}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
        <Card className="space-y-5">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/15">
              <UserRound size={30} />
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-xl font-black text-foreground">{profile?.name}</h2>
              <p className="truncate text-sm text-muted-foreground">{profile?.email}</p>
            </div>
          </div>

          <div className="grid gap-3">
            {[
              ['Role', profile?.role?.replaceAll('_', ' ')],
              ['Department', profile?.profile?.department_name || 'Not assigned'],
              ['Designation', profile?.profile?.designation || 'Not set'],
              ['Manager', profile?.profile?.manager_name || 'Not assigned'],
              ['Employee Code', profile?.profile?.employee_code || 'Not assigned'],
              ['Joined', profile?.profile?.joining_date || 'Not available'],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between gap-4 rounded-lg border border-border bg-muted/20 px-3 py-2">
                <span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{label}</span>
                <span className="truncate text-sm font-bold text-foreground">{value}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-lg bg-primary/10 p-2 text-primary">
              <BriefcaseBusiness size={20} />
            </div>
            <div>
              <h2 className="text-lg font-black">Editable profile</h2>
              <p className="text-sm text-muted-foreground">These updates apply to your own account only.</p>
            </div>
          </div>

          <form onSubmit={handleSave} className="grid gap-5 md:grid-cols-2">
            <Field label="Full name">
              <input className={inputClass} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </Field>
            <Field label="Email address">
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input className={`${inputClass} pl-10`} type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
              </div>
            </Field>
            <Field label="Phone">
              <input className={inputClass} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91..." />
            </Field>
            <Field label="Designation">
              <input className={inputClass} value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} placeholder="Your role title" />
            </Field>
            <div className="md:col-span-2">
              <Field label="Skills / summary">
                <textarea className={textareaClass} value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} placeholder="Skills, responsibilities, or profile summary" />
              </Field>
            </div>
            <div className="md:col-span-2">
              <Button type="submit" isLoading={saving} leftIcon={<Save size={16} />}>
                Save profile
              </Button>
            </div>
          </form>
        </Card>
      </div>

      <Card>
        <div className="mb-5 flex items-center gap-3">
          <div className="rounded-lg bg-warning/10 p-2 text-warning">
            <KeyRound size={20} />
          </div>
          <div>
            <h2 className="text-lg font-black">Change password</h2>
            <p className="text-sm text-muted-foreground">Use a strong password with at least 8 characters.</p>
          </div>
        </div>
        <form onSubmit={handlePasswordChange} className="grid gap-5 md:grid-cols-3">
          <Field label="Current password">
            <input className={inputClass} type="password" value={passwordForm.current_password} onChange={(e) => setPasswordForm({ ...passwordForm, current_password: e.target.value })} required />
          </Field>
          <Field label="New password">
            <input className={inputClass} type="password" value={passwordForm.new_password} onChange={(e) => setPasswordForm({ ...passwordForm, new_password: e.target.value })} required minLength={8} />
          </Field>
          <Field label="Confirm password">
            <input className={inputClass} type="password" value={passwordForm.confirm_password} onChange={(e) => setPasswordForm({ ...passwordForm, confirm_password: e.target.value })} required minLength={8} />
          </Field>
          <div className="md:col-span-3">
            <Button type="submit" variant="outline" isLoading={changingPassword} leftIcon={<ShieldCheck size={16} />}>
              Update password
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
};

export default Profile;
