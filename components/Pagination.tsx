'use client';

export function Pagination({
  page,
  totalPages,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}) {
  if (totalPages <= 1) return null;

  const pages: (number | '…')[] = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pages.push(i);
  } else {
    pages.push(1);
    if (page > 4) pages.push('…');
    const start = Math.max(2, page - 1);
    const end = Math.min(totalPages - 1, page + 1);
    for (let i = start; i <= end; i++) pages.push(i);
    if (page < totalPages - 3) pages.push('…');
    pages.push(totalPages);
  }

  const go = (p: number) => {
    onPageChange(p);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
      <button
        type="button"
        onClick={() => go(Math.max(1, page - 1))}
        disabled={page === 1}
        className="inline-flex items-center justify-center rounded-[10px] border border-[#E3E0D7] bg-white px-3.5 py-2 text-sm font-semibold text-[#303A34] transition-colors hover:bg-[#EAECE5] disabled:cursor-not-allowed disabled:opacity-40"
      >
        Previous
      </button>

      {pages.map((p, idx) =>
        p === '…' ? (
          <span key={`gap-${idx}`} className="px-2 text-sm text-[#707970]">
            …
          </span>
        ) : (
          <button
            key={p}
            type="button"
            onClick={() => go(p)}
            aria-current={p === page ? 'page' : undefined}
            className={`inline-flex h-9 min-w-9 items-center justify-center rounded-[10px] border px-3 text-sm font-semibold transition-colors ${
              p === page
                ? 'border-[#B96852] bg-[#B96852] text-white'
                : 'border-[#E3E0D7] bg-white text-[#303A34] hover:bg-[#EAECE5]'
            }`}
          >
            {p}
          </button>
        ),
      )}

      <button
        type="button"
        onClick={() => go(Math.min(totalPages, page + 1))}
        disabled={page === totalPages}
        className="inline-flex items-center justify-center rounded-[10px] border border-[#E3E0D7] bg-white px-3.5 py-2 text-sm font-semibold text-[#303A34] transition-colors hover:bg-[#EAECE5] disabled:cursor-not-allowed disabled:opacity-40"
      >
        Next
      </button>
    </div>
  );
}