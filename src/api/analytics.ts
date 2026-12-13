import api from './client';
import type { FilterParams } from '../utils/serverFilters';

export interface SummaryData {
  clicks: number;
  navigations: number;
  visitors: number;
  visits: number;
}

export interface DeviceDistributionItem {
  device_type: string;
  count: number;
}

export interface TimezoneItem {
  timezone: string;
  count: number;
}

export interface AnalyticsSummaryResponse {
  summary: SummaryData;
  device_distribution: DeviceDistributionItem[];
  timezones: TimezoneItem[];
}

export interface VisitorItem {
  id: string;
  anonymous_id: string;
  timezone: string;
  device_type: string;
  clicks: number;
  navigations: number;
  number_of_visits: number;
  last_visited: string;
  created_at: string;
}

export interface VisitorsTableResponse {
  rows: VisitorItem[];
  total: number;
}

export interface MessageItem {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
  created_at: string;
}

export interface MessagesTableResponse {
  rows: MessageItem[];
  total: number;
}

export interface EmailItem {
  id: string;
  email: string;
  created_at: string;
}

export interface EmailsTableResponse {
  rows: EmailItem[];
  total: number;
}

export const fetchAnalyticsSummary = async (): Promise<AnalyticsSummaryResponse> => {
  const res = await api.get<AnalyticsSummaryResponse>('/visitors/analytics?type=summary');
  return res.data;
};

export const fetchVisitorsTable = async (
  page: number = 1,
  limit: number = 10,
  filters: FilterParams = {}
): Promise<VisitorsTableResponse> => {
  const request = (params: FilterParams) =>
    api.get<VisitorsTableResponse>('/visitors/analytics', {
      params: { type: 'visitors_table', page, limit, ...params },
    });
  try {
    return (await request(filters)).data;
  } catch (err) {
    // Backends without anonymous_id_search reject it: fall back to an exact anonymous_id match
    const { anonymous_id_search, ...rest } = filters;
    const status = (err as { response?: { status?: number } }).response?.status;
    if (status === 400 && anonymous_id_search !== undefined) {
      return (await request({ ...rest, anonymous_id: anonymous_id_search })).data;
    }
    throw err;
  }
};

export const fetchMessagesTable = async (
  page: number = 1,
  limit: number = 10,
  filters: FilterParams = {}
): Promise<MessagesTableResponse> => {
  const request = (params: FilterParams) =>
    api.get<MessagesTableResponse>('/visitors/analytics', {
      params: { type: 'visitor_messages_table', page, limit, ...params },
    });
  try {
    return (await request(filters)).data;
  } catch (err) {
    // Backends without from_search reject it: search the email when it looks like one, else the name
    const { from_search, ...rest } = filters;
    const status = (err as { response?: { status?: number } }).response?.status;
    if (status === 400 && from_search !== undefined) {
      const term = String(from_search);
      return (
        await request({ ...rest, ...(term.includes('@') ? { email_search: term } : { name_search: term }) })
      ).data;
    }
    throw err;
  }
};

export const fetchEmailsTable = async (
  page: number = 1,
  limit: number = 10,
  filters: FilterParams = {}
): Promise<EmailsTableResponse> => {
  const res = await api.get<EmailsTableResponse>('/visitors/analytics', {
    params: { type: 'visitor_emails_table', page, limit, ...filters },
  });
  return res.data;
};

// Visitor details: rows linked to a single visitor (by anonymous_id)
export interface VisitorUserItem {
  id: string;
  gender: string | null;
  dob: string | null;
  email_verified: boolean;
  two_factor_enabled: boolean;
  last_login_at: string | null;
  created_at: string;
}

export interface VisitorMessageItem {
  id: string;
  name: string;
  email: string;
  subject: string;
  phone: string | null;
  message: string;
  created_at: string;
}

export interface VisitorEmailItem {
  id: string;
  email: string;
  created_at: string;
}

export interface AssociationResponse<T> {
  details: T[];
}

const fetchAssociation = async <T>(
  type: 'users_association' | 'messages_association' | 'emails_association',
  anonymousId: string
): Promise<AssociationResponse<T>> => {
  const res = await api.get<AssociationResponse<T>>('/visitors/analytics', {
    params: { type, anonymous_id: anonymousId },
  });
  return res.data;
};

export const fetchVisitorUsers = (anonymousId: string) =>
  fetchAssociation<VisitorUserItem>('users_association', anonymousId);

export const fetchVisitorMessages = (anonymousId: string) =>
  fetchAssociation<VisitorMessageItem>('messages_association', anonymousId);

export const fetchVisitorEmails = (anonymousId: string) =>
  fetchAssociation<VisitorEmailItem>('emails_association', anonymousId);
