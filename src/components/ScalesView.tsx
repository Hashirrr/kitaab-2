import { useState, useEffect, useMemo } from 'react';
import { FaChevronRight } from 'react-icons/fa6';
import styles from './users.module.css';
import Pagination from './Pagination';
import ScaleDetails from './ScaleDetails';
import { fetchScalesTable } from '../api/deeds';
import type { ScaleRow } from '../api/deeds';

function formatDate(dateStr: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const EMPTY_FILTERS = {
  deed_item_id: '',
  scale_item_id: '',
  description: '',
  display_order: '',
  created_at: '',
};

export default function ScalesView() {
  const [scales, setScales] = useState<ScaleRow[]>([]);
  const [scalesTotal, setScalesTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [selectedScale, setSelectedScale] = useState<ScaleRow | null>(null);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const limit = 10;

  const hasActiveFilters = Object.values(filters).some((v) => v !== '');

  const handleFilterChange = (field: keyof typeof filters, value: string) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  useEffect(() => {
    let isCancelled = false;
    setLoading(true);
    fetchScalesTable(page, limit)
      .then((data) => {
        if (!isCancelled) {
          setScales(data.rows || []);
          setScalesTotal(data.total || 0);
        }
      })
      .catch((err) => console.error('Failed to load scales table:', err))
      .finally(() => {
        if (!isCancelled) setLoading(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [page]);

  // Filters apply to the rows of the current page only
  const filteredScales = useMemo(() => {
    const includes = (value: string, filter: string) =>
      value.toLowerCase().includes(filter.trim().toLowerCase());

    return scales.filter((row) => {
      if (filters.deed_item_id.trim() && !includes(`#${row.deed_item_id}`, filters.deed_item_id)) {
        return false;
      }
      if (filters.scale_item_id.trim() && !includes(`#${row.scale_item_id}`, filters.scale_item_id)) {
        return false;
      }
      if (filters.description.trim() && !includes(row.description || '', filters.description)) {
        return false;
      }
      if (filters.display_order.trim() && !includes(String(row.display_order), filters.display_order)) {
        return false;
      }
      if (filters.created_at.trim() && !includes(formatDate(row.created_at), filters.created_at)) {
        return false;
      }
      return true;
    });
  }, [scales, filters]);

  return (
    <div className={styles.container}>
      <div className={styles.cards__row}>
        {/* Empty card filling the rest of the first row */}
        <div className={`${styles.stat__card} ${styles.placeholder__card}`} aria-hidden="true" />

        {/* Total scales */}
        <div className={`${styles.stat__card} ${styles.total__card}`}>
          <div className={styles.card__header}>
            <span className={styles.card__title}>Total scales</span>
            <hr className={styles.fading__line} />
          </div>
          <span className={styles.card__value}>{scalesTotal}</span>
        </div>
      </div>

      <div className={styles.table__card}>
        <div className={styles.table__header}>
          <div className={styles.table__header__left}>
            <h3 className={styles.table__title}>Scales</h3>
            <span className={styles.tab__count}>
              {hasActiveFilters ? filteredScales.length : scalesTotal}
            </span>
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
            <div className={styles.loading__state}>Loading scales...</div>
          ) : filteredScales.length === 0 && !hasActiveFilters ? (
            <div className={styles.empty__state}>Nothing to show yet</div>
          ) : (
            <>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Deed item ID</th>
                    <th>Scale item ID</th>
                    <th>Description</th>
                    <th>Order</th>
                    <th>Created</th>
                    <th className={styles.action__col}></th>
                  </tr>
                  <tr className={styles.filter__row}>
                    <th>
                      <input
                        type="text"
                        className={styles.column__filter__input}
                        placeholder="Filter deed item ID..."
                        value={filters.deed_item_id}
                        onChange={(e) => handleFilterChange('deed_item_id', e.target.value)}
                      />
                    </th>
                    <th>
                      <input
                        type="text"
                        className={styles.column__filter__input}
                        placeholder="Filter scale item ID..."
                        value={filters.scale_item_id}
                        onChange={(e) => handleFilterChange('scale_item_id', e.target.value)}
                      />
                    </th>
                    <th>
                      <input
                        type="text"
                        className={styles.column__filter__input}
                        placeholder="Filter description..."
                        value={filters.description}
                        onChange={(e) => handleFilterChange('description', e.target.value)}
                      />
                    </th>
                    <th>
                      <input
                        type="text"
                        className={styles.column__filter__input}
                        placeholder="Order..."
                        value={filters.display_order}
                        onChange={(e) => handleFilterChange('display_order', e.target.value)}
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
                  {filteredScales.length === 0 && (
                    <tr>
                      <td colSpan={6} className={styles.empty__state}>No matching scales</td>
                    </tr>
                  )}
                  {filteredScales.map((row) => (
                    <tr key={row.scale_item_id}>
                      <td className={styles.mono}>#{row.deed_item_id}</td>
                      <td className={styles.mono}>#{row.scale_item_id}</td>
                      <td>{row.description || '—'}</td>
                      <td>{row.display_order}</td>
                      <td className={styles.date}>{formatDate(row.created_at)}</td>
                      <td className={styles.arrow__cell}>
                        <button
                          type="button"
                          className={styles.details__btn}
                          aria-label={`View details for scale item ${row.name}`}
                          title="View details"
                          onClick={() => setSelectedScale(row)}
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
                totalItems={scalesTotal}
                itemsPerPage={limit}
                onPageChange={setPage}
              />
            </>
          )}
        </div>
      </div>

      {selectedScale && (
        <ScaleDetails scale={selectedScale} allScales={scales} onClose={() => setSelectedScale(null)} />
      )}
    </div>
  );
}
