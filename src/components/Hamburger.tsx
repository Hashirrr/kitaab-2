import styles from './hamburger.module.css';

interface HamburgerProps {
  isOpen: boolean;
  onToggle: (isOpen: boolean) => void;
}

export default function Hamburger({ isOpen, onToggle }: HamburgerProps) {
  return (
    <button
      type="button"
      aria-expanded={isOpen}
      onClick={() => onToggle(!isOpen)}
      aria-label="Toggle navigation menu"
      className={`${styles.hamburger} ${isOpen ? styles.open : ''}`}
    >
      <span />
      <span />
      <span />
    </button>
  );
}
