import { useEffect, useState } from 'react';
import Modal from './Modal';
import tableStyles from './table.module.css';
import styles from './visitordetails.module.css';
import { fetchDeedUser, deedCategory, DEED_CATEGORY_LABELS } from '../api/deeds';
import type { DeedRow } from '../api/deeds';
import type { UserRow } from '../api/users';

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
  capitalize?: boolean;
}

function DetailGrid({ items }: { items: Item[] }) {
  return (
    <dl className={styles.detail__grid}>
      {items.map((item) => (
        <div key={item.label} className={styles.detail__row}>
          <dt>{item.label}</dt>
          <dd className={item.capitalize ? styles.capitalize : undefined}>
            {item.mono ? <code className={styles.mono}>{item.value}</code> : item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

type UserState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; user: UserRow | null };

interface DeedDetailsProps {
  deed: DeedRow;
  onClose: () => void;
}

export default function DeedDetails({ deed, onClose }: DeedDetailsProps) {
  const [userState, setUserState] = useState<UserState>({ status: 'loading' });

  useEffect(() => {
    let isCancelled = false;
    fetchDeedUser(deed.deed_item_id)
      .then((user) => {
        if (!isCancelled) setUserState({ status: 'ready', user });
      })
      .catch((err) => {
        console.error('Failed to load user for deed:', err);
        if (!isCancelled) setUserState({ status: 'error' });
      });
    return () => {
      isCancelled = true;
    };
  }, [deed.deed_item_id]);

  const deedItems: Item[] = [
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
  ];

  const renderUser = () => {
    if (userState.status === 'loading') {
      return <div className={tableStyles.loading__state}>Loading...</div>;
    }
    if (userState.status === 'error') {
      return <div className={tableStyles.empty__state}>Could not load the user</div>;
    }
    const { user } = userState;
    if (!user) {
      return <div className={tableStyles.empty__state}>No user linked to this deed</div>;
    }
    return (
      <DetailGrid
        items={[
          { label: 'User ID', value: `#${user.id}`, mono: true },
          { label: 'Gender', value: user.gender, capitalize: true },
          { label: 'Age', value: user.age },
          { label: 'Email', value: user.email_status },
          { label: '2FA', value: user.two_factor },
          { label: 'Last login', value: formatDate(user.last_login) },
        ]}
      />
    );
  };

  return (
    <Modal title="Deed details" size="lg" onClose={onClose}>
      <section className={styles.card}>
        <h2 className={styles.card__title}>Deed</h2>
        <DetailGrid items={deedItems} />
      </section>

      <section className={styles.card}>
        <h2 className={styles.card__title}>User</h2>
        {renderUser()}
      </section>
    </Modal>
  );
}
