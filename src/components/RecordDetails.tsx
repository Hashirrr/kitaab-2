import Modal from './Modal';
import styles from './visitordetails.module.css';
import { deedCategory, DEED_CATEGORY_LABELS } from '../api/deeds';
import type { RecordItem } from '../api/records';

function formatDate(dateStr: string | null): string {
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

interface Item {
  label: string;
  value: string;
  mono?: boolean;
}

function DetailGrid({ items }: { items: Item[] }) {
  return (
    <dl className={styles.detail__grid}>
      {items.map((item) => (
        <div key={item.label} className={styles.detail__row}>
          <dt>{item.label}</dt>
          <dd>{item.mono ? <code className={styles.mono}>{item.value}</code> : item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

interface RecordDetailsProps {
  record: RecordItem;
  onClose: () => void;
}

export default function RecordDetails({ record, onClose }: RecordDetailsProps) {
  const { scale, deed } = record;

  return (
    <Modal title="Record details" size="lg" onClose={onClose}>
      <section className={styles.card}>
        <h2 className={styles.card__title}>Record</h2>
        <DetailGrid
          items={[
            { label: 'Record ID', value: `#${record.id}`, mono: true },
            { label: 'Scale item ID', value: `#${scale.scale_item_id}`, mono: true },
            { label: 'Deed item ID', value: `#${deed.deed_item_id}`, mono: true },
            { label: 'Created', value: formatDate(record.created_at) },
          ]}
        />
      </section>

      <section className={styles.card}>
        <h2 className={styles.card__title}>Scale</h2>
        <DetailGrid
          items={[
            { label: 'Scale item ID', value: `#${scale.scale_item_id}`, mono: true },
            { label: 'Scale ID', value: `#${scale.scale_id}`, mono: true },
            { label: 'Scale item name', value: scale.name },
            { label: 'Order', value: String(scale.display_order) },
            { label: 'Description', value: scale.description || '—' },
          ]}
        />
      </section>

      <section className={styles.card}>
        <h2 className={styles.card__title}>Deed</h2>
        <DetailGrid
          items={[
            { label: 'Deed item ID', value: `#${deed.deed_item_id}`, mono: true },
            { label: 'Deed ID', value: `#${deed.deed_id}`, mono: true },
            {
              label: 'Parent deed ID',
              value: deed.parent_deed_item_id ? `#${deed.parent_deed_item_id}` : '—',
              mono: !!deed.parent_deed_item_id,
            },
            { label: 'Category', value: DEED_CATEGORY_LABELS[deedCategory(deed)] },
            { label: 'Order', value: String(deed.display_order) },
            { label: 'Created', value: formatDate(deed.created_at) },
          ]}
        />
      </section>
    </Modal>
  );
}
