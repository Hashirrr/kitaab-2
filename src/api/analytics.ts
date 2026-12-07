import api from './client';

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
  page: number;
  limit: number;
}

export interface MessageItem {
  id: string;
  visitor_id: string;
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
  page: number;
  limit: number;
}

export interface EmailItem {
  id: string;
  visitor_id: string;
  email: string;
  created_at: string;
}

export interface EmailsTableResponse {
  rows: EmailItem[];
  total: number;
  page: number;
  limit: number;
}

export const fetchAnalyticsSummary = async (): Promise<AnalyticsSummaryResponse> => {
  const res = await api.get<AnalyticsSummaryResponse>('/visitors/analytics?type=summary');
  return res.data;
};

export const fetchVisitorsTable = async (
  page: number = 1,
  limit: number = 10
): Promise<VisitorsTableResponse> => {
  const res = await api.get<VisitorsTableResponse>(
    `/visitors/analytics?type=visitors_table&page=${page}&limit=${limit}`
  );
  return res.data;
};

export const fetchMessagesTable = async (
  page: number = 1,
  limit: number = 10
): Promise<MessagesTableResponse> => {
  const res = await api.get<MessagesTableResponse>(
    `/visitors/analytics?type=visitor_messages_table&page=${page}&limit=${limit}`
  );
  return res.data;
};

export const fetchEmailsTable = async (
  page: number = 1,
  limit: number = 10
): Promise<EmailsTableResponse> => {
  const res = await api.get<EmailsTableResponse>(
    `/visitors/analytics?type=visitor_emails_table&page=${page}&limit=${limit}`
  );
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
  anonymous_id: string;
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
