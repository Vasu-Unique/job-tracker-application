import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { cn } from '@/utils/cn';

const PAGE_SIZE = 25;

/**
 * columns: [{ key, label, render(row), sortable, className }]
 * Below the `lg` breakpoint each row becomes a card from `renderCard(row)`.
 * The page resets when `resetKey` changes, for example after filtering.
 */
export function DataTable({ caption, columns, rows, renderCard, sort, onSort, resetKey, empty }) {
  const [paging, setPaging] = useState({ page: 0, resetKey });
  if (!rows.length) return <Card>{empty}</Card>;

  const pages = Math.ceil(rows.length / PAGE_SIZE);
  const page = paging.resetKey === resetKey ? Math.min(paging.page, pages - 1) : 0;
  const setPage = (next) => setPaging({ page: next, resetKey });
  const start = page * PAGE_SIZE;
  const visible = rows.slice(start, start + PAGE_SIZE);

  return (
    <>
      <Card className="hidden p-2 lg:block">
        <table className="w-full border-separate border-spacing-0 text-left">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr>
              {columns.map(({ key, label, sortable, className }) => {
                const active = sort?.key === key;
                const Arrow = sort?.direction === 'asc' ? ArrowUp : ArrowDown;
                return (
                  <th
                    key={key}
                    scope="col"
                    aria-sort={active ? (sort.direction === 'asc' ? 'ascending' : 'descending') : undefined}
                    className={cn('h-10 bg-subtle px-3 text-label font-medium whitespace-nowrap text-ink-muted first:rounded-l-control last:rounded-r-control', className)}
                  >
                    {sortable ? (
                      <button type="button" onClick={() => onSort(key)} className={cn('inline-flex h-8 items-center gap-1 hover:text-ink', active && 'text-ink')}>
                        {label}
                        <Arrow aria-hidden className={cn('size-3.5', !active && 'opacity-0')} />
                      </button>
                    ) : label === 'Actions' ? <span className="sr-only">Actions</span> : label}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {visible.map((row) => (
              <tr key={row.id} className="group relative transition-colors hover:bg-subtle">
                {columns.map(({ key, render, className }) => (
                  <td key={key} className={cn('h-15 border-b border-line px-3 py-2 group-last:border-0', className)}>
                    {render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <ul className="space-y-3 lg:hidden">
        {visible.map((row) => <Card as="li" key={row.id} className="relative p-4">{renderCard(row)}</Card>)}
      </ul>

      {pages > 1 && (
        <nav aria-label="Pages" className="mt-4 flex items-center justify-between text-ink-muted">
          <p>{start + 1} to {Math.min(start + PAGE_SIZE, rows.length)} of {rows.length}</p>
          <div className="flex gap-2">
            <Button size="icon" aria-label="Previous page" disabled={page === 0} onClick={() => setPage(page - 1)}><ChevronLeft /></Button>
            <Button size="icon" aria-label="Next page" disabled={page === pages - 1} onClick={() => setPage(page + 1)}><ChevronRight /></Button>
          </div>
        </nav>
      )}
    </>
  );
}

/** Spread on the main link or button of a row to make the whole row clickable. */
export const rowTarget = 'text-left font-semibold text-ink underline-offset-4 hover:underline after:absolute after:inset-0';
/** Spread on other controls in the row so they stay clickable above the row target. */
export const aboveRow = 'relative z-1';
