import Modal from './Modal';
import styles from './messagemodal.module.css';

export interface MessageDetail {
  name: string;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
  created_at: string;
}

function formatDate(dateStr: string): string {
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

interface MessageModalProps {
  message: MessageDetail;
  onClose: () => void;
}

export default function MessageModal({ message, onClose }: MessageModalProps) {
  const rows = [
    { label: 'From', value: message.name },
    { label: 'Email', value: message.email },
    { label: 'Phone', value: message.phone || '—' },
    { label: 'Received', value: formatDate(message.created_at) },
  ];

  return (
    <Modal title={message.subject || 'Message'} onClose={onClose}>
      <dl className={styles.detail__grid}>
        {rows.map((row) => (
          <div key={row.label} className={styles.detail__row}>
            <dt>{row.label}</dt>
            <dd>{row.value}</dd>
          </div>
        ))}
      </dl>

      <div className={styles.message__label}>Message</div>
      <div className={styles.message__body}>{message.message}</div>
    </Modal>
  );
}
