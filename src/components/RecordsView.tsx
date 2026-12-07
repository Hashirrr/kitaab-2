import { useState, useEffect, useMemo } from 'react';
import { FaChevronRight } from 'react-icons/fa6';
import styles from './users.module.css';
import Pagination from './Pagination';
import RecordDetails from './RecordDetails';
import { fetchRecords } from '../api/records';
import type { RecordItem } from '../api/records';

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr || '—';
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const EMPTY_FILTERS = { id: '', scale: '', deed: '', created_at: '' };

export default function RecordsView() {
  const [records, setRecords] = useState<RecordItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [selected, setSelected] = useState<RecordItem | null>(null);
  const limit = 10;

  const hasActiveFilters = Object.values(filters).some((v) => v !== '');

  useEffect(() => {
    let isCancelled = false;
    fetchRecords()
      .then((data) => {
        if (!isCancelled) setRecords(data);
      })
      .catch((err) => console.error('Failed to load records:', err))
      .finally(() => {
        if (!isCancelled) setLoading(false);
      });
    return () => {
      isCancelled = true;
    };
  }, []);

  const handleFilterChange = (field: keyof typeof filters, value: string) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
    setPage(1);
  };

  const filtered = useMemo(() => {
    const includes = (value: string, filter: string) =>
      value.toLowerCase().includes(filter.trim().toLowerCase());
    return records.filter((r) => {
      if (filters.id.trim() && !includes(`#${r.id}`, filters.id)) return false;
      if (filters.scale.trim() && !includes(`#${r.scale.scale_item_id}`, filters.scale)) return false;
      if (filters.deed.trim() && !includes(`#${r.deed.deed_item_id}`, filters.deed)) return false;
      if (filters.created_at.trim() && !includes(formatDate(r.created_at), filters.created_at)) {
        return false;
      }
      return true;
    });
  }, [records, filters]);

  const pageRows = filtered.slice((page - 1) * limit, page * limit);

  return (
    <div className={styles.container}>
      <div className={styles.cards__row}>
        <div className={`${styles.stat__card} ${styles.placeholder__card}`} aria-hidden="true" />
        <div className={`${styles.stat__card} ${styles.total__card}`}>
          <div className={styles.card__header}>
            <span className={styles.card__title}>Total records</span>
            <hr className={styles.fading__line} />
          </div>
          <span className={styles.card__value}>{records.length}</span>
        </div>
      </div>

      <div className={styles.table__card}>
        <div className={styles.table__header}>
          <div className={styles.table__header__left}>
            <h3 className={styles.table__title}>Records</h3>
            <span className={styles.tab__count}>{filtered.length}</span>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              className={styles.clear__filters__btn}
              onClick={() => {
                setFilters(EMPTY_FILTERS);
                setPage(1);
              }}
            >
              Clear filters
            </button>
          )}
        </div>

        <hr className={styles.fading__line} />

        <div className={styles.table__wrapper}>
          {loading ? (
            <div className={styles.loading__state}>Loading records...</div>
          ) : records.length === 0 ? (
            <div className={styles.empty__state}>Nothing to show yet</div>
          ) : (
            <>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Record ID</th>
                    <th>Scale ID</th>
                    <th>Deed ID</th>
                    <th>Created at</th>
                    <th className={styles.action__col}></th>
                  </tr>
                  <tr className={styles.filter__row}>
                    <th>
                      <input
                        type="text"
                        className={styles.column__filter__input}
                        placeholder="Filter record ID..."
                        value={filters.id}
                        onChange={(e) => handleFilterChange('id', e.target.value)}
                      />
                    </th>
                    <th>
                      <input
                        type="text"
                        className={styles.column__filter__input}
                        placeholder="Filter scale ID..."
                        value={filters.scale}
                        onChange={(e) => handleFilterChange('scale', e.target.value)}
                      />
                    </th>
                    <th>
                      <input
                        type="text"
                        className={styles.column__filter__input}
                        placeholder="Filter deed ID..."
                        value={filters.deed}
                        onChange={(e) => handleFilterChange('deed', e.target.value)}
                      />
                    </th>
                    <th>
                      <input
                        type="text"
                        className={styles.column__filter__input}
                        placeholder="Filter date..."
                        value={filters.created_at}
                        onChange={(e) => handleFilterChange('created_at', e.target.value)}
                      />
                    </th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={5} className={styles.empty__state}>No matching records</td>
                    </tr>
                  )}
                  {pageRows.map((r) => (
                    <tr key={r.id}>
                      <td className={styles.mono}>#{r.id}</td>
                      <td className={styles.mono}>#{r.scale.scale_item_id}</td>
                      <td className={styles.mono}>#{r.deed.deed_item_id}</td>
                      <td className={styles.date}>{formatDate(r.created_at)}</td>
                      <td className={styles.arrow__cell}>
                        <button
                          type="button"
                          className={styles.details__btn}
                          aria-label={`View details for record ${r.id}`}
                          title="View details"
                          onClick={() => setSelected(r)}
                        >
                          <FaChevronRight size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <Pagination
                currentPage={page}
                totalItems={filtered.length}
                itemsPerPage={limit}
                onPageChange={setPage}
              />
            </>
          )}
        </div>
      </div>

      {selected && <RecordDetails record={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
