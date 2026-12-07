import { useState, useRef, useEffect } from 'react';
import clsx from 'clsx';
import { FaChevronDown } from 'react-icons/fa6';
import styles from './dropdown.module.css';

export interface DropdownOption {
  label: string;
  value: string;
}

interface DropdownProps {
  options: (string | DropdownOption)[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  size?: 'sm' | 'md';
}

export default function Dropdown({
  options,
  value,
  onChange,
  placeholder = 'Select',
  size = 'sm',
}: DropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const normalizedOptions: DropdownOption[] = options.map((opt) =>
    typeof opt === 'string' ? { label: opt, value: opt } : opt
  );

  const selectedOption = normalizedOptions.find((opt) => opt.value === value);

  useEffect(() => {
    if (!isOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isOpen]);

  return (
    <div
      ref={containerRef}
      className={clsx(styles.container, { [styles.is__open]: isOpen })}
    >
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={clsx(styles.trigger, {
          [styles.open]: isOpen,
          [styles.size__sm]: size === 'sm',
          [styles.size__md]: size === 'md',
        })}
      >
        <span
          className={clsx(styles.trigger__text, {
            [styles.placeholder]: !selectedOption,
          })}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <span className={clsx(styles.chevron, { [styles.open]: isOpen })}>
          <FaChevronDown size={size === 'sm' ? 10 : 12} />
        </span>
      </button>

      {isOpen && (
        <div className={styles.menu}>
          {normalizedOptions.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <div
                key={opt.value}
                onClick={() => {
                  onChange(opt.value);
                  setIsOpen(false);
                }}
                className={clsx(styles.option, {
                  [styles.selected]: isSelected,
                })}
              >
                <span>{opt.label}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
