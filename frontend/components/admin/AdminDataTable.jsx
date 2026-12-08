"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Columns3, Search, SlidersHorizontal } from "lucide-react";

/**
 * Shared admin data table.
 * columns: [{ key, label, render?, sortable?, defaultVisible? }]
 */
export default function AdminDataTable({
  columns = [],
  data = [],
  loading = false,
  searchable = true,
  searchPlaceholder = "Search records...",
  pageSize = 10,
  emptyMessage = "No records found.",
  rowKey = "_id",
  toolbar,
  filters = [],
}) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState({ key: "", direction: "asc" });
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(pageSize);
  const [columnMenu, setColumnMenu] = useState(false);
  const [filterValues, setFilterValues] = useState(() =>
    Object.fromEntries(filters.map((filter) => [filter.key, filter.defaultValue ?? "All"]))
  );
  const [visible, setVisible] = useState(() =>
    Object.fromEntries(columns.map((column) => [column.key, column.defaultVisible !== false]))
  );

  const visibleColumns = columns.filter((column) => visible[column.key] !== false);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    let result = [...data];

    if (needle) {
      result = result.filter((row) =>
        columns.some((column) => {
          if (column.searchable === false) return false;
          const value = column.value ? column.value(row) : row[column.key];
          return String(value ?? "").toLowerCase().includes(needle);
        })
      );
    }

    filters.forEach((filter) => {
      const selected = filterValues[filter.key];
      if (selected && selected !== "All") {
        result = result.filter((row) => {
          const value = filter.value ? filter.value(row) : row[filter.key];
          return String(value ?? "") === String(selected);
        });
      }
    });

    if (sort.key) {
      const column = columns.find((item) => item.key === sort.key);
      result.sort((a, b) => {
        const av = column?.value ? column.value(a) : a[sort.key];
        const bv = column?.value ? column.value(b) : b[sort.key];
        const an = Number(av);
        const bn = Number(bv);
        const comparison =
          av == null ? -1 : bv == null ? 1 :
          Number.isFinite(an) && Number.isFinite(bn) && String(av).trim() !== "" && String(bv).trim() !== ""
            ? an - bn
            : String(av).localeCompare(String(bv), undefined, { numeric: true, sensitivity: "base" });
        return sort.direction === "asc" ? comparison : -comparison;
      });
    }

    return result;
  }, [data, query, sort, columns, filters, filterValues]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / limit));
  const safePage = Math.min(page, totalPages);
  const start = filtered.length ? (safePage - 1) * limit : 0;
  const rows = filtered.slice(start, start + limit);

  const toggleSort = (column) => {
    if (column.sortable === false) return;
    setPage(1);
    setSort((current) => ({
      key: column.key,
      direction: current.key === column.key && current.direction === "asc" ? "desc" : "asc",
    }));
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_8px_30px_rgba(15,23,42,0.04)]">
      <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          {searchable && (
            <label className="flex min-w-[220px] flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 focus-within:border-emerald-500 focus-within:bg-white sm:max-w-sm">
              <Search size={16} className="shrink-0 text-slate-400" />
              <input
                value={query}
                onChange={(event) => { setQuery(event.target.value); setPage(1); }}
                placeholder={searchPlaceholder}
                className="w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
              />
            </label>
          )}
          {filters.map((filter) => (
            <select
              key={filter.key}
              aria-label={filter.label}
              value={filterValues[filter.key] ?? "All"}
              onChange={(event) => { setFilterValues((current) => ({ ...current, [filter.key]: event.target.value })); setPage(1); }}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-600 outline-none focus:border-emerald-500"
            >
              <option value="All">{filter.label}: All</option>
              {filter.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          ))}
          {toolbar}
        </div>
        <div className="relative flex items-center gap-2">
          <span className="hidden text-xs text-slate-400 sm:inline">{filtered.length} records</span>
          <button
            type="button"
            onClick={() => setColumnMenu((open) => !open)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:border-slate-300 hover:bg-slate-50"
          >
            <Columns3 size={16} /> Columns
          </button>
          {columnMenu && (
            <div className="absolute right-0 top-12 z-20 w-56 rounded-xl border border-slate-200 bg-white p-3 shadow-xl">
              <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500">
                <SlidersHorizontal size={14} /> Visible columns
              </div>
              {columns.map((column) => (
                <label key={column.key} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 text-sm text-slate-700 hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={visible[column.key] !== false}
                    onChange={(event) => setVisible((current) => ({ ...current, [column.key]: event.target.checked }))}
                    className="accent-emerald-700"
                  />
                  {column.label}
                </label>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse text-left">
          <thead className="bg-slate-50/90">
            <tr>
              {visibleColumns.map((column) => (
                <th key={column.key} className="whitespace-nowrap px-5 py-3.5 text-[11px] font-bold uppercase tracking-[0.09em] text-slate-500">
                  <button type="button" onClick={() => toggleSort(column)} className={`inline-flex items-center gap-1.5 ${column.sortable === false ? "cursor-default" : "hover:text-slate-900"}`}>
                    {column.label}
                    {column.sortable === false ? null : sort.key === column.key
                      ? sort.direction === "asc" ? <ArrowUp size={13} /> : <ArrowDown size={13} />
                      : <ArrowUpDown size={13} className="opacity-40" />}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={Math.max(visibleColumns.length, 1)} className="px-5 py-14 text-center text-sm text-slate-500">Loading records...</td></tr>
            ) : rows.length ? rows.map((row, index) => (
              <tr key={row[rowKey] || row.id || index} className="transition-colors hover:bg-slate-50/80">
                {visibleColumns.map((column) => (
                  <td key={column.key} className="px-5 py-4 align-middle text-sm text-slate-700">
                    {column.render ? column.render(row) : (column.value ? column.value(row) : row[column.key]) ?? "—"}
                  </td>
                ))}
              </tr>
            )) : (
              <tr><td colSpan={Math.max(visibleColumns.length, 1)} className="px-5 py-14 text-center text-sm text-slate-500">{emptyMessage}</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3 text-xs text-slate-500">
          <span>Showing <strong className="text-slate-800">{filtered.length ? start + 1 : 0}–{Math.min(start + limit, filtered.length)}</strong> of <strong className="text-slate-800">{filtered.length}</strong></span>
          <select value={limit} onChange={(event) => { setLimit(Number(event.target.value)); setPage(1); }} className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs outline-none">
            {[5, 10, 20, 50].map((size) => <option key={size} value={size}>{size} / page</option>)}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" aria-label="Previous page" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={safePage <= 1} className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"><ChevronLeft size={16} /></button>
          <span className="min-w-[90px] text-center text-xs font-medium text-slate-600">Page {safePage} of {totalPages}</span>
          <button type="button" aria-label="Next page" onClick={() => setPage((current) => Math.min(totalPages, current + 1))} disabled={safePage >= totalPages} className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"><ChevronRight size={16} /></button>
        </div>
      </div>
    </section>
  );
}
