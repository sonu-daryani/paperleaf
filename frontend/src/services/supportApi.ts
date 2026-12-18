import { requestHandler } from '../utils/requestHandler';

export type DisputeCategory =
  | 'billing'
  | 'delivery'
  | 'stock'
  | 'requisition'
  | 'account'
  | 'other';

export interface DisputeCreatePayload {
  subject: string;
  category: DisputeCategory;
  referenceNumber?: string;
  description: string;
}

export interface DisputeCreateResponse {
  id: string;
  message: string;
}

export const supportApi = {
  async submitDispute(payload: DisputeCreatePayload): Promise<DisputeCreateResponse> {
    return requestHandler.post<DisputeCreateResponse>('/api/v1/support/disputes', {
      subject: payload.subject,
      category: payload.category,
      reference_number: payload.referenceNumber || null,
      description: payload.description,
    });
  },
};
