import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { FaXmark } from 'react-icons/fa6';
import styles from './modal.module.css';

// Open modals, oldest first. Esc closes only the top one (e.g. a message opened over visitor details).
const openModals: symbol[] = [];

interface ModalProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  size?: 'md' | 'lg';
}

export default function Modal({ title, onClose, children, size = 'md' }: ModalProps) {
  // Keep the latest onClose without re-registering the Esc handler on every render
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const id = Symbol('modal');
    openModals.push(id);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && openModals[openModals.length - 1] === id) {
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      const index = openModals.indexOf(id);
      if (index !== -1) openModals.splice(index, 1);
    };
  }, []);

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`${styles.modal} ${size === 'lg' ? styles.modal__lg : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.modal__header}>
          <h2 className={styles.modal__title}>{title}</h2>
          <button
            type="button"
            className={styles.close__btn}
            aria-label="Close"
            onClick={onClose}
          >
            <FaXmark size={16} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
