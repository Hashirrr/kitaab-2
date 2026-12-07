import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { FaCircleExclamation, FaXmark } from 'react-icons/fa6';
import styles from './snackbar.module.css';

interface SnackbarProps {
  open: boolean;
  message: string;
  duration?: number;
  onClose: () => void;
}

export default function Snackbar({
  open,
  message,
  duration = 4000,
  onClose,
}: SnackbarProps) {
  useEffect(() => {
    if (!open || duration <= 0) return;

    const timer = setTimeout(() => {
      onClose();
    }, duration);

    return () => clearTimeout(timer);
  }, [open, duration, onClose]);

  if (!open || !message) return null;

  return createPortal(
    <div className={styles.snackbar} role="alert" aria-live="assertive">
      <FaCircleExclamation className={styles.icon} />
      <div className={styles.message}>{message}</div>
      <button
        type="button"
        className={styles.close__btn}
        onClick={onClose}
        aria-label="Close notification"
      >
        <FaXmark size={14} />
      </button>
    </div>,
    document.body
  );
}
