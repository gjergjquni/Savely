import React from 'react';
import { Icon } from '../../../components/Icon.jsx';

export function Filters({ store, filters, onChange, onClear }) {
  const field = (name, value) => onChange({ ...filters, [name]: value });
  return (
    <section className="panel" aria-label="Filter transactions">
      <form className="toolbar" id="filters" role="search" onSubmit={event => event.preventDefault()} onReset={event => { event.preventDefault(); onClear(); }}>
        <div className="field search">
          <label htmlFor="f-search">Search</label>
          <div className="search-wrap"><Icon name="i-search" /><input className="input" type="search" id="f-search" name="search" placeholder="Description, category or tag" value={filters.search} onChange={event => field('search', event.target.value)} /></div>
        </div>
        <div className="field">
          <label htmlFor="f-type">Type</label>
          <select className="select" id="f-type" name="type" value={filters.type} onChange={event => field('type', event.target.value)}>
            <option value="all">All</option><option value="expense">Expenses</option><option value="income">Income</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="f-category">Category</label>
          <select className="select" id="f-category" name="category" value={filters.category} onChange={event => field('category', event.target.value)}>
            <option value="all">All categories</option>
            <optgroup label="Expenses">{store.categories('expense').map(category => <option key={category.id} value={category.id}>{category.name}</option>)}</optgroup>
            <optgroup label="Income">{store.categories('income').map(category => <option key={category.id} value={category.id}>{category.name}</option>)}</optgroup>
          </select>
        </div>
        <div className="field">
          <label htmlFor="f-method">Paid with</label>
          <select className="select" id="f-method" name="method" value={filters.method} onChange={event => field('method', event.target.value)}>
            <option value="all">Any</option><option value="card">Card</option><option value="cash">Cash</option><option value="bank">Bank transfer</option><option value="other">Other</option>
          </select>
        </div>
        <div className="field"><label htmlFor="f-from">From</label><input className="input" type="date" id="f-from" name="from" value={filters.from} onChange={event => field('from', event.target.value)} /></div>
        <div className="field"><label htmlFor="f-to">To</label><input className="input" type="date" id="f-to" name="to" value={filters.to} onChange={event => field('to', event.target.value)} /></div>
        <button className="btn btn-ghost" type="reset">Clear</button>
      </form>
    </section>
  );
}
