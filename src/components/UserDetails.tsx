import { useEffect, useState } from 'react';
import Modal from './Modal';
import tableStyles from './table.module.css';
import styles from './visitordetails.module.css';
import { fetchUserVisitor } from '../api/users';
import type { UserRow, UserVisitor } from '../api/users';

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

interface UserDetailsProps {
  user: UserRow;
  onClose: () => void;
}

type VisitorState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; visitor: UserVisitor | null };

export default function UserDetails({ user, onClose }: UserDetailsProps) {
  const hasVisitor = user.visitor_id !== '—';
  const [visitorState, setVisitorState] = useState<VisitorState>(
    hasVisitor ? { status: 'loading' } : { status: 'ready', visitor: null }
  );

  useEffect(() => {
    if (!hasVisitor) return;
    let isCancelled = false;
    fetchUserVisitor(user.visitor_id)
      .then((visitor) => {
        if (!isCancelled) setVisitorState({ status: 'ready', visitor });
      })
      .catch((err) => {
        console.error('Failed to load visitor for user:', err);
        if (!isCancelled) setVisitorState({ status: 'error' });
      });
    return () => {
      isCancelled = true;
    };
  }, [hasVisitor, user.visitor_id]);

  const userItems: Item[] = [
    { label: 'User ID', value: `#${user.id}`, mono: true },
    { label: 'Gender', value: user.gender, capitalize: true },
    { label: 'Age', value: user.age },
    { label: 'Email', value: user.email_status },
    { label: '2FA', value: user.two_factor },
    { label: 'Last login', value: formatDate(user.last_login) },
  ];

  const renderVisitor = () => {
    if (visitorState.status === 'loading') {
      return <div className={tableStyles.loading__state}>Loading...</div>;
    }
    if (visitorState.status === 'error') {
      return <div className={tableStyles.empty__state}>Could not load the visitor</div>;
    }
    const { visitor } = visitorState;
    if (!visitor) {
      return <div className={tableStyles.empty__state}>No visitor linked to this user</div>;
    }
    return (
      <DetailGrid
        items={[
          { label: 'Anonymous ID', value: visitor.anonymous_id, mono: true },
          { label: 'Visitor ID', value: `#${visitor.id}`, mono: true },
          { label: 'Device', value: visitor.device_type, capitalize: true },
          { label: 'Timezone', value: visitor.timezone },
          { label: 'Visits', value: String(visitor.number_of_visits) },
          { label: 'Navigations', value: String(visitor.navigations) },
          { label: 'Clicks', value: String(visitor.clicks) },
          { label: 'Last visited', value: formatDate(visitor.last_visited) },
        ]}
      />
    );
  };

  return (
    <Modal title="User details" size="lg" onClose={onClose}>
      <section className={styles.card}>
        <h2 className={styles.card__title}>User</h2>
        <DetailGrid items={userItems} />
      </section>

      <section className={styles.card}>
        <h2 className={styles.card__title}>Visitor</h2>
        {renderVisitor()}
      </section>
    </Modal>
  );
}
