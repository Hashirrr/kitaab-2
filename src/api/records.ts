import type { DeedRow } from './deeds';

// Mock data for the Records page: a record links one selected scale item to one selected deed item.
// Replace fetchRecords with a real call once an endpoint exists.
export interface RecordScale {
  scale_item_id: string;
  scale_id: string;
  name: string;
  description: string | null;
  display_order: number;
}

export interface RecordItem {
  id: string;
  scale: RecordScale;
  deed: DeedRow;
  created_at: string;
}

const SCALES: RecordScale[] = [
  {
    scale_item_id: '247',
    scale_id: '87',
    name: 'YesYes',
    description: 'Completed',
    display_order: 3,
  },
  {
    scale_item_id: '248',
    scale_id: '87',
    name: 'NoNos',
    description: 'Not completed',
    display_order: 4,
  },
  {
    scale_item_id: '251',
    scale_id: '88',
    name: 'Partly',
    description: 'Partly completed, needs follow-up',
    display_order: 1,
  },
];

const DEEDS: DeedRow[] = [
  {
    deed_item_id: '473',
    deed_id: '61',
    parent_deed_item_id: null,
    display_order: 1,
    created_at: '2026-12-01T13:44:58.698455+00:00',
  },
  {
    deed_item_id: '474',
    deed_id: '62',
    parent_deed_item_id: '473',
    display_order: 2,
    created_at: '2026-12-01T13:50:12.120000+00:00',
  },
  {
    deed_item_id: '480',
    deed_id: '65',
    parent_deed_item_id: null,
    display_order: 5,
    created_at: '2026-12-02T09:15:30.450000+00:00',
  },
];

const MOCK_RECORDS: RecordItem[] = [
  { id: '1001', scale: SCALES[0], deed: DEEDS[0], created_at: '2026-12-01T14:02:11.000000+00:00' },
  { id: '1002', scale: SCALES[1], deed: DEEDS[0], created_at: '2026-12-01T15:20:45.000000+00:00' },
  { id: '1003', scale: SCALES[0], deed: DEEDS[1], created_at: '2026-12-01T18:41:03.000000+00:00' },
  { id: '1004', scale: SCALES[2], deed: DEEDS[2], created_at: '2026-12-02T09:30:00.000000+00:00' },
  { id: '1005', scale: SCALES[1], deed: DEEDS[1], created_at: '2026-12-02T11:05:27.000000+00:00' },
  { id: '1006', scale: SCALES[2], deed: DEEDS[0], created_at: '2026-12-02T16:48:09.000000+00:00' },
  { id: '1007', scale: SCALES[0], deed: DEEDS[2], created_at: '2026-12-03T08:12:56.000000+00:00' },
];

export const fetchRecords = async (): Promise<RecordItem[]> => MOCK_RECORDS;
