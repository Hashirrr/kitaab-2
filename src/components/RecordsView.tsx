import { useState, useEffect, useMemo } from 'react';
import { FaChevronRight } from 'react-icons/fa6';
import styles from './users.module.css';
import Pagination from './Pagination';
import DatePicker from './DatePicker';
import RecordDetails from './RecordDetails';
import { fetchRecordsTable } from '../api/records';
import type { RecordRow } from '../api/records';
import { dayParams, idParam, useDebounced } from '../utils/serverFilters';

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
  const [records, setRecords] = useState<RecordRow[]>([]);
  const [recordsTotal, setRecordsTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [fetching, setFetching] = useState(false);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [selected, setSelected] = useState<RecordRow | null>(null);
  const limit = 10;

  const hasActiveFilters = Object.values(filters).some((v) => v !== '');

  // Filters are applied by the server, across all pages
  const debouncedFilters = useDebounced(filters);
  const serverFilters = useMemo(
    () => ({
      record_id: idParam(debouncedFilters.id),
      scale_item_id: idParam(debouncedFilters.scale),
      deed_item_id: idParam(debouncedFilters.deed),
      ...dayParams(debouncedFilters.created_at),
    }),
    [debouncedFilters]
  );

  useEffect(() => {
    let isCancelled = false;
    setFetching(true);
    fetchRecordsTable(page, limit, serverFilters)
      .then((data) => {
        if (!isCancelled) {
          setRecords(data.rows || []);
          setRecordsTotal(data.total || 0);
        }
      })
      .catch((err) => console.error('Failed to load records:', err))
      .finally(() => {
        if (!isCancelled) {
          setLoading(false);
          setFetching(false);
        }
      });
    return () => {
      isCancelled = true;
    };
  }, [page, serverFilters]);

  const handleFilterChange = (field: keyof typeof filters, value: string) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
    setPage(1);
  };

  const filtered = records;

  return (
    <div className={styles.container}>
      <div className={styles.cards__row}>
        <div className={`${styles.stat__card} ${styles.placeholder__card}`} aria-hidden="true" />
        <div className={`${styles.stat__card} ${styles.total__card}`}>
          <div className={styles.card__header}>
            <span className={styles.card__title}>Total records</span>
            <hr className={styles.fading__line} />
          </div>
          <span className={styles.card__value}>{recordsTotal}</span>
        </div>
      </div>

      <div className={styles.table__card}>
        <div className={styles.table__header}>
          <div className={styles.table__header__left}>
            <h3 className={styles.table__title}>Records</h3>
            <span className={styles.tab__count}>{recordsTotal}</span>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              className={styles.clear__filters__btn}
              onClick={() => setFilters(EMPTY_FILTERS)}
            >
              Clear filters
            </button>
          )}
        </div>

        <hr className={styles.fading__line} />

        <div className={styles.table__wrapper}>
          {loading ? (
            <div className={styles.loading__state}>Loading records...</div>
          ) : filtered.length === 0 && !hasActiveFilters ? (
            <div className={styles.empty__state}>Nothing to show yet</div>
          ) : (
            <>
              <table className={styles.table} style={fetching ? { opacity: 0.6 } : undefined}>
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
                      <DatePicker value={filters.created_at} onChange={(v) => handleFilterChange('created_at', v)} />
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
                  {filtered.map((r) => (
                    <tr key={r.record_id}>
                      <td className={styles.mono}>#{r.record_id}</td>
                      <td className={styles.mono}>{r.scale_item_id ? `#${r.scale_item_id}` : '—'}</td>
                      <td className={styles.mono}>#{r.deed_item_id}</td>
                      <td className={styles.date}>{formatDate(r.created_at)}</td>
                      <td className={styles.arrow__cell}>
                        <button
                          type="button"
                          className={styles.details__btn}
                          aria-label={`View details for record ${r.record_id}`}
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
                totalItems={recordsTotal}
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
