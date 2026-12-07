import { useState, useEffect, useMemo } from 'react';
import styles from './users.module.css';
import Pagination from './Pagination';
import { FaChevronRight } from 'react-icons/fa6';
import Dropdown from './Dropdown';
import DeedDetails from './DeedDetails';
import { fetchDeedsTable, deedCategory, DEED_CATEGORY_LABELS } from '../api/deeds';
import type { DeedCategoryResponse, DeedRow } from '../api/deeds';

const CATEGORY_COLORS: Record<string, string> = {
  hasanaat: '#505050',
  saiyyiaat: '#b5b5b5',
};

function categoryColor(category: string): string {
  return CATEGORY_COLORS[category.toLowerCase()] || '#888888';
}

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
  deed_id: '',
  parent: '',
  category: 'all',
  display_order: '',
  created_at: '',
};

export default function DeedsView() {
  const [deeds, setDeeds] = useState<DeedRow[]>([]);
  const [deedsTotal, setDeedsTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [selectedDeed, setSelectedDeed] = useState<DeedRow | null>(null);
  const limit = 10;

  const hasActiveFilters = Object.values(filters).some((v) => v !== '' && v !== 'all');

  const handleFilterChange = (field: keyof typeof filters, value: string) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  useEffect(() => {
    let isCancelled = false;
    setLoading(true);
    fetchDeedsTable(page, limit)
      .then((data) => {
        if (!isCancelled) {
          setDeeds(data.rows || []);
          setDeedsTotal(data.total || 0);
        }
      })
      .catch((err) => console.error('Failed to load deeds table:', err))
      .finally(() => {
        if (!isCancelled) setLoading(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [page]);

  // Filters apply to the rows of the current page only
  const filteredDeeds = useMemo(() => {
    const includes = (value: string, filter: string) =>
      value.toLowerCase().includes(filter.trim().toLowerCase());

    return deeds.filter((row) => {
      if (filters.deed_item_id.trim() && !includes(`#${row.deed_item_id}`, filters.deed_item_id)) {
        return false;
      }
      if (filters.deed_id.trim() && !includes(`#${row.deed_id}`, filters.deed_id)) return false;
      if (
        filters.parent.trim() &&
        !includes(row.parent_deed_item_id ? `#${row.parent_deed_item_id}` : '—', filters.parent)
      ) {
        return false;
      }
      if (filters.category !== 'all' && deedCategory(row) !== filters.category) return false;
      if (filters.display_order.trim() && !includes(String(row.display_order), filters.display_order)) {
        return false;
      }
      if (filters.created_at.trim() && !includes(formatDate(row.created_at), filters.created_at)) {
        return false;
      }
      return true;
    });
  }, [deeds, filters]);

  // MOCK: the category API counts differently from the deeds table, so the chart is built
  // from the table rows (same placeholder categories as the Category column).
  const category: DeedCategoryResponse = useMemo(() => {
    const counts: Record<string, number> = {};
    deeds.forEach((row) => {
      const key = deedCategory(row);
      counts[key] = (counts[key] || 0) + 1;
    });
    const total = deeds.length;
    return {
      total: deedsTotal || total,
      distribution: Object.entries(counts).map(([category_type, count]) => ({
        category_type,
        count,
        percentage: total ? Math.round((count / total) * 100) : 0,
      })),
    };
  }, [deeds, deedsTotal]);

  const circumference = 2 * Math.PI * 42;

  return (
    <div className={styles.container}>
      <div className={styles.cards__row}>
        {/* Empty card filling the rest of the first row */}
        <div className={`${styles.stat__card} ${styles.placeholder__card}`} aria-hidden="true" />

        {/* Total deeds */}
        <div className={`${styles.stat__card} ${styles.total__card}`}>
          <div className={styles.card__header}>
            <span className={styles.card__title}>Total deeds</span>
            <hr className={styles.fading__line} />
          </div>
          <span className={styles.card__value}>{category.total}</span>
        </div>

        {/* Category distribution */}
        <div className={`${styles.stat__card} ${styles.wide__card}`}>
          <div className={styles.card__header}>
            <span className={styles.card__title}>Category distribution</span>
            <hr className={styles.fading__line} />
          </div>
          {category.distribution.length === 0 ? (
            <div className={styles.empty__state}>Nothing to show yet</div>
          ) : (
            <div className={styles.gender__wrapper}>
              <div className={styles.donut__svg__wrapper}>
                <svg viewBox="0 0 120 120" className={styles.donut__svg}>
                  {category.distribution.map((c, i) => {
                    const length = (c.percentage / 100) * circumference;
                    const offset = category.distribution
                      .slice(0, i)
                      .reduce((sum, prev) => sum + (prev.percentage / 100) * circumference, 0);
                    return (
                      <circle
                        key={c.category_type}
                        cx="60"
                        cy="60"
                        r="42"
                        fill="transparent"
                        stroke={categoryColor(c.category_type)}
                        strokeWidth="16"
                        strokeDasharray={`${length} ${circumference}`}
                        strokeDashoffset={-offset}
                      />
                    );
                  })}
                </svg>
                <div className={styles.donut__center}>
                  <span className={styles.donut__center__num}>{category.total}</span>
                  <span className={styles.donut__center__label}>Total</span>
                </div>
              </div>
              <div className={styles.gender__legend}>
                {category.distribution.map((c) => (
                  <div key={c.category_type} className={styles.legend__item}>
                    <div className={styles.legend__left}>
                      <span
                        className={styles.color__dot}
                        style={{ backgroundColor: categoryColor(c.category_type) }}
                      />
                      <span>{c.category_type}</span>
                    </div>
                    <span className={styles.legend__val}>
                      {c.count} · {c.percentage}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* All Deeds Table Card */}
      <div className={styles.table__card}>
        <div className={styles.table__header}>
          <div className={styles.table__header__left}>
            <h3 className={styles.table__title}>All deeds</h3>
            <span className={styles.tab__count}>
              {hasActiveFilters ? filteredDeeds.length : deedsTotal}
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
            <div className={styles.loading__state}>Loading deeds...</div>
          ) : filteredDeeds.length === 0 && !hasActiveFilters ? (
            <div className={styles.empty__state}>Nothing to show yet</div>
          ) : (
            <>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Deed item ID</th>
                    <th>Deed ID</th>
                    <th>Parent deed ID</th>
                    <th>Category</th>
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
                        placeholder="Filter deed ID..."
                        value={filters.deed_id}
                        onChange={(e) => handleFilterChange('deed_id', e.target.value)}
                      />
                    </th>
                    <th>
                      <input
                        type="text"
                        className={styles.column__filter__input}
                        placeholder="Filter parent deed ID..."
                        value={filters.parent}
                        onChange={(e) => handleFilterChange('parent', e.target.value)}
                      />
                    </th>
                    <th>
                      <Dropdown
                        size="sm"
                        value={filters.category}
                        onChange={(val) => handleFilterChange('category', val)}
                        options={[
                          { label: 'All', value: 'all' },
                          { label: DEED_CATEGORY_LABELS.hasanaat, value: 'hasanaat' },
                          { label: DEED_CATEGORY_LABELS.saiyyiaat, value: 'saiyyiaat' },
                        ]}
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
                  {filteredDeeds.length === 0 && (
                    <tr>
                      <td colSpan={7} className={styles.empty__state}>No matching deeds</td>
                    </tr>
                  )}
                  {filteredDeeds.map((row) => (
                    <tr key={row.deed_item_id}>
                      <td className={styles.mono}>#{row.deed_item_id}</td>
                      <td className={styles.mono}>#{row.deed_id}</td>
                      <td className={styles.mono}>
                        {row.parent_deed_item_id ? `#${row.parent_deed_item_id}` : '—'}
                      </td>
                      <td>{DEED_CATEGORY_LABELS[deedCategory(row)]}</td>
                      <td>{row.display_order}</td>
                      <td className={styles.date}>{formatDate(row.created_at)}</td>
                      <td className={styles.arrow__cell}>
                        <button
                          type="button"
                          className={styles.details__btn}
                          aria-label={`View details for deed item ${row.deed_item_id}`}
                          title="View details"
                          onClick={() => setSelectedDeed(row)}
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
                totalItems={deedsTotal}
                itemsPerPage={limit}
                onPageChange={setPage}
              />
            </>
          )}
        </div>
      </div>

      {selectedDeed && (
        <DeedDetails deed={selectedDeed} onClose={() => setSelectedDeed(null)} />
      )}
    </div>
  );
}
