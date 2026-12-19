import React from 'react';
export function Pagination({ total, pages, page, pageSize, onPage, onPageSize }) {
  const from = total ? (page - 1) * pageSize + 1 : 0;
  const to = Math.min(total, page * pageSize);
  const numbers = [];
  for (let current = 1; current <= pages; current++) {
    if (current === 1 || current === pages || Math.abs(current - page) <= 1) numbers.push(current);
    else if (numbers.at(-1) !== '…') numbers.push('…');
  }
  return (
    <nav className="pagination" aria-label="Pages">
      <p id="page-info">{total ? `Showing ${from}–${to} of ${total}` : ''}</p>
      <div className="pages" id="pages">
        {pages > 1 && <>
          <button className="btn btn-ghost btn-small" type="button" disabled={page === 1} aria-label="Previous page" onClick={() => onPage(page - 1)}>‹</button>
          {numbers.map((number, index) => number === '…'
            ? <span className="muted" style={{ padding: '6px 4px' }} key={`gap-${index}`}>…</span>
            : <button className="btn btn-ghost btn-small" type="button" aria-current={number === page ? 'page' : undefined} key={number} onClick={() => onPage(number)}>{number}</button>)}
          <button className="btn btn-ghost btn-small" type="button" disabled={page === pages} aria-label="Next page" onClick={() => onPage(page + 1)}>›</button>
        </>}
      </div>
      <label className="check">Rows
        <select className="select" id="page-size" style={{ width: 'auto', minHeight: 36 }} value={pageSize} onChange={event => onPageSize(Number(event.target.value))}>
          {[10, 15, 25, 50].map(size => <option key={size} value={size}>{size}</option>)}
        </select>
      </label>
    </nav>
  );
}
