import React from 'react';

/**
 * TableSkeleton
 * Komponen animasi skeleton shimmer untuk tabel data saat mengambil data awal dari API.
 * Mencegah kedipan empty-state palsu di lingkungan production.
 */
export default function TableSkeleton({
  headers = [],
  columns = 7,
  rows = 5,
  label = 'Memuat data tabel...'
}) {
  const colCount = headers.length > 0 ? headers.length : columns;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className="bg-white dark:bg-gray-900 rounded-3xl border border-slate-200/80 dark:border-gray-800 overflow-hidden shadow-xs"
    >
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-gray-800/80 border-b border-slate-200/70 dark:border-gray-700 text-slate-400 dark:text-gray-400 font-extrabold uppercase text-[10px]">
            <tr>
              {Array.from({ length: colCount }).map((_, idx) => (
                <th
                  key={`head-${idx}`}
                  className={`py-3.5 ${idx === 0 ? 'px-6' : idx === colCount - 1 ? 'px-6 text-right' : 'px-4'} whitespace-nowrap`}
                >
                  {headers[idx] || (
                    <span className="inline-block h-2.5 w-20 rounded-full skeleton-shimmer" />
                  )}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 dark:divide-gray-800">
            {Array.from({ length: rows }).map((_, rowIdx) => (
              <tr key={`row-${rowIdx}`}>
                {Array.from({ length: colCount }).map((__, colIdx) => {
                  const isFirst = colIdx === 0;
                  const isLast = colIdx === colCount - 1;
                  const widthClass = isFirst
                    ? 'w-44'
                    : isLast
                      ? 'w-20 ml-auto'
                      : colIdx % 2 === 0
                        ? 'w-28'
                        : 'w-24';

                  return (
                    <td
                      key={`cell-${rowIdx}-${colIdx}`}
                      className={`py-4 ${isFirst ? 'px-6' : isLast ? 'px-6 text-right' : 'px-4'}`}
                    >
                      {isFirst ? (
                        <div className="space-y-2">
                          <div className={`h-3.5 rounded-full skeleton-shimmer ${widthClass}`} />
                          <div className="h-2.5 w-28 rounded-full skeleton-shimmer opacity-70" />
                        </div>
                      ) : isLast ? (
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <span className="w-7 h-7 rounded-lg skeleton-shimmer" />
                          <span className="w-7 h-7 rounded-lg skeleton-shimmer" />
                          <span className="w-7 h-7 rounded-lg skeleton-shimmer" />
                        </div>
                      ) : (
                        <div className={`h-3 rounded-full skeleton-shimmer ${widthClass}`} />
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
