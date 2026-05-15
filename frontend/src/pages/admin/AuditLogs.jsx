import React, { useState, useEffect } from 'react';
import adminApi from '../../api/adminApi';
import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import { Activity, Clock, User, Box, Search, Calendar, Filter } from 'lucide-react';
import { twMerge } from 'tailwind-merge';

const AuditLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0 });
  const [filters, setFilters] = useState({ search: '', actor_id: '', action: '', entity_type: '' });

  useEffect(() => {
    fetchLogs();
  }, [pagination.page, filters]);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getAuditLogs({
        page: pagination.page,
        limit: pagination.limit,
        ...filters
      });
      setLogs(res.data);
      setPagination(prev => ({ ...prev, total: res.pagination.total, pages: res.pagination.pages }));
    } catch (error) {
      console.error("Error fetching audit logs:", error);
    } finally {
      setLoading(false);
    }
  };

  const getActionColor = (action) => {
    if (action.includes('CREATE')) return 'text-green-600 bg-green-50 border-green-100';
    if (action.includes('UPDATE') || action.includes('EDIT')) return 'text-blue-600 bg-blue-50 border-blue-100';
    if (action.includes('DELETE') || action.includes('DEACTIVATE')) return 'text-danger bg-red-50 border-red-100';
    if (action.includes('OVERRIDE')) return 'text-amber-600 bg-amber-50 border-amber-100';
    return 'text-slate-600 bg-slate-50 border-slate-100';
  };

  const columns = [
    { 
      title: 'Action', 
      key: 'action',
      render: (val) => (
        <span className={twMerge("px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider border", getActionColor(val))}>
          {val.replace(/_/g, ' ')}
        </span>
      )
    },
    { 
      title: 'Actor', 
      key: 'actor_name',
      render: (val, row) => (
        <div className="flex items-center gap-2">
           <div className="w-6 h-6 rounded-full bg-muted flex items-center justify-center text-[10px] font-bold text-muted-foreground">
              {val?.charAt(0) || 'A'}
           </div>
           <span className="font-semibold text-foreground">{val}</span>
           <span className="text-[10px] text-muted-foreground font-bold">ID: {row.actor_id}</span>
        </div>
      )
    },
    { 
      title: 'Entity', 
      key: 'entity_type',
      render: (val, row) => (
        <div className="flex items-center gap-2">
           <span className="font-bold text-foreground">{val}</span>
           <span className="px-1.5 py-0.5 rounded bg-muted text-[10px] font-bold text-muted-foreground">#{row.entity_id}</span>
        </div>
      )
    },
    { 
      title: 'Details', 
      key: 'details',
      render: (val) => (
        <div className="max-w-xs truncate text-xs text-muted-foreground font-medium" title={JSON.stringify(val)}>
          {val ? (typeof val === 'string' ? val : JSON.stringify(val)) : '-'}
        </div>
      )
    },
    { 
      title: 'Timestamp', 
      key: 'created_at',
      render: (val) => (
        <div className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
           <Clock size={12} />
           {new Date(val).toLocaleString()}
        </div>
      )
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader 
        title="Audit Logs" 
        subtitle="Track all system changes, administrative actions, and security events"
      />

      <DataTable
        columns={columns}
        data={logs}
        loading={loading}
        pagination={pagination}
        onPageChange={(page) => setPagination(prev => ({ ...prev, page }))}
        onSearch={(val) => setFilters(prev => ({ ...prev, search: val }))}
      />
    </div>
  );
};

export default AuditLogs;
