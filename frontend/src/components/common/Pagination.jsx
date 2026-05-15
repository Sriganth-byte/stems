const Pagination = ({ page, pages, total, onPageChange }) => {
  if (pages <= 1) return null;

  const getPageNumbers = () => {
    const delta = 2;
    const range = [];
    for (let i = Math.max(2, page - delta); i <= Math.min(pages - 1, page + delta); i++) {
      range.push(i);
    }
    if (page - delta > 2) range.unshift('...');
    if (page + delta < pages - 1) range.push('...');
    range.unshift(1);
    if (pages > 1) range.push(pages);
    return range;
  };

  const btnStyle = (isActive = false) => ({
    minWidth: 36, height: 36, borderRadius: 6,
    border: isActive ? 'none' : '1px solid var(--border-color)',
    backgroundColor: isActive ? 'var(--primary-color)' : 'transparent',
    color: isActive ? '#fff' : 'var(--text-primary)',
    cursor: 'pointer', fontWeight: isActive ? 600 : 400,
    fontSize: 13, display: 'inline-flex', alignItems: 'center',
    justifyContent: 'center',
  });

  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '12px 0', flexWrap: 'wrap', gap: 8,
    }}>
      <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
        Showing page {page} of {pages} ({total} total)
      </span>
      <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
        <button
          style={btnStyle()}
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          ‹
        </button>
        {getPageNumbers().map((p, i) =>
          p === '...' ? (
            <span key={`e${i}`} style={{ padding: '0 4px', color: 'var(--text-secondary)' }}>...</span>
          ) : (
            <button key={p} style={btnStyle(p === page)} onClick={() => onPageChange(p)}>
              {p}
            </button>
          )
        )}
        <button
          style={btnStyle()}
          disabled={page >= pages}
          onClick={() => onPageChange(page + 1)}
        >
          ›
        </button>
      </div>
    </div>
  );
};

export default Pagination;