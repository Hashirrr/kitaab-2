import api from './client';
import { toUserRow } from './users';
import type { RawUserRow, UserRow } from './users';
import type { FilterParams } from '../utils/serverFilters';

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
  category_type: DeedCategory;
  created_at: string;
}

export interface DeedsTableResponse {
  rows: DeedRow[];
  total: number;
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
}

export const fetchScalesTable = async (
  page: number = 1,
  limit: number = 10,
  filters: FilterParams = {}
): Promise<ScalesTableResponse> => {
  const res = await api.get<ScalesTableResponse>('/deeds/analytics', {
    params: { type: 'scales_table', page, limit, ...filters },
  });
  return res.data;
};

// scales_table filtered by deed_item_id -> every scale item of one deed item (all pages, max 100)
export const fetchScaleItemsOfDeed = async (deedItemId: string): Promise<ScaleRow[]> => {
  const res = await api.get<ScalesTableResponse>('/deeds/analytics', {
    params: { type: 'scales_table', deed_item_id: deedItemId, page: 1, limit: 100 },
  });
  return [...(res.data.rows || [])].sort((a, b) => a.display_order - b.display_order);
};

// One scale item, found among the scale items of its deed item.
// (scales_table does not accept a scale_item_id filter, so we filter by deed_item_id and pick it here.)
export const fetchScaleItem = async (
  scaleItemId: string,
  deedItemId: string
): Promise<ScaleRow | null> => {
  const items = await fetchScaleItemsOfDeed(deedItemId);
  return items.find((item) => String(item.scale_item_id) === String(scaleItemId)) ?? null;
};

// deeds_table filtered by deed_item_id -> one deed item, or null
export const fetchDeedItem = async (deedItemId: string): Promise<DeedRow | null> => {
  const res = await api.get<DeedsTableResponse>('/deeds/analytics', {
    params: { type: 'deeds_table', deed_item_id: deedItemId, page: 1, limit: 1 },
  });
  return res.data.rows?.[0] ?? null;
};

export const fetchDeedsCategory = async (): Promise<DeedCategoryResponse> => {
  const res = await api.get<DeedCategoryResponse>('/deeds/analytics', {
    params: { type: 'category' },
  });
  return res.data;
};

export const fetchDeedsTable = async (
  page: number = 1,
  limit: number = 10,
  filters: FilterParams = {}
): Promise<DeedsTableResponse> => {
  const res = await api.get<DeedsTableResponse>('/deeds/analytics', {
    params: { type: 'deeds_table', page, limit, ...filters },
  });
  return res.data;
};

// GET /deeds/analytics?type=users_association&id=<deed_item_id>  -> the user who owns the deed item
export const fetchDeedUser = async (deedItemId: string): Promise<UserRow | null> => {
  const res = await api.get<{ details: RawUserRow[] }>('/deeds/analytics', {
    params: { type: 'users_association', id: deedItemId },
  });
  const user = res.data.details?.[0];
  return user ? toUserRow(user) : null;
};

// GET /deeds/analytics?type=parent_deed_association&id=<deed_item_id>  -> the parent deed item, if any
export const fetchDeedParent = async (deedItemId: string): Promise<DeedRow | null> => {
  const res = await api.get<{ details: DeedRow[] }>('/deeds/analytics', {
    params: { type: 'parent_deed_association', id: deedItemId },
  });
  return res.data.details?.[0] ?? null;
};
