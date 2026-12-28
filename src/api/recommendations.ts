import api from './client';
import type { DeedCategory } from './deeds';

// The backend accepts at most this many users in one request
export const MAX_RECIPIENTS = 1000;

export type RecommendationScaleType = 'scale' | 'count';

export interface RecommendationItem {
  name: string;
  display_order: number;
}

// POST /notifications/recommendations  (support account only)
export interface DeedRecommendationPayload {
  user_ids: number[];
  title?: string;
  data: {
    // A user is never sent the same key twice
    key: string;
    category: DeedCategory;
    deed: { name: string; description?: string; children?: RecommendationItem[] };
    labels?: { children?: string; scale?: string };
    scale: { type: RecommendationScaleType; items?: RecommendationItem[] };
  };
}

// created: how many users got it. Users who already had this key are skipped.
export const sendDeedRecommendation = async (
  payload: DeedRecommendationPayload
): Promise<{ created: number }> => {
  const res = await api.post<{ created: number }>('/notifications/recommendations', payload);
  return res.data;
};
