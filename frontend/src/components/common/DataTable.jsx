import React, { useState } from 'react';
import { 
  ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, 
  Search, SlidersHorizontal, ArrowUpDown, MoreHorizontal, Inbox
} from 'lucide-react';
import Button from './Button';
import { twMerge } from 'tailwind-merge';

const DataTable = ({
  columns,
  data,
  loading = false,
  pagination = null,
  onPageChange,
  onSort,
  onSearch,
  searchValue,
  onSearchInputChange,
  searchPlaceholder = "Search records...",
  onFilterClick,
  emptyMessage = "No data found",
  actions = null
}) => {
  const [localSearchValue, setLocalSearchValue] = useState("");
  const currentSearchValue = searchValue ?? localSearchValue;
  const page = pagination?.page || 1;
  const pageSize = pagination?.limit || pagination?.per_page || 10;
  const total = pagination?.total || 0;
  const totalPages = Math.max(1, pagination?.pages || Math.ceil(total / pageSize) || 1);
  const firstEntry = total ? ((page - 1) * pageSize) + 1 : 0;
  const lastEntry = Math.min(page * pageSize, total);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (onSearch) onSearch(currentSearchValue);
  };

  const handleSearchChange = (value) => {
    if (onSearchInputChange) onSearchInputChange(value);
    else setLocalSearchValue(value);
  };

  return (
    <div className="overflow-hidden rounded-lg border border-border/80 bg-card shadow-[0_1px_2px_rgba(15,23,42,0.05),0_18px_45px_rgba(15,23,42,0.04)]">
      <div className="flex flex-col gap-3 border-b border-border/80 bg-card/95 p-4 sm:flex-row sm:items-center sm:justify-between">
        <form onSubmit={handleSearchSubmit} className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={currentSearchValue}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className="h-10 w-full rounded-lg border border-input bg-background pl-10 pr-4 text-sm shadow-[inset_0_1px_2px_rgba(15,23,42,0.04)] transition-all placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10"
          />
        </form>

        <div className="flex w-full items-center justify-end gap-2 sm:w-auto">
          {onFilterClick && (
            <Button variant="outline" size="md" leftIcon={<SlidersHorizontal size={16} />} onClick={onFilterClick}>
              Filters
            </Button>
          )}
          {actions}
        </div>
      </div>

      <div className="relative overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="border-b border-border/80 bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              {columns.map((col) => (
                <th key={col.key} className={twMerge("whitespace-nowrap px-5 py-3.5 font-bold tracking-wide", col.className)}>
                  {col.sortable ? (
                    <button 
                      onClick={() => onSort && onSort(col.key)}
                      className="group inline-flex items-center gap-1.5 rounded-md text-left transition-colors hover:text-foreground"
                    >
                      {col.title}
                      <ArrowUpDown size={14} className="opacity-45 transition-opacity group-hover:opacity-100" />
                    </button>
                  ) : col.title}
                </th>
              ))}
              <th className="whitespace-nowrap px-5 py-3.5 text-right font-bold tracking-wide">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {loading ? (
              [1, 2, 3, 4, 5, 6].map((i) => (
                <tr key={i} className="animate-pulse">
                  {columns.map((_, idx) => (
                    <td key={idx} className="px-5 py-4">
                      <div className={twMerge('h-4 rounded-full bg-muted', idx === 0 ? 'w-4/5' : 'w-2/3')}></div>
                    </td>
                  ))}
                  <td className="px-5 py-4">
                    <div className="ml-auto h-8 w-8 rounded-lg bg-muted"></div>
                  </td>
                </tr>
              ))
            ) : data.length > 0 ? (
              data.map((row, idx) => (
                <tr key={row.id || idx} className="group transition-colors hover:bg-muted/35">
                  {columns.map((col) => (
                    <td key={col.key} className={twMerge("px-5 py-4 font-medium text-foreground align-middle", col.className)}>
                      {col.render ? col.render(row[col.key], row) : row[col.key]}
                    </td>
                  ))}
                  <td className="px-5 py-4 text-right align-middle">
                     {row.actions ? row.actions : (
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground">
                           <MoreHorizontal size={16} />
                        </Button>
                     )}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={columns.length + 1} className="px-5 py-14">
                  <div className="mx-auto flex max-w-sm flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/20 px-6 py-8 text-center">
                    <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-background text-muted-foreground shadow-sm ring-1 ring-border">
                      <Inbox size={20} />
                    </div>
                    <p className="text-sm font-bold text-foreground">{emptyMessage}</p>
                    <p className="mt-1 text-xs text-muted-foreground">Try adjusting search or filters.</p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {pagination && (
        <div className="flex flex-col items-center justify-between gap-4 border-t border-border/80 bg-muted/20 px-4 py-3 sm:flex-row">
          <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
            Showing <span className="text-foreground">{firstEntry}</span> to <span className="text-foreground">{lastEntry}</span> of <span className="text-foreground">{total}</span> entries
          </p>
          <div className="flex items-center gap-1">
            <Button 
              variant="outline" 
              size="icon" 
              className="h-8 w-8" 
              isDisabled={page <= 1}
              onClick={() => onPageChange(1)}
            >
              <ChevronsLeft size={16} />
            </Button>
            <Button 
              variant="outline" 
              size="icon" 
              className="h-8 w-8" 
              isDisabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
            >
              <ChevronLeft size={16} />
            </Button>
            
            <div className="flex items-center gap-1 px-2">
              <span className="rounded-md bg-primary/10 px-2 py-1 text-xs font-bold text-primary">
                {page}
              </span>
              <span className="text-xs text-muted-foreground font-medium">of</span>
              <span className="rounded-md border border-border bg-background px-2 py-1 text-xs font-bold">
                {totalPages}
              </span>
            </div>

            <Button 
              variant="outline" 
              size="icon" 
              className="h-8 w-8" 
              isDisabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
            >
              <ChevronRight size={16} />
            </Button>
            <Button 
              variant="outline" 
              size="icon" 
              className="h-8 w-8" 
              isDisabled={page >= totalPages}
              onClick={() => onPageChange(totalPages)}
            >
              <ChevronsRight size={16} />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default DataTable;
