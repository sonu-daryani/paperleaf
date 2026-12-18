import { requestHandler } from '../utils/requestHandler';

export type AnalyticsRange = '7d' | '30d' | '90d' | '1y';

export interface Kpi {
  value: number;
  previous: number;
}

export interface TrendPoint {
  date: string;
  requisitions: number;
  completed: number;
  value: number;
  received: number;
  awaiting: number;
}

export interface AnalyticsOverview {
  range: AnalyticsRange;
  bucket: 'day' | 'week' | 'month';
  scope: 'hq' | 'subcentre' | 'branch';
  from: string;
  to: string;
  kpis: {
    requisitions: Kpi;
    completed: Kpi;
    pending: Kpi;
    orderValue: Kpi;
    completionRate: Kpi;
    avgFulfilmentHours: Kpi;
    paymentsReceived: Kpi;
    paymentsAwaiting: Kpi;
  };
  trend: TrendPoint[];
  statusBreakdown: { status: string; count: number }[];
  flowBreakdown: { flow: string; count: number; value: number }[];
  topProducts: { productId: number; code: string; name: string; quantity: number; value: number }[];
  categoryMix: { category: string; value: number }[];
  lowStock: { productId: number; code: string; name: string; quantity: number }[];
  recent: { id: number; reference?: string; invoiceNum?: string; flow: string; status: string; value: number; createdAt: string }[];
}

export const analyticsApi = {
  overview(range: AnalyticsRange): Promise<AnalyticsOverview> {
    return requestHandler.get<AnalyticsOverview>(`/api/v1/analytics/overview?range=${range}`);
  },
};
