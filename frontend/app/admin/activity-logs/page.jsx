"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { getAdminAuditLogs } from "@/services/api";
import AdminDataTable from "@/components/admin/AdminDataTable";

export default function ActivityLogsPage() {
  const [data, setData] = useState({ items: [], total: 0, page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const response = await getAdminAuditLogs({ page, limit: 100 });
      if (!response?.success) throw new Error(response?.message || "Could not load audit events");
      setData(response.data || { items: [], total: 0, page: 1, pages: 1 });
    } catch (error) {
      toast.error(error?.response?.data?.message || error.message || "Could not load audit events");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(1); }, [load]);

  const dateValue = (row) => row.createdAt ? new Date(row.createdAt).getTime() : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">Security & governance</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">Activity logs</h1>
          <p className="mt-1 text-sm text-slate-500">A searchable audit trail of administrative write operations.</p>
        </div>
        <button onClick={() => load(data.page || 1)} disabled={loading} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50">
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> Refresh
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Recorded events</p>
          <p className="mt-2 text-3xl font-bold text-slate-950">{data.total || 0}</p>
          <p className="mt-1 text-xs text-slate-400">Events retained by the audit service</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Current page</p>
          <p className="mt-2 text-3xl font-bold text-slate-950">{data.page || 1}<span className="text-base font-medium text-slate-400"> / {Math.max(data.pages || 1, 1)}</span></p>
          <p className="mt-1 text-xs text-slate-400">Latest events are displayed first</p>
        </div>
      </div>

      <AdminDataTable
        data={data.items || []}
        loading={loading}
        rowKey="_id"
        searchPlaceholder="Search actor, action, route or IP..."
        emptyMessage="No write events have been recorded yet."
        columns={[
          { key: "createdAt", label: "Time", value: dateValue, render: (row) => <span className="whitespace-nowrap text-xs text-slate-500">{row.createdAt ? new Date(row.createdAt).toLocaleString("en-IN") : "—"}</span> },
          { key: "actor", label: "Actor", value: (row) => row.actor?.name || row.actor?.email || row.actorRole || "Anonymous", render: (row) => <div><p className="font-semibold text-slate-800">{row.actor?.name || row.actorName || "Unknown user"}</p><p className="mt-1 text-xs text-slate-400">{row.actor?.email || row.actorEmail || row.actorRole || "Unknown role"}</p></div> },
          { key: "method", label: "Action", render: (row) => <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-bold text-slate-700">{row.method || "—"}</span> },
          { key: "path", label: "Route", render: (row) => <span className="block max-w-[300px] truncate font-mono text-xs text-slate-600" title={row.path}>{row.path || "—"}</span> },
          { key: "statusCode", label: "Result", value: (row) => row.statusCode, render: (row) => <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${row.statusCode < 400 ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>{row.statusCode || "—"}</span> },
          { key: "ip", label: "IP address", render: (row) => <span className="font-mono text-xs text-slate-500">{row.ip || "—"}</span> },
        ]}
      />

      <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3">
        <span className="text-xs text-slate-500">Server page {data.page || 1} of {Math.max(data.pages || 1, 1)}</span>
        <div className="flex gap-2">
          <button disabled={(data.page || 1) <= 1 || loading} onClick={() => load(data.page - 1)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 disabled:opacity-40">Previous</button>
          <button disabled={(data.page || 1) >= (data.pages || 1) || loading} onClick={() => load(data.page + 1)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 disabled:opacity-40">Next</button>
        </div>
      </div>
    </div>
  );
}
