import styles from './pagination.module.css';
import { FaChevronLeft, FaChevronRight } from 'react-icons/fa6';

interface PaginationProps {
  currentPage: number;
  totalItems: number;
  itemsPerPage?: number;
  onPageChange: (page: number) => void;
}

export default function Pagination({
  currentPage,
  totalItems,
  itemsPerPage = 10,
  onPageChange,
}: PaginationProps) {
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(currentPage * itemsPerPage, totalItems);

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

  return (
    <div className={styles.pagination__container}>
      <span className={styles.pagination__info}>
        {startItem}–{endItem} of {totalItems}
      </span>

      <div className={styles.pagination__controls}>
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          className={styles.pagination__btn}
          aria-label="Previous page"
        >
          <FaChevronLeft size={10} />
          <span>Previous</span>
        </button>

        <div className={styles.page__numbers}>
          {pages.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              className={`${styles.page__number__btn} ${
                p === currentPage ? styles.active : ''
              }`}
            >
              {p}
            </button>
          ))}
        </div>

        <button
          type="button"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          className={styles.pagination__btn}
          aria-label="Next page"
        >
          <span>Next</span>
          <FaChevronRight size={10} />
        </button>
      </div>
    </div>
  );
}
