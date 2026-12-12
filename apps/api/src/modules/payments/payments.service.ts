import { Injectable, BadRequestException } from '@nestjs/common';
import { createHmac, randomUUID } from 'crypto';

export interface CreateOrderInput {
  bookingId: string;
  amountPaise: number;
  currency?: string;
  receipt?: string;
  notes?: Record<string, string>;
}

export interface PaymentRecord {
  id: string;
  bookingId: string;
  provider: 'razorpay' | 'mock';
  orderId: string;
  paymentId?: string;
  amountPaise: number;
  currency: string;
  status: 'CREATED' | 'CAPTURED' | 'FAILED';
  createdAt: string;
  capturedAt?: string;
}

@Injectable()
export class PaymentsService {
  private payments = new Map<string, PaymentRecord>();

  get isRazorpayConfigured() {
    return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
  }

  get publicKeyId() {
    return process.env.RAZORPAY_KEY_ID || 'rzp_test_demo';
  }

  async createOrder(input: CreateOrderInput) {
    if (input.amountPaise <= 0) throw new BadRequestException('Amount must be positive');

    if (this.isRazorpayConfigured) {
      // Real Razorpay order creation
      const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64');
      const res = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: input.amountPaise,
          currency: input.currency || 'INR',
          receipt: input.receipt || input.bookingId,
          notes: { bookingId: input.bookingId, ...(input.notes || {}) },
        }),
      });
      if (!res.ok) {
        const text = await res.text();
        throw new BadRequestException(`Razorpay order creation failed: ${text}`);
      }
      const order = await res.json() as any;
      const rec: PaymentRecord = {
        id: randomUUID(),
        bookingId: input.bookingId,
        provider: 'razorpay',
        orderId: order.id,
        amountPaise: input.amountPaise,
        currency: input.currency || 'INR',
        status: 'CREATED',
        createdAt: new Date().toISOString(),
      };
      this.payments.set(order.id, rec);
      return { ...rec, keyId: process.env.RAZORPAY_KEY_ID, mode: 'razorpay' as const };
    }

    // Mock order (dev/demo mode)
    const orderId = `order_demo_${randomUUID().slice(0, 12)}`;
    const rec: PaymentRecord = {
      id: randomUUID(),
      bookingId: input.bookingId,
      provider: 'mock',
      orderId,
      amountPaise: input.amountPaise,
      currency: input.currency || 'INR',
      status: 'CREATED',
      createdAt: new Date().toISOString(),
    };
    this.payments.set(orderId, rec);
    return { ...rec, keyId: 'rzp_test_demo', mode: 'mock' as const };
  }

  verifySignature(orderId: string, paymentId: string, signature: string): boolean {
    const secret = process.env.RAZORPAY_KEY_SECRET;
    if (!secret) return false;
    const expected = createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
    return expected === signature;
  }

  /**
   * Confirm payment. In mock mode, accepts without signature.
   * In Razorpay mode, verifies signature.
   */
  confirmPayment(params: { orderId: string; paymentId?: string; signature?: string }) {
    const rec = this.payments.get(params.orderId);
    if (!rec) throw new BadRequestException('Payment order not found');

    if (rec.status === 'CAPTURED') {
      return { ok: true, alreadyCaptured: true, payment: rec };
    }

    if (rec.provider === 'razorpay') {
      if (!params.paymentId || !params.signature) {
        throw new BadRequestException('paymentId and signature are required');
      }
      const valid = this.verifySignature(params.orderId, params.paymentId, params.signature);
      if (!valid) throw new BadRequestException('Invalid payment signature');
      rec.paymentId = params.paymentId;
    } else {
      // Mock mode: accept
      rec.paymentId = params.paymentId || `pay_demo_${randomUUID().slice(0, 12)}`;
    }

    rec.status = 'CAPTURED';
    rec.capturedAt = new Date().toISOString();
    return { ok: true, alreadyCaptured: false, payment: rec };
  }

  getByOrderId(orderId: string) {
    return this.payments.get(orderId) || null;
  }
}
