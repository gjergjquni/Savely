import React from 'react';
import { AppShell } from '../../components/AppShell.jsx';
import { Icon } from '../../components/Icon.jsx';
import { Filters } from './components/Filters.jsx';
import { SummaryStrip } from './components/SummaryStrip.jsx';
import { TransactionTable } from './components/TransactionTable.jsx';
import { Pagination } from './components/Pagination.jsx';
import { formatTransactionsCSV, parseTransactionsCSV } from '../../lib/transactionsCsv.js';
import { useStoreRevision } from '../../hooks/useStoreRevision.js';
import { downloadFile, readFile, todayISO } from '../../../js/utils.js';

const { useEffect, useMemo, useState } = React;
const defaults = { search: '', type: 'all', category: 'all', method: 'all', from: '', to: '' };

function initialFilters() {
  const params = new URLSearchParams(location.search);
  return Object.fromEntries(Object.entries(defaults).map(([key, fallback]) => [key, params.get(key) || fallback]));
}

export function TransactionsPage({ user, store, money }) {
  const [filters, setFilters] = useState(initialFilters);
  const [appliedFilters, setAppliedFilters] = useState(filters);
  const [sort, setSort] = useState('date');
  const [dir, setDir] = useState('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [selected, setSelected] = useState(() => new Set());
  const revision = useStoreRevision(store);

  useEffect(() => {
    const timer = setTimeout(() => setAppliedFilters(filters), 200);
    return () => clearTimeout(timer);
  }, [filters]);

  useEffect(() => {
    const params = new URLSearchParams();
    Object.entries(appliedFilters).forEach(([key, value]) => { if (value && value !== 'all') params.set(key, value); });
    const query = params.toString();
    history.replaceState(null, '', query ? `?${query}` : location.pathname);
  }, [appliedFilters]);

  const rows = useMemo(() => store.query({ ...appliedFilters, sort, dir }), [store, appliedFilters, sort, dir, revision]);
  const totals = useMemo(() => store.totalsOf(rows), [store, rows]);
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(page, pages);
  const pageRows = rows.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  useEffect(() => {
    const visible = new Set(rows.map(row => row.id));
    setSelected(current => {
      const next = new Set([...current].filter(id => visible.has(id)));
      return next.size === current.size ? current : next;
    });
  }, [rows]);

  const changeFilters = next => { setFilters(next); setPage(1); };
  const clearFilters = () => changeFilters({ ...defaults });
  const changeSort = key => {
    setDir(current => sort === key && current === 'desc' ? 'asc' : 'desc');
    setSort(key);
  };
  const selectOne = (id, checked) => setSelected(current => {
    const next = new Set(current);
    checked ? next.add(id) : next.delete(id);
    return next;
  });
  const selectAll = (checked, visibleRows) => setSelected(current => {
    const next = new Set(current);
    visibleRows.forEach(row => checked ? next.add(row.id) : next.delete(row.id));
    return next;
  });
  const changePage = number => {
    setPage(number);
    document.querySelector('.table-wrap')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <AppShell user={user} store={store} money={money} activePage="transactions.html" title="Transactions"
      subtitle={<span id="tx-count">{store.transactions.length} transactions recorded.</span>}
      renderActions={({ openTransaction, showToast, themeLabel, toggleTheme }) => {
        const exportCSV = () => {
          downloadFile(`savely-transactions-${todayISO()}.csv`, formatTransactionsCSV(rows, store), 'text/csv');
          showToast(`Exported ${rows.length} transactions`, { type: 'success' });
        };
        const importCSV = async event => {
          const file = event.target.files[0];
          if (!file) return;
          try {
            const { items, skipped } = parseTransactionsCSV(await readFile(file), store);
            store.addMany(items);
            showToast(`Imported ${items.length} transactions${skipped ? `, skipped ${skipped} invalid rows` : ''}`, { type: 'success' });
          } catch (error) {
            showToast(error.message, { type: 'error', timeout: 6000 });
          } finally {
            event.target.value = '';
          }
        };
        return <>
          <label className="btn btn-ghost" htmlFor="csv-input" title="Import a CSV file"><Icon name="i-upload" /><span className="btn-label">Import</span></label>
          <input className="visually-hidden" type="file" id="csv-input" accept=".csv,text/csv" onChange={importCSV} />
          <button className="btn btn-ghost" type="button" id="csv-export" onClick={exportCSV}><Icon name="i-download" /><span className="btn-label">Export CSV</span></button>
          <button className="btn btn-primary" type="button" onClick={() => openTransaction()}><Icon name="i-plus" /><span className="btn-label">New transaction</span></button>
          <button className="icon-btn" id="theme-toggle" type="button" aria-label={themeLabel} onClick={toggleTheme}><Icon name="i-moon" /></button>
        </>;
      }}
    >
      {({ openTransaction, showToast, confirm }) => {
        const deleteOne = transaction => {
          const backup = { ...transaction };
          store.removeTransactions(transaction.id);
          showToast('Transaction deleted', { action: 'Undo', onAction: () => store.addMany([backup]) });
        };
        const deleteSelected = async () => {
          const count = selected.size;
          const ok = await confirm({
            title: `Delete ${count} transaction${count > 1 ? 's' : ''}?`,
            message: 'They will be removed from your history and from every report.',
          });
          if (!ok) return;
          store.removeTransactions([...selected]);
          setSelected(new Set());
          showToast(`${count} transaction${count > 1 ? 's' : ''} deleted`, { type: 'success' });
        };
        return <>
          <Filters store={store} filters={filters} onChange={changeFilters} onClear={clearFilters} />
          <SummaryStrip count={rows.length} totals={totals} money={money} />
          <div className="bulk-bar" id="bulk" hidden={selected.size === 0}>
            <span id="bulk-count">{selected.size} selected</span>
            <button className="btn btn-danger btn-small" type="button" id="bulk-delete" onClick={deleteSelected}><Icon name="i-trash" />Delete selected</button>
          </div>
          <TransactionTable store={store} money={money} rows={rows} pageRows={pageRows} totals={totals} filters={appliedFilters}
            sort={sort} dir={dir} selected={selected} onSelect={selectOne} onSelectAll={selectAll} onSort={changeSort}
            onEdit={openTransaction} onDelete={deleteOne} onClear={clearFilters} onNew={openTransaction} />
          <Pagination total={rows.length} pages={pages} page={currentPage} pageSize={pageSize} onPage={changePage}
            onPageSize={size => { setPageSize(size); setPage(1); }} />
        </>;
      }}
    </AppShell>
  );
}
