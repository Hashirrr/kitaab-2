import { useState } from 'react';
import { FaPlus, FaXmark } from 'react-icons/fa6';
import Input from './Input';
import styles from './recommendations.module.css';

interface ItemsInputProps {
  label: string;
  items: string[];
  required?: boolean;
  placeholder: string;
  onChange: (items: string[]) => void;
}

// A list of names, in order. Enter, the plus button or leaving the field adds what was typed.
export default function ItemsInput({ label, items, required, placeholder, onChange }: ItemsInputProps) {
  const [draft, setDraft] = useState('');

  const add = () => {
    const name = draft.trim();
    setDraft('');
    if (!name || items.some((item) => item.toLowerCase() === name.toLowerCase())) return;
    onChange([...items, name]);
  };

  return (
    <div className={styles.items}>
      <Input
        label={label}
        value={draft}
        onBlur={add}
        required={required}
        placeholder={placeholder}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            add();
          }
        }}
        right={
          <button type="button" className={styles.icon__btn} onClick={add} aria-label={`Add to ${label}`}>
            <FaPlus size={12} />
          </button>
        }
      />
      {items.length > 0 && (
        <ul className={styles.chips}>
          {items.map((item) => (
            <li key={item} className={styles.chip}>
              {item}
              <button
                type="button"
                className={styles.icon__btn}
                aria-label={`Remove ${item}`}
                onClick={() => onChange(items.filter((other) => other !== item))}
              >
                <FaXmark size={11} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
