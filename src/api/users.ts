import api from './client';

export interface UserSummaryData {
  total_users: number;
  gender_ratio: { gender: string; count: number; percentage: number }[];
  age_distribution: { age: string; count: number }[];
}

export interface UserRow {
  id: string;
  visitor_id: string;
  gender: string;
  age: string;
  email_status: 'Verified' | 'Unverified';
  two_factor: 'On' | 'Off';
  last_login: string;
}

export interface UsersTableResponse {
  rows: UserRow[];
  total: number;
  page: number;
  limit: number;
}

// GET /users/analytics?type=gender_ratio
interface GenderRatioResponse {
  total: number;
  distribution: { gender: string; count: number; percentage: number }[];
}

// GET /users/analytics?type=age_distribution
interface AgeDistributionResponse {
  total: number;
  distribution: { age: number; count: number }[];
}

// GET /users/analytics?type=users_table
export interface RawUserRow {
  id: string;
  visitor_id: string | null;
  gender: string | null;
  dob: string | null;
  email_verified: boolean;
  two_factor_enabled: boolean;
  last_login_at: string | null;
  created_at: string;
}

interface RawUsersTableResponse {
  rows: RawUserRow[];
  total: number;
  page: number;
  limit: number;
}

function ageFromDob(dob: string | null): string {
  if (!dob) return '—';
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return '—';
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const beforeBirthday =
    now.getMonth() < birth.getMonth() ||
    (now.getMonth() === birth.getMonth() && now.getDate() < birth.getDate());
  if (beforeBirthday) age -= 1;
  return `${age} years`;
}

export function toUserRow(row: RawUserRow): UserRow {
  return {
    id: String(row.id),
    visitor_id: row.visitor_id == null ? '—' : String(row.visitor_id),
    gender: row.gender || '—',
    age: ageFromDob(row.dob),
    email_status: row.email_verified ? 'Verified' : 'Unverified',
    two_factor: row.two_factor_enabled ? 'On' : 'Off',
    last_login: row.last_login_at || '',
  };
}

export const fetchUsersSummary = async (): Promise<UserSummaryData> => {
  const [gender, age] = await Promise.all([
    api.get<GenderRatioResponse>('/users/analytics', { params: { type: 'gender_ratio' } }),
    api.get<AgeDistributionResponse>('/users/analytics', { params: { type: 'age_distribution' } }),
  ]);

  return {
    total_users: gender.data.total,
    gender_ratio: gender.data.distribution,
    age_distribution: age.data.distribution.map((row) => ({
      age: String(row.age),
      count: row.count,
    })),
  };
};

export const fetchUsersTable = async (
  page: number = 1,
  limit: number = 10
): Promise<UsersTableResponse> => {
  const res = await api.get<RawUsersTableResponse>('/users/analytics', {
    params: { type: 'users_table', page, limit },
  });
  return { ...res.data, rows: (res.data.rows || []).map(toUserRow) };
};

// GET /users/analytics?type=visitors_association&id=<visitor_id>
export interface UserVisitor {
  id: string;
  anonymous_id: string;
  timezone: string;
  device_type: string;
  clicks: number;
  navigations: number;
  number_of_visits: number;
  last_visited: string;
}

interface VisitorsAssociationResponse {
  id: number | string;
  details: UserVisitor[];
}

// The visitor a user came from, or null if there is none
export const fetchUserVisitor = async (visitorId: string): Promise<UserVisitor | null> => {
  const res = await api.get<VisitorsAssociationResponse>('/users/analytics', {
    params: { type: 'visitors_association', id: visitorId },
  });
  return res.data.details?.[0] ?? null;
};
