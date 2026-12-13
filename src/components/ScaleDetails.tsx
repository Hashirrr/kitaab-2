import { useEffect, useState } from 'react';
import Modal from './Modal';
import tableStyles from './table.module.css';
import styles from './visitordetails.module.css';
import {
  DEED_CATEGORY_LABELS,
  fetchDeedItem,
  fetchDeedUser,
  fetchScaleItemsOfDeed,
} from '../api/deeds';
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

type LoadState<T> = { status: 'loading' } | { status: 'error' } | { status: 'ready'; data: T };

interface DeedInfo {
  deed: DeedRow | null;
  owner: UserRow | null;
}

interface ScaleDetailsProps {
  scale: ScaleRow;
  onClose: () => void;
}

export default function ScaleDetails({ scale, onClose }: ScaleDetailsProps) {
  const [deedState, setDeedState] = useState<LoadState<DeedInfo>>({ status: 'loading' });
  const [siblingsState, setSiblingsState] = useState<LoadState<ScaleRow[]>>({ status: 'loading' });

  useEffect(() => {
    let isCancelled = false;
    Promise.all([fetchDeedItem(scale.deed_item_id), fetchDeedUser(scale.deed_item_id)])
      .then(([deed, owner]) => {
        if (!isCancelled) setDeedState({ status: 'ready', data: { deed, owner } });
      })
      .catch((err) => {
        console.error('Failed to load deed for scale:', err);
        if (!isCancelled) setDeedState({ status: 'error' });
      });
    return () => {
      isCancelled = true;
    };
  }, [scale.deed_item_id]);

  useEffect(() => {
    let isCancelled = false;
    fetchScaleItemsOfDeed(scale.deed_item_id)
      .then((rows) => {
        if (!isCancelled) setSiblingsState({ status: 'ready', data: rows });
      })
      .catch((err) => {
        console.error('Failed to load scales of deed:', err);
        if (!isCancelled) setSiblingsState({ status: 'error' });
      });
    return () => {
      isCancelled = true;
    };
  }, [scale.deed_item_id]);

  const scaleItems: Item[] = [
    { label: 'Scale item ID', value: `#${scale.scale_item_id}`, mono: true },
    { label: 'Scale ID', value: `#${scale.scale_id}`, mono: true },
    { label: 'Order', value: String(scale.display_order) },
    { label: 'Created', value: formatDate(scale.created_at) },
  ];

  const renderSiblings = () => {
    if (siblingsState.status === 'loading') {
      return <div className={tableStyles.loading__state}>Loading...</div>;
    }
    if (siblingsState.status === 'error') {
      return <div className={tableStyles.empty__state}>Could not load the scales</div>;
    }
    return (
      <ul className={styles.item__list}>
        {siblingsState.data.map((item) => (
          <li
            key={item.scale_item_id}
            className={`${styles.item__row} ${
              item.scale_item_id === scale.scale_item_id ? styles.item__current : ''
            }`}
          >
            <span className={styles.item__order}>{item.display_order}</span>
            <span className={styles.item__name}>{item.name}</span>
          </li>
        ))}
      </ul>
    );
  };

  const renderDeed = () => {
    if (deedState.status === 'loading') {
      return <div className={tableStyles.loading__state}>Loading...</div>;
    }
    if (deedState.status === 'error') {
      return <div className={tableStyles.empty__state}>Could not load the deed</div>;
    }
    const { deed, owner } = deedState.data;
    return (
      <DetailGrid
        items={[
          { label: 'Deed item ID', value: `#${scale.deed_item_id}`, mono: true },
          { label: 'Deed ID', value: deed ? `#${deed.deed_id}` : '—', mono: !!deed },
          {
            label: 'Parent deed ID',
            value: deed?.parent_deed_item_id ? `#${deed.parent_deed_item_id}` : '—',
            mono: !!deed?.parent_deed_item_id,
          },
          { label: 'Category', value: deed ? DEED_CATEGORY_LABELS[deed.category_type] : '—' },
          { label: 'Order', value: deed ? String(deed.display_order) : '—' },
          { label: 'Owner', value: owner ? `User #${owner.id}` : '—' },
        ]}
      />
    );
  };

  return (
    <Modal title="Scale details" size="lg" onClose={onClose}>
      <section className={styles.card}>
        <h2 className={styles.card__title}>Scale item</h2>
        <DetailGrid items={scaleItems} />
      </section>

      <section className={styles.card}>
        <h2 className={styles.card__title}>Scales of this deed</h2>
        {renderSiblings()}
      </section>

      <section className={styles.card}>
        <h2 className={styles.card__title}>Deed</h2>
        {renderDeed()}
      </section>
    </Modal>
  );
}
