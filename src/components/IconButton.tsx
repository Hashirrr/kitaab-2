import type { ButtonHTMLAttributes, ReactNode } from 'react';
import clsx from 'clsx';
import styles from './iconbutton.module.css';

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: ReactNode;
  variant?: 'primary' | 'secondary';
  cursor?: 'pointer' | 'grab';
  borderRadius?: boolean;
  shadow?: boolean;
}

export default function IconButton({
  cursor = 'pointer',
  icon,
  variant = 'secondary',
  borderRadius = false,
  shadow = false,
  className,
  ...props
}: IconButtonProps) {
  return (
    <button
      {...props}
      className={clsx(
        styles.icon__button,
        {
          [styles.shadow]: shadow,
          [styles.border__radius]: borderRadius,
          [styles.cursor__grab]: cursor === 'grab',
          [styles.cursor__pointer]: cursor === 'pointer',
          [styles.primary__background]: variant === 'primary',
          [styles.secondary__background]: variant === 'secondary',
        },
        className
      )}
    >
      {icon}
    </button>
  );
}
