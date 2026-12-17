import { APIRequestContext, APIResponse } from '@playwright/test';

export interface TransferPayload {
  recipientName: string;
  recipientIban: string;
  transferType?: 'EXTERNAL' | 'INTERNAL';
  fromCurrency?: 'EUR' | 'USD';
  toCurrency?: 'EUR' | 'USD';
  amount: number;
  reference?: string;
}

export interface TransferRecord {
  id: string;
  recipientName: string;
  recipientIban: string;
  transferType: 'EXTERNAL' | 'INTERNAL';
  fromCurrency: 'EUR' | 'USD';
  toCurrency: 'EUR' | 'USD';
  amount: number;
  baseFee: number;
  fxFee: number;
  totalFee: number;
  totalDebited: number;
  fxRate: number;
  convertedAmount: number;
  reference: string;
  status: 'COMPLETED' | 'PENDING_REVIEW' | 'REJECTED';
}

export class FinFlowApi {
  constructor(private readonly request: APIRequestContext) {}

  async resetState(): Promise<void> {
    const res = await this.request.post('/api/test/reset');
    if (!res.ok()) {
      throw new Error(`Failed to reset SUT state: ${res.status()}`);
    }
  }

  async login(email: string, password: string): Promise<APIResponse> {
    return this.request.post('/api/auth/login', {
      data: { email, password },
    });
  }

  async loginAs(email: string, password: string): Promise<string> {
    const res = await this.login(email, password);
    if (!res.ok()) {
      throw new Error(`Login failed for ${email}: ${res.status()}`);
    }
    const body = await res.json();
    return body.token as string;
  }

  async getMe(token: string): Promise<APIResponse> {
    return this.request.get('/api/me', {
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  async getQuote(
    token: string,
    payload: Pick<TransferPayload, 'amount' | 'transferType' | 'fromCurrency' | 'toCurrency'>
  ): Promise<APIResponse> {
    return this.request.post('/api/transfers/quote', {
      headers: { Authorization: `Bearer ${token}` },
      data: payload,
    });
  }

  async createTransfer(
    token: string,
    payload: TransferPayload,
    idempotencyKey?: string
  ): Promise<APIResponse> {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${token}`,
    };
    if (idempotencyKey) {
      headers['Idempotency-Key'] = idempotencyKey;
    }
    return this.request.post('/api/transfers', {
      headers,
      data: payload,
    });
  }

  async listTransfers(token: string, params?: { status?: string; q?: string }): Promise<APIResponse> {
    return this.request.get('/api/transfers', {
      headers: { Authorization: `Bearer ${token}` },
      params,
    });
  }

  async reviewTransfer(
    token: string,
    transferId: string,
    decision: 'APPROVE' | 'REJECT',
    reason?: string
  ): Promise<APIResponse> {
    return this.request.post(`/api/transfers/${transferId}/review`, {
      headers: { Authorization: `Bearer ${token}` },
      data: { decision, reason },
    });
  }
}
