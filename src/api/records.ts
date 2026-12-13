import api from './client';
import type { FilterParams } from '../utils/serverFilters';

// GET /deeds/analytics?type=records_table
export interface RecordRow {
  record_id: string;
  user_id: string;
  deed_item_id: string;
  scale_item_id: string | null; // null for count deeds
  count_value: number | null; // null for scale deeds
  date: string;
  created_at: string;
}

export interface RecordsTableResponse {
  rows: RecordRow[];
  total: number;
}

export const fetchRecordsTable = async (
  page: number = 1,
  limit: number = 10,
  filters: FilterParams = {}
): Promise<RecordsTableResponse> => {
  const res = await api.get<RecordsTableResponse>('/deeds/analytics', {
    params: { type: 'records_table', page, limit, ...filters },
  });
  return res.data;
};
