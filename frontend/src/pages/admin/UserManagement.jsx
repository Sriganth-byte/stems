import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Download,
  Edit2,
  Eye,
  KeyRound,
  Loader2,
  Mail,
  Power,
  PowerOff,
  RefreshCw,
  Search,
  Shield,
  Users,
  X
} from 'lucide-react';
import adminApi from '../../api/adminApi';
import { useAuth } from '../../auth/AuthContext';
import Button from '../../components/common/Button';
import Drawer from '../../components/common/Drawer';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import Modal from '../../components/common/Modal';
import PageHeader from '../../components/common/PageHeader';
import { Input, Label, Select } from '../../components/common/FormElements';
import { RoleBadge } from '../../components/common/Badge';
import { toast } from '../../components/common/Toast';

const ROLES = [
  { label: 'Admin', value: 'ADMIN' },
  { label: 'Department Head', value: 'DEPARTMENT_HEAD' },
  { label: 'Project Manager', value: 'PROJECT_MANAGER' },
  { label: 'Employee', value: 'EMPLOYEE' },
  { label: 'Client', value: 'CLIENT' },
  { label: 'Viewer', value: 'VIEWER' }
];

const ROLE_LABELS = ROLES.reduce((acc, role) => ({ ...acc, [role.value]: role.label }), {});
const SORTABLE = ['name', 'email', 'role', 'is_active', 'created_at', 'updated_at'];

const getInitials = (name = '') => name.split(' ').map(part => part[0]).join('').slice(0, 2).toUpperCase() || 'U';
const formatDate = (value) => (value ? new Date(value).toLocaleDateString() : '-');
const normalizeFilters = (filters) => Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== '' && value !== null && value !== undefined));

const StatusBadge = ({ active }) => (
  <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-xs font-bold ${active ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
    <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-emerald-500' : 'bg-rose-500'}`} />
    {active ? 'Active' : 'Inactive'}
  </span>
);

const Field = ({ label, value }) => (
  <div>
    <p className="text-xs font-bold uppercase text-muted-foreground">{label}</p>
    <p className="mt-1 text-sm font-semibold text-foreground break-words">{value || '-'}</p>
  </div>
);

const UserManagement = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', email: '', role: 'EMPLOYEE' });
  const [roleForm, setRoleForm] = useState('EMPLOYEE');
  const [passwordForm, setPasswordForm] = useState('');

  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 1 });
  const [filters, setFilters] = useState({
    search: '',
    role: '',
    status: ''
  });
  const [sort, setSort] = useState({ sort_by: 'created_at', order: 'desc' });

  const selectedUsers = useMemo(() => users.filter(user => selectedIds.includes(user.id)), [users, selectedIds]);
  const allVisibleSelected = users.length > 0 && users.every(user => selectedIds.includes(user.id));

  const summaryCards = useMemo(() => {
    const byRole = summary?.count_by_role || {};
    return [
      { label: 'Total Users', value: summary?.total_users ?? 0, icon: Users },
      { label: 'Active Users', value: summary?.active_users ?? 0, icon: CheckCircle2 },
      { label: 'Inactive Users', value: summary?.inactive_users ?? 0, icon: PowerOff },
      { label: 'Admins', value: byRole.ADMIN ?? 0, icon: Shield },
      { label: 'Department Heads', value: byRole.DEPARTMENT_HEAD ?? 0, icon: Users },
      { label: 'Project Managers', value: byRole.PROJECT_MANAGER ?? 0, icon: Users },
      { label: 'Employees', value: byRole.EMPLOYEE ?? 0, icon: Users },
      { label: 'Clients', value: byRole.CLIENT ?? 0, icon: Users },
      { label: 'Viewers', value: byRole.VIEWER ?? 0, icon: Eye }
    ];
  }, [summary]);

  const fetchSummary = async () => {
    setSummaryLoading(true);
    try {
      const res = await adminApi.getUserSummary();
      setSummary(res.data);
    } catch (err) {
      toast.error('Failed to load user summary');
    } finally {
      setSummaryLoading(false);
    }
  };

  const fetchUsers = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.getUsers({
        page: pagination.page,
        limit: pagination.limit,
        ...normalizeFilters(filters),
        ...sort
      });
      setUsers(res.data || []);
      setPagination(prev => ({
        ...prev,
        total: res.pagination?.total || 0,
        pages: res.pagination?.pages || 1
      }));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSummary();
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [pagination.page, pagination.limit, filters, sort]);

  const refreshAll = () => {
    fetchUsers();
    fetchSummary();
  };

  const setFilter = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPagination(prev => ({ ...prev, page: 1 }));
    setSelectedIds([]);
  };

  const clearFilters = () => {
    setFilters({ search: '', role: '', status: '' });
    setPagination(prev => ({ ...prev, page: 1 }));
    setSelectedIds([]);
  };

  const handleSort = (key) => {
    if (!SORTABLE.includes(key)) return;
    setSort(prev => ({
      sort_by: key,
      order: prev.sort_by === key && prev.order === 'asc' ? 'desc' : 'asc'
    }));
  };

  const toggleSelection = (id) => {
    setSelectedIds(prev => (prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]));
  };

  const toggleAllVisible = () => {
    if (allVisibleSelected) {
      setSelectedIds(prev => prev.filter(id => !users.some(user => user.id === id)));
    } else {
      setSelectedIds(prev => Array.from(new Set([...prev, ...users.map(user => user.id)])));
    }
  };

  const openDetails = async (user) => {
    try {
      const res = await adminApi.getUserById(user.id);
      setSelectedUser(res.data);
      setDrawerOpen(true);
    } catch (err) {
      toast.error('Failed to load user details');
    }
  };

  const openEdit = (user) => {
    setSelectedUser(user);
    setEditForm({ name: user.name, email: user.email, role: user.role });
    setEditOpen(true);
  };

  const saveEdit = async () => {
    setSaving(true);
    try {
      await adminApi.updateUser(selectedUser.id, editForm);
      toast.success('User updated');
      setEditOpen(false);
      refreshAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update user');
    } finally {
      setSaving(false);
    }
  };

  const runConfirmed = async () => {
    if (!confirm?.onConfirm) return;
    setSaving(true);
    try {
      await confirm.onConfirm({ role: roleForm, password: passwordForm });
      setConfirm(null);
      setPasswordForm('');
      refreshAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    } finally {
      setSaving(false);
    }
  };

  const confirmStatus = (targetUser) => {
    const isActivating = !targetUser.is_active;
    setConfirm({
      title: `${isActivating ? 'Activate' : 'Deactivate'} user`,
      message: `${targetUser.name} will be ${isActivating ? 'allowed back into' : 'blocked from'} the system.`,
      confirmText: isActivating ? 'Activate' : 'Deactivate',
      variant: isActivating ? 'success' : 'danger',
      onConfirm: async () => {
        await adminApi.updateUserStatus(targetUser.id, { is_active: isActivating });
        toast.success(`User ${isActivating ? 'activated' : 'deactivated'}`);
      }
    });
  };

  const confirmRole = (targetUser) => {
    setSelectedUser(targetUser);
    setRoleForm(targetUser.role);
    setConfirm({
      title: 'Change role',
      message: `${targetUser.name} will receive the selected role.`,
      confirmText: 'Update role',
      variant: 'primary',
      body: 'role',
      onConfirm: async ({ role }) => {
        await adminApi.changeUserRole(targetUser.id, { role });
        toast.success('Role updated');
      }
    });
  };

  const confirmPasswordReset = (targetUser) => {
    setSelectedUser(targetUser);
    setPasswordForm('');
    setConfirm({
      title: 'Reset password',
      message: `Set a new temporary password for ${targetUser.name}.`,
      confirmText: 'Reset password',
      variant: 'danger',
      body: 'password',
      onConfirm: async ({ password }) => {
        await adminApi.resetUserPassword(targetUser.id, { password });
        toast.success('Password reset');
      }
    });
  };

  const confirmBulkStatus = (isActive) => {
    setConfirm({
      title: `${isActive ? 'Activate' : 'Deactivate'} selected users`,
      message: `${selectedIds.length} selected user(s) will be ${isActive ? 'activated' : 'deactivated'}.`,
      confirmText: isActive ? 'Activate selected' : 'Deactivate selected',
      variant: isActive ? 'success' : 'danger',
      onConfirm: async () => {
        await adminApi.bulkUpdateUserStatus({ user_ids: selectedIds, is_active: isActive });
        toast.success('Bulk status updated');
        setSelectedIds([]);
      }
    });
  };

  const confirmBulkRole = () => {
    setRoleForm('EMPLOYEE');
    setConfirm({
      title: 'Update selected roles',
      message: `${selectedIds.length} selected user(s) will receive the selected role.`,
      confirmText: 'Update selected',
      variant: 'primary',
      body: 'role',
      onConfirm: async ({ role }) => {
        await adminApi.bulkUpdateUserRole({ user_ids: selectedIds, role });
        toast.success('Bulk role updated');
        setSelectedIds([]);
      }
    });
  };

  const exportCsv = async () => {
    try {
      const params = selectedIds.length
        ? { selected_ids: selectedIds.join(',') }
        : normalizeFilters(filters);
      const response = await adminApi.exportUsers(params);
      const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'users.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('CSV export started');
    } catch (err) {
      toast.error('Failed to export users');
    }
  };

  const SortIcon = ({ column }) => {
    if (sort.sort_by !== column) return <ChevronDown size={14} className="text-muted-foreground/50" />;
    return sort.order === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />;
  };

  return (
    <div className="space-y-5">
      <PageHeader title="User Management" subtitle="Search, govern, and maintain user access across roles and account status">
        <div className="flex gap-2">
          <Button variant="outline" leftIcon={<RefreshCw size={16} />} onClick={refreshAll}>Refresh</Button>
          <Button leftIcon={<Download size={16} />} onClick={exportCsv}>Export CSV</Button>
        </div>
      </PageHeader>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-9">
        {summaryCards.map(({ label, value, icon: Icon }) => (
          <div key={label} className="rounded-lg border border-border bg-card p-4 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-bold uppercase text-muted-foreground">{label}</p>
              <Icon size={16} className="text-primary" />
            </div>
            <p className="mt-3 text-2xl font-bold text-foreground">{summaryLoading ? '-' : value}</p>
          </div>
        ))}
      </div>

      <div className="rounded-lg border border-border bg-card shadow-sm">
        <div className="border-b border-border p-4">
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(260px,1.5fr)_repeat(2,minmax(160px,1fr))]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
              <Input className="pl-9" placeholder="Search name, email, or role" value={filters.search} onChange={e => setFilter('search', e.target.value)} />
            </div>
            <select className="h-10 rounded-lg border border-input bg-card px-3 text-sm" value={filters.role} onChange={e => setFilter('role', e.target.value)}>
              <option value="">All roles</option>
              {ROLES.map(role => <option key={role.value} value={role.value}>{role.label}</option>)}
            </select>
            <select className="h-10 rounded-lg border border-input bg-card px-3 text-sm" value={filters.status} onChange={e => setFilter('status', e.target.value)}>
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <Button variant="ghost" size="sm" leftIcon={<X size={14} />} onClick={clearFilters}>Clear filters</Button>
            {selectedIds.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-muted-foreground">{selectedIds.length} selected</span>
                <Button size="sm" variant="outline" onClick={() => confirmBulkStatus(true)}>Activate</Button>
                <Button size="sm" variant="outline" onClick={() => confirmBulkStatus(false)}>Deactivate</Button>
                <Button size="sm" variant="outline" onClick={confirmBulkRole}>Role</Button>
              </div>
            )}
          </div>
        </div>

        {error ? (
          <div className="p-6"><ErrorState description={error} onRetry={fetchUsers} /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1040px] text-left text-sm">
              <thead className="bg-muted/60 text-xs font-bold uppercase text-muted-foreground">
                <tr>
                  <th className="w-10 px-4 py-3">
                    <input type="checkbox" checked={allVisibleSelected} onChange={toggleAllVisible} />
                  </th>
                  {[
                    ['name', 'User'],
                    ['email', 'Email'],
                    ['role', 'Role'],
                    ['is_active', 'Status'],
                    ['created_at', 'Created'],
                    ['updated_at', 'Updated']
                  ].map(([key, label]) => (
                    <th key={key} className="px-4 py-3">
                      <button className="inline-flex items-center gap-1 font-bold" onClick={() => handleSort(key)}>
                        {label}<SortIcon column={key} />
                      </button>
                    </th>
                  ))}
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {loading && (
                  <tr>
                    <td colSpan="8" className="px-4 py-12 text-center text-muted-foreground">
                      <Loader2 className="mx-auto mb-2 h-6 w-6 animate-spin" />
                      Loading users
                    </td>
                  </tr>
                )}
                {!loading && users.length === 0 && (
                  <tr>
                    <td colSpan="8" className="p-6">
                      <EmptyState title="No users found" description="Adjust filters or search terms to find matching users." />
                    </td>
                  </tr>
                )}
                {!loading && users.map(row => (
                  <tr key={row.id} className="hover:bg-muted/30">
                    <td className="px-4 py-4">
                      <input type="checkbox" checked={selectedIds.includes(row.id)} onChange={() => toggleSelection(row.id)} />
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-xs font-bold text-primary">{getInitials(row.name)}</div>
                        <div>
                          <p className="font-bold text-foreground">{row.name}</p>
                          <p className="text-xs text-muted-foreground">ID {row.id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <Mail size={14} className="text-muted-foreground" />
                        <div>
                          <p className="font-semibold text-foreground">{row.email}</p>
                          <p className="text-xs text-muted-foreground">{row.email_domain}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4"><RoleBadge role={row.role} /></td>
                    <td className="px-4 py-4"><StatusBadge active={row.is_active} /></td>
                    <td className="px-4 py-4 text-muted-foreground">{formatDate(row.created_at)}</td>
                    <td className="px-4 py-4 text-muted-foreground">{formatDate(row.updated_at)}</td>
                    <td className="px-4 py-4">
                      <div className="flex justify-end gap-1">
                        <Button title="View details" variant="ghost" size="icon" className="h-8 w-8" onClick={() => openDetails(row)}><Eye size={15} /></Button>
                        <Button title="Edit user" variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(row)}><Edit2 size={15} /></Button>
                        <Button title="Change role" variant="ghost" size="icon" className="h-8 w-8" onClick={() => confirmRole(row)}><Shield size={15} /></Button>
                        <Button title="Reset password" variant="ghost" size="icon" className="h-8 w-8" onClick={() => confirmPasswordReset(row)}><KeyRound size={15} /></Button>
                        <Button title={row.is_active ? 'Deactivate' : 'Activate'} variant="ghost" size="icon" className={`h-8 w-8 ${row.is_active ? 'text-danger' : 'text-success'}`} onClick={() => confirmStatus(row)}>
                          {row.is_active ? <PowerOff size={15} /> : <Power size={15} />}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-col gap-3 border-t border-border p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            Showing {users.length} of {pagination.total} users
          </p>
          <div className="flex items-center gap-2">
            <select className="h-9 rounded-lg border border-input bg-card px-2 text-sm" value={pagination.limit} onChange={e => setPagination({ ...pagination, page: 1, limit: Number(e.target.value) })}>
              {[10, 20, 50, 100].map(size => <option key={size} value={size}>{size} / page</option>)}
            </select>
            <Button variant="outline" size="icon" className="h-9 w-9" isDisabled={pagination.page <= 1} onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}><ChevronLeft size={16} /></Button>
            <span className="text-sm font-semibold">Page {pagination.page} of {pagination.pages}</span>
            <Button variant="outline" size="icon" className="h-9 w-9" isDisabled={pagination.page >= pagination.pages} onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}><ChevronRight size={16} /></Button>
          </div>
        </div>
      </div>

      <Drawer isOpen={drawerOpen} onClose={() => setDrawerOpen(false)} title="User Details" size="lg">
        {selectedUser && (
          <div className="space-y-6">
            <div className="rounded-lg border border-border bg-muted/30 p-5">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-primary text-lg font-bold text-primary-foreground">{getInitials(selectedUser.name)}</div>
                <div>
                  <h3 className="text-lg font-bold">{selectedUser.name}</h3>
                  <div className="mt-2 flex items-center gap-2"><RoleBadge role={selectedUser.role} /><StatusBadge active={selectedUser.is_active} /></div>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Email" value={selectedUser.email} />
              <Field label="Email Domain" value={selectedUser.email_domain} />
              <Field label="Department" value={selectedUser.department_name} />
              <Field label="Designation" value={selectedUser.designation} />
              <Field label="Phone" value={selectedUser.phone} />
              <Field label="Manager" value={selectedUser.manager_name} />
              <Field label="Assigned Tasks" value={selectedUser.assigned_tasks_count} />
              <Field label="Completed Tasks" value={selectedUser.completed_tasks_count} />
              <Field label="Created" value={formatDate(selectedUser.created_at)} />
              <Field label="Updated" value={formatDate(selectedUser.updated_at)} />
            </div>
          </div>
        )}
      </Drawer>

      <Modal isOpen={editOpen} onClose={() => setEditOpen(false)} title="Edit User" footer={<><Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button><Button isLoading={saving} onClick={saveEdit}>Save changes</Button></>}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label>Full Name</Label>
            <Input value={editForm.name} onChange={e => setEditForm({ ...editForm, name: e.target.value })} />
          </div>
          <div>
            <Label>Email</Label>
            <Input type="email" value={editForm.email} onChange={e => setEditForm({ ...editForm, email: e.target.value })} />
          </div>
          <div>
            <Label>Role</Label>
            <Select options={ROLES} value={editForm.role} onChange={e => setEditForm({ ...editForm, role: e.target.value })} />
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={!!confirm}
        onClose={() => setConfirm(null)}
        title={confirm?.title}
        footer={<><Button variant="outline" onClick={() => setConfirm(null)}>Cancel</Button><Button variant={confirm?.variant === 'danger' ? 'danger' : 'primary'} isLoading={saving} onClick={runConfirmed}>{confirm?.confirmText}</Button></>}
      >
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">{confirm?.message}</p>
          {confirm?.body === 'role' && (
            <div>
              <Label>Role</Label>
              <Select options={ROLES} value={roleForm} onChange={e => setRoleForm(e.target.value)} />
            </div>
          )}
          {confirm?.body === 'password' && (
            <div>
              <Label>New Password</Label>
              <Input type="password" value={passwordForm} onChange={e => setPasswordForm(e.target.value)} placeholder="Minimum 8 characters" />
            </div>
          )}
          {selectedUsers.length > 0 && !confirm?.body && (
            <p className="text-xs font-semibold text-muted-foreground">
              Selected users: {selectedUsers.map(item => item.name).join(', ')}
            </p>
          )}
          {currentUser && confirm?.variant === 'danger' && (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800">
              The API blocks deactivating your own admin account and protects the last active ADMIN.
            </p>
          )}
        </div>
      </Modal>
    </div>
  );
};

export default UserManagement;
