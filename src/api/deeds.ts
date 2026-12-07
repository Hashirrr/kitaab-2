import api from './client';
import { toUserRow } from './users';
import type { RawUserRow, UserRow } from './users';

export type DeedCategory = 'hasanaat' | 'saiyyiaat';

export const DEED_CATEGORY_LABELS: Record<DeedCategory, string> = {
  hasanaat: 'Hasanaat',
  saiyyiaat: 'Saiyyiaat',
};

// GET /deeds/analytics?type=category
export interface DeedCategoryResponse {
  total: number;
  distribution: { category_type: string; count: number; percentage: number }[];
}

// GET /deeds/analytics?type=deeds_table
export interface DeedRow {
  deed_item_id: string;
  deed_id: string;
  parent_deed_item_id: string | null;
  display_order: number;
  // Not returned by the API yet; see deedCategory()
  category_type?: DeedCategory;
  created_at: string;
}

// MOCK: deeds_table has no category field yet, so derive a stable placeholder from the id.
// Remove the fallback once the API returns category_type on each deed row.
export const deedCategory = (row: DeedRow): DeedCategory =>
  row.category_type ?? (Number(row.deed_item_id) % 2 === 0 ? 'saiyyiaat' : 'hasanaat');

export interface DeedsTableResponse {
  rows: DeedRow[];
  total: number;
  page: number;
  limit: number;
}

// GET /deeds/analytics?type=scales_table  (one row per scale item)
export interface ScaleRow {
  scale_item_id: string;
  scale_id: string;
  deed_item_id: string;
  name: string;
  description: string | null;
  display_order: number;
  created_at: string;
}

export interface ScalesTableResponse {
  rows: ScaleRow[];
  total: number;
  page: number;
  limit: number;
}

// Stand-in data until the scales_table endpoint is live (used only if the request fails)
const MOCK_SCALE_ROWS: ScaleRow[] = [
  {
    scale_item_id: '247',
    scale_id: '87',
    deed_item_id: '473',
    name: 'YesYes',
    description: 'Completed',
    display_order: 3,
    created_at: '2026-12-01T13:44:58.698Z',
  },
  {
    scale_item_id: '248',
    scale_id: '87',
    deed_item_id: '473',
    name: 'NoNos',
    description: 'Not completed',
    display_order: 4,
    created_at: '2026-12-01T13:44:58.698Z',
  },
];

export const fetchScalesTable = async (
  page: number = 1,
  limit: number = 10
): Promise<ScalesTableResponse> => {
  try {
    const res = await api.get<ScalesTableResponse>('/deeds/analytics', {
      params: { type: 'scales_table', page, limit },
    });
    return res.data;
  } catch (err) {
    console.warn('scales_table request failed, showing mock data:', err);
    const start = (page - 1) * limit;
    return {
      rows: MOCK_SCALE_ROWS.slice(start, start + limit),
      total: MOCK_SCALE_ROWS.length,
      page,
      limit,
    };
  }
};

export const fetchDeedsCategory = async (): Promise<DeedCategoryResponse> => {
  const res = await api.get<DeedCategoryResponse>('/deeds/analytics', {
    params: { type: 'category' },
  });
  return res.data;
};

export const fetchDeedsTable = async (
  page: number = 1,
  limit: number = 10
): Promise<DeedsTableResponse> => {
  const res = await api.get<DeedsTableResponse>('/deeds/analytics', {
    params: { type: 'deeds_table', page, limit },
  });
  return res.data;
};

// GET /deeds/analytics?type=users_association&id=<deed_item_id>  -> the user who owns the deed item
export const fetchDeedUser = async (deedItemId: string): Promise<UserRow | null> => {
  const res = await api.get<{ id: number | string; details: RawUserRow[] }>('/deeds/analytics', {
    params: { type: 'users_association', id: deedItemId },
  });
  const user = res.data.details?.[0];
  return user ? toUserRow(user) : null;
};

// GET /deeds/analytics?type=parent_deed_association&id=<deed_item_id>  -> the parent deed item, if any
export const fetchDeedParent = async (deedItemId: string): Promise<DeedRow | null> => {
  const res = await api.get<{ id: number | string; details: DeedRow[] }>('/deeds/analytics', {
    params: { type: 'parent_deed_association', id: deedItemId },
  });
  return res.data.details?.[0] ?? null;
};
