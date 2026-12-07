import type { InputHTMLAttributes, ReactNode } from 'react';
import clsx from 'clsx';
import styles from './input.module.css';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  helper?: string;
  left?: ReactNode;
  right?: ReactNode;
  hideLabel?: boolean;
}

function toSnakeCase(str: string): string {
  return str
    .replace(/\W+/g, ' ')
    .split(/ |\B(?=[A-Z])/)
    .map((word) => word.toLowerCase())
    .join('_');
}

export default function Input({
  label,
  helper,
  left,
  right,
  className,
  required,
  hideLabel = false,
  ...props
}: InputProps) {
  const inputId = toSnakeCase(label);

  return (
    <div
      className={clsx(styles.container, {
        [styles.hide__gap]: hideLabel,
      })}
    >
      {(!hideLabel || helper) && (
        <div className={styles.label__wrapper}>
          {!hideLabel && (
            <label htmlFor={inputId} className={styles.label}>
              {label}
              {required ? <span className={styles.required}> *</span> : ''}
            </label>
          )}

          <div className={styles.helper__text}>{helper}</div>
        </div>
      )}

      <div className={styles.input__wrapper}>
        {left && <span className={styles.left__icon}>{left}</span>}

        <input
          {...props}
          id={inputId}
          className={clsx(className, styles.input, {
            [styles.padding__left]: !!left,
            [styles.padding__right]: !!right,
          })}
        />

        {right && <span className={styles.right__icon}>{right}</span>}
      </div>
    </div>
  );
}
