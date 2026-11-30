export default function Pagination({
  page,
  totalCount,
  limit = 10,
  onPageChange,
}) {
  const totalPages = Math.max(1, Math.ceil(totalCount / limit));

  return (
    <nav className="pagination-controls" aria-label="Book pagination">
      <button
        type="button"
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
      >
        &larr; Previous
      </button>

      <span className="pagination-info">
        Page <strong>{page}</strong> of <strong>{totalPages}</strong> ({totalCount}{" "}
        total {totalCount === 1 ? "book" : "books"})
      </span>

      <button
        type="button"
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages}
      >
        Next &rarr;
      </button>
    </nav>
  );
}
