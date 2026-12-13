import { useEffect, useState } from 'react';
import Modal from './Modal';
import tableStyles from './table.module.css';
import styles from './visitordetails.module.css';
import { DEED_CATEGORY_LABELS, fetchDeedItem, fetchScaleItem } from '../api/deeds';
import type { DeedRow, ScaleRow } from '../api/deeds';
import type { RecordRow } from '../api/records';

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

// "765.00" -> "765", "2.50" -> "2.5"
function formatCount(value: number | string | null): string {
  if (value == null || value === '') return '—';
  const n = Number(value);
  return Number.isNaN(n) ? String(value) : String(n);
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

type LinkedState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; scale: ScaleRow | null; deed: DeedRow | null };

interface RecordDetailsProps {
  record: RecordRow;
  onClose: () => void;
}

export default function RecordDetails({ record, onClose }: RecordDetailsProps) {
  const [linked, setLinked] = useState<LinkedState>({ status: 'loading' });

  useEffect(() => {
    let isCancelled = false;
    Promise.all([
      record.scale_item_id ? fetchScaleItem(record.scale_item_id, record.deed_item_id) : Promise.resolve(null),
      fetchDeedItem(record.deed_item_id),
    ])
      .then(([scale, deed]) => {
        if (!isCancelled) setLinked({ status: 'ready', scale, deed });
      })
      .catch((err) => {
        console.error('Failed to load record details:', err);
        if (!isCancelled) setLinked({ status: 'error' });
      });
    return () => {
      isCancelled = true;
    };
  }, [record.scale_item_id, record.deed_item_id]);

  const renderLinked = (render: (scale: ScaleRow | null, deed: DeedRow | null) => React.ReactNode) => {
    if (linked.status === 'loading') {
      return <div className={tableStyles.loading__state}>Loading...</div>;
    }
    if (linked.status === 'error') {
      return <div className={tableStyles.empty__state}>Could not load the details</div>;
    }
    return render(linked.scale, linked.deed);
  };

  return (
    <Modal title="Record details" size="lg" onClose={onClose}>
      <section className={styles.card}>
        <h2 className={styles.card__title}>Record</h2>
        <DetailGrid
          items={[
            { label: 'Record ID', value: `#${record.record_id}`, mono: true },
            { label: 'User ID', value: `#${record.user_id}`, mono: true },
            ...(record.scale_item_id
              ? [{ label: 'Scale item ID', value: `#${record.scale_item_id}`, mono: true }]
              : []),
            { label: 'Deed item ID', value: `#${record.deed_item_id}`, mono: true },
            ...(record.scale_item_id
              ? []
              : [{ label: 'Count', value: formatCount(record.count_value) }]),
            { label: 'Date', value: record.date || '—' },
            { label: 'Created', value: formatDate(record.created_at) },
          ]}
        />
      </section>

      {/* Count deeds have no scale, so the Scale section is only shown for scale records */}
      {record.scale_item_id && !(linked.status === 'ready' && !linked.scale) && (
        <section className={styles.card}>
          <h2 className={styles.card__title}>Scale</h2>
          {renderLinked((scale) =>
            scale ? (
              <DetailGrid
                items={[
                  { label: 'Scale item ID', value: `#${scale.scale_item_id}`, mono: true },
                  { label: 'Scale ID', value: `#${scale.scale_id}`, mono: true },
                  { label: 'Order', value: String(scale.display_order) },
                  { label: 'Description', value: scale.description || '—' },
                ]}
              />
            ) : null
          )}
        </section>
      )}

      <section className={styles.card}>
        <h2 className={styles.card__title}>Deed</h2>
        {renderLinked((_, deed) =>
          deed ? (
            <DetailGrid
              items={[
                { label: 'Deed item ID', value: `#${deed.deed_item_id}`, mono: true },
                { label: 'Deed ID', value: `#${deed.deed_id}`, mono: true },
                {
                  label: 'Parent deed ID',
                  value: deed.parent_deed_item_id ? `#${deed.parent_deed_item_id}` : '—',
                  mono: !!deed.parent_deed_item_id,
                },
                { label: 'Category', value: DEED_CATEGORY_LABELS[deed.category_type] },
                { label: 'Order', value: String(deed.display_order) },
                { label: 'Created', value: formatDate(deed.created_at) },
              ]}
            />
          ) : (
            <div className={tableStyles.empty__state}>Deed item not found</div>
          )
        )}
      </section>
    </Modal>
  );
}
