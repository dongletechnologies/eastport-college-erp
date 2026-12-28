import React from "react";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";

export interface PaginationResult<T> {
  pageItems: T[];
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  startIndex: number;
  endIndex: number;
}

/**
 * Pure pagination helper for slicing any filtered array deterministically.
 */
export function paginateItems<T = any>(
  items: readonly T[],
  page: number,
  pageSize = 25
): PaginationResult<T> {
  const safeSize = Math.max(1, Number.isFinite(pageSize) ? Math.floor(pageSize) : 25);
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safeSize));
  const currentPage = Math.min(Math.max(1, Number.isFinite(page) ? Math.floor(page) : 1), totalPages);
  const startIndex = totalItems === 0 ? 0 : (currentPage - 1) * safeSize;
  const endIndex = Math.min(startIndex + safeSize, totalItems);
  return {
    pageItems: items.slice(startIndex, endIndex),
    currentPage,
    totalPages,
    totalItems,
    pageSize: safeSize,
    startIndex: totalItems === 0 ? 0 : startIndex + 1,
    endIndex,
  };
}

/**
 * Stateful pagination hook that clamps page index automatically when items shrink
 * and resets to page 1 when filter dependencies change.
 */
export function usePaginatedList<T = any>(
  items: readonly T[],
  defaultPageSize = 25,
  resetDeps: readonly unknown[] = []
) {
  const [page, setPage] = React.useState<number>(1);
  const [pageSize, setPageSize] = React.useState<number>(defaultPageSize);

  const isFirstRender = React.useRef(true);
  React.useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    setPage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, resetDeps);

  const result = React.useMemo(
    () => paginateItems(items, page, pageSize),
    [items, page, pageSize]
  );

  React.useEffect(() => {
    if (page !== result.currentPage) {
      setPage(result.currentPage);
    }
  }, [page, result.currentPage]);

  const handlePageSizeChange = React.useCallback((nextSize: number) => {
    setPageSize(nextSize);
    setPage(1);
  }, []);

  return {
    ...result,
    setPage,
    setPageSize: handlePageSizeChange,
  };
}

interface PaginationBarProps {
  currentPage: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  pageSizeOptions?: number[];
  itemLabel?: string;
  className?: string;
}

export const PaginationBar: React.FC<PaginationBarProps> = ({
  currentPage,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [15, 25, 50, 100],
  itemLabel = "records",
  className = "",
}) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / Math.max(1, pageSize)));
  const clampedPage = Math.min(Math.max(1, currentPage), totalPages);
  const startItem = totalItems === 0 ? 0 : (clampedPage - 1) * pageSize + 1;
  const endItem = Math.min(clampedPage * pageSize, totalItems);

  if (totalItems === 0) return null;

  const pageNumbers: (number | "ellipsis-left" | "ellipsis-right")[] = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i += 1) pageNumbers.push(i);
  } else {
    pageNumbers.push(1);
    if (clampedPage > 3) pageNumbers.push("ellipsis-left");
    const winStart = Math.max(2, clampedPage - 1);
    const winEnd = Math.min(totalPages - 1, clampedPage + 1);
    for (let i = winStart; i <= winEnd; i += 1) pageNumbers.push(i);
    if (clampedPage < totalPages - 2) pageNumbers.push("ellipsis-right");
    pageNumbers.push(totalPages);
  }

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-slate-50/90 border-t border-slate-200 text-xs text-slate-600 ${className}`}
    >
      <div className="flex flex-wrap items-center gap-3">
        <span>
          Showing <strong className="font-bold text-slate-800">{startItem}</strong> to{" "}
          <strong className="font-bold text-slate-800">{endItem}</strong> of{" "}
          <strong className="font-bold text-slate-800">{totalItems}</strong> {itemLabel}
        </span>
        {onPageSizeChange && (
          <label className="inline-flex items-center gap-1.5 text-slate-500">
            <span>Rows:</span>
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="px-2 py-1 bg-white border border-slate-200 rounded-md text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={clampedPage <= 1}
            onClick={() => onPageChange(1)}
            title="First page"
            className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronsLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={clampedPage <= 1}
            onClick={() => onPageChange(clampedPage - 1)}
            title="Previous page"
            className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>

          {pageNumbers.map((entry, idx) =>
            typeof entry === "number" ? (
              <button
                key={entry}
                type="button"
                onClick={() => onPageChange(entry)}
                className={`min-w-[28px] h-7 px-2 rounded-lg text-xs font-bold transition-colors ${
                  entry === clampedPage
                    ? "bg-emerald-700 text-white shadow-sm"
                    : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
                }`}
              >
                {entry}
              </button>
            ) : (
              <span key={`${entry}-${idx}`} className="px-1.5 text-slate-400 select-none">
                ...
              </span>
            )
          )}

          <button
            type="button"
            disabled={clampedPage >= totalPages}
            onClick={() => onPageChange(clampedPage + 1)}
            title="Next page"
            className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={clampedPage >= totalPages}
            onClick={() => onPageChange(totalPages)}
            title="Last page"
            className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronsRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
