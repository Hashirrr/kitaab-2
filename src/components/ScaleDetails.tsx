import { useEffect, useState } from 'react';
import Modal from './Modal';
import tableStyles from './table.module.css';
import styles from './visitordetails.module.css';
import { fetchDeedParent, fetchDeedUser } from '../api/deeds';
import type { DeedRow, ScaleRow } from '../api/deeds';
import type { UserRow } from '../api/users';

function formatDate(dateStr: string): string {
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

type DeedState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; parent: DeedRow | null; owner: UserRow | null };

interface ScaleDetailsProps {
  scale: ScaleRow;
  allScales: ScaleRow[];
  onClose: () => void;
}

export default function ScaleDetails({ scale, allScales, onClose }: ScaleDetailsProps) {
  const [deedState, setDeedState] = useState<DeedState>({ status: 'loading' });

  useEffect(() => {
    let isCancelled = false;
    Promise.all([fetchDeedParent(scale.deed_item_id), fetchDeedUser(scale.deed_item_id)])
      .then(([parent, owner]) => {
        if (!isCancelled) setDeedState({ status: 'ready', parent, owner });
      })
      .catch((err) => {
        console.error('Failed to load deed for scale:', err);
        if (!isCancelled) setDeedState({ status: 'error' });
      });
    return () => {
      isCancelled = true;
    };
  }, [scale.deed_item_id]);

  const scaleItems: Item[] = [
    { label: 'Scale item ID', value: `#${scale.scale_item_id}`, mono: true },
    { label: 'Scale ID', value: `#${scale.scale_id}`, mono: true },
    { label: 'Scale item name', value: scale.name },
    { label: 'Order', value: String(scale.display_order) },
    { label: 'Created', value: formatDate(scale.created_at) },
  ];

  const renderDeed = () => {
    if (deedState.status === 'loading') {
      return <div className={tableStyles.loading__state}>Loading...</div>;
    }
    if (deedState.status === 'error') {
      return <div className={tableStyles.empty__state}>Could not load the deed</div>;
    }
    const { parent, owner } = deedState;
    return (
      <DetailGrid
        items={[
          { label: 'Deed item ID', value: `#${scale.deed_item_id}`, mono: true },
          {
            label: 'Parent deed item ID',
            value: parent ? `#${parent.deed_item_id}` : '—',
            mono: !!parent,
          },
          { label: 'Owner', value: owner ? `User #${owner.id}` : '—' },
        ]}
      />
    );
  };

  const siblings = allScales
    .filter((row) => row.deed_item_id === scale.deed_item_id)
    .sort((x, y) => x.display_order - y.display_order);

  const renderItems = () => (
    <ul className={styles.item__list}>
      {siblings.map((item) => (
        <li
          key={item.scale_item_id}
          className={`${styles.item__row} ${item.scale_item_id === scale.scale_item_id ? styles.item__current : ''}`}
        >
          <span className={styles.item__order}>{item.display_order}</span>
          <span className={styles.item__name}>{item.name}</span>
          <span className={styles.item__desc}>{item.description || '—'}</span>
        </li>
      ))}
    </ul>
  );

  return (
    <Modal title="Scale details" size="lg" onClose={onClose}>
      <section className={styles.card}>
        <h2 className={styles.card__title}>Scale item</h2>
        <DetailGrid items={scaleItems} />
      </section>

      <section className={styles.card}>
        <h2 className={styles.card__title}>Description</h2>
        <p className={styles.description__text}>{scale.description || '—'}</p>
      </section>

      <section className={styles.card}>
        <h2 className={styles.card__title}>Scales of this deed</h2>
        {renderItems()}
      </section>

      <section className={styles.card}>
        <h2 className={styles.card__title}>Deed</h2>
        {renderDeed()}
      </section>
    </Modal>
  );
}
