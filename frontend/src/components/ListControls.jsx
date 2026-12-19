export default function ListControls({ data, filters, change, label, hint, children }) {
  return (
    <div className="panel">
      <form
        className="row items-end"
        onSubmit={(event) => {
          event.preventDefault()
          const values = Object.fromEntries(new FormData(event.currentTarget))
          change({ ...values, q: values.q.trim(), page: 1 })
        }}
      >
        <label>
          {label}
          <input type="search" name="q" maxLength={80} defaultValue={filters.q} placeholder={hint} />
        </label>
        <button>Search</button>
        {children}
      </form>
      <nav className="row mt-3" aria-label={label + " pages"}>
        <button
          disabled={filters.page === 1}
          onClick={() => change({ ...filters, page: filters.page - 1 })}
        >
          Previous
        </button>
        <span role="status">
          {data.total
            ? data.total + " results · page " + filters.page + " of " + Math.ceil(data.total / 25)
            : "No matching records"}
        </span>
        <button
          disabled={filters.page * 25 >= data.total}
          onClick={() => change({ ...filters, page: filters.page + 1 })}
        >
          Next
        </button>
      </nav>
    </div>
  )
}
