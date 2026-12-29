import axios from 'axios';
import clsx from 'clsx';
import { useState } from 'react';
import Input from './Input';
import Modal from './Modal';
import Dropdown from './Dropdown';
import Snackbar from './Snackbar';
import ItemsInput from './ItemsInput';
import RecipientsTable from './RecipientsTable';
import appStyles from '../App.module.css';
import tableStyles from './users.module.css';
import styles from './recommendations.module.css';
import { DEED_CATEGORY_LABELS } from '../api/deeds';
import type { DeedCategory } from '../api/deeds';
import { sendDeedRecommendation } from '../api/recommendations';
import type { RecommendationItem, RecommendationScaleType } from '../api/recommendations';

const EMPTY_FORM = {
  name: '',
  category: 'hasanaat' as DeedCategory,
  description: '',
  title: '',
  children: [] as string[],
  scaleType: 'scale' as RecommendationScaleType,
  scaleItems: [] as string[],
};

const toItems = (names: string[]): RecommendationItem[] => names.map((name, i) => ({ name, display_order: i + 1 }));

// The same deed always gets the same key, so nobody is sent it twice
const toKey = (category: DeedCategory, name: string) =>
  `${category}-${name.trim().toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-|-$/g, '')}`;

const plural = (n: number) => `${n} ${n === 1 ? 'user' : 'users'}`;

function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.response?.status === 403) return 'This account is not allowed to send recommendations.';
    const message: unknown = error.response?.data?.message;
    if (message) return Array.isArray(message) ? message.join(', ') : String(message);
  }
  return 'Could not confirm that it was sent. It is safe to send again: nobody gets it twice.';
}

export default function RecommendationsView() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [confirming, setConfirming] = useState(false);
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState('');

  const set = <K extends keyof typeof EMPTY_FORM>(field: K, value: (typeof EMPTY_FORM)[K]) =>
    setForm((previous) => ({ ...previous, [field]: value }));

  const name = form.name.trim();
  const isScale = form.scaleType === 'scale';
  const canSend = !!name && (!isScale || form.scaleItems.length > 0) && selected.size > 0;
  const title = form.title.trim() || (form.category === 'hasanaat' ? `Add ${name || '…'} to your deeds?` : `Track ${name || '…'} in Sayyi'aat?`);

  const send = async () => {
    setSending(true);
    try {
      const { created } = await sendDeedRecommendation({
        user_ids: [...selected],
        title: form.title.trim() || undefined,
        data: {
          key: toKey(form.category, name),
          category: form.category,
          deed: {
            name,
            description: form.description.trim() || undefined,
            children: form.children.length ? toItems(form.children) : undefined,
          },
          scale: { type: form.scaleType, items: isScale ? toItems(form.scaleItems) : undefined },
        },
      });
      const skipped = selected.size - created;
      setToast(`Sent to ${plural(created)}.${skipped > 0 ? ` ${plural(skipped)} skipped: already sent this deed.` : ''}`);
      setForm(EMPTY_FORM);
      setSelected(new Set());
    } catch (error) {
      setToast(errorMessage(error));
    } finally {
      setSending(false);
      setConfirming(false);
    }
  };

  return (
    <div className={tableStyles.container}>
      <Snackbar open={!!toast} message={toast} duration={6000} onClose={() => setToast('')} />

      <section className={styles.card}>
        <h3 className={tableStyles.table__title}>Deed</h3>
        <hr className={tableStyles.fading__line} />

        <div className={styles.row}>
          <Input required label="Deed name" value={form.name} placeholder="e.g. Sunnah prayers" onChange={(e) => set('name', e.target.value)} />
          <div className={styles.field}>
            <span className={styles.label}>Category</span>
            <Dropdown
              size="md"
              value={form.category}
              onChange={(value) => set('category', value as DeedCategory)}
              options={Object.entries(DEED_CATEGORY_LABELS).map(([value, label]) => ({ value, label }))}
            />
          </div>
        </div>

        <div className={styles.field}>
          <label htmlFor="recommendation_description" className={styles.label}>Description</label>
          <textarea
            rows={3}
            value={form.description}
            id="recommendation_description"
            className={styles.textarea}
            placeholder="Shown on the card and in the notification"
            onChange={(e) => set('description', e.target.value)}
          />
        </div>

        <Input label="Notification title" value={form.title} placeholder={title} onChange={(e) => set('title', e.target.value)} />

        <ItemsInput label="Sub-deeds" items={form.children} placeholder="e.g. Fajr, then press Enter" onChange={(items) => set('children', items)} />

        <div className={styles.field}>
          <span className={styles.label}>Measured by</span>
          <Dropdown
            size="md"
            value={form.scaleType}
            onChange={(value) => set('scaleType', value as RecommendationScaleType)}
            options={[
              { value: 'scale', label: 'Scale (choose an option)' },
              { value: 'count', label: 'Count (enter a number)' },
            ]}
          />
        </div>
        {isScale && (
          <ItemsInput required label="Scale options" items={form.scaleItems} placeholder="e.g. Prayed, then press Enter" onChange={(items) => set('scaleItems', items)} />
        )}
      </section>

      <RecipientsTable selected={selected} onChange={setSelected} onError={setToast} />

      <div className={styles.footer}>
        <button type="button" disabled={!canSend} onClick={() => setConfirming(true)} className={clsx(appStyles.btn, appStyles.primary__btn, styles.send)}>
          Send
        </button>
      </div>

      {confirming && (
        <Modal title="Send recommendation?" onClose={() => { if (!sending) setConfirming(false); }}>
          <p className={styles.confirm__text}>
            “{name}” will be sent to {plural(selected.size)}. This cannot be undone. Anyone already sent this deed is skipped.
          </p>
          <div className={styles.footer}>
            <button type="button" disabled={sending} onClick={() => setConfirming(false)} className={clsx(appStyles.btn, styles.send, styles.cancel)}>
              Cancel
            </button>
            <button type="button" disabled={sending} onClick={send} className={clsx(appStyles.btn, appStyles.primary__btn, styles.send)}>
              {sending ? 'Sending...' : `Send to ${plural(selected.size)}`}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
