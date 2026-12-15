import { describe, it, expect } from 'vitest';
import { createHmac } from 'crypto';
import { verifyPaymentSignature, verifyWebhookSignature, verifyHmacSha256 } from './payments.service';

const SECRET = 'whsec_test_123';
const sign = (payload: string, secret = SECRET) => createHmac('sha256', secret).update(payload).digest('hex');

describe('Razorpay signatures', () => {
  it('accepts a valid payment signature', () => {
    const sig = sign('order_ABC|pay_XYZ');
    expect(verifyPaymentSignature('order_ABC', 'pay_XYZ', sig, SECRET)).toBe(true);
  });
  it('rejects tampered payment signature', () => {
    expect(verifyPaymentSignature('order_ABC', 'pay_XYZ', sign('order_ABC|pay_OTHER'), SECRET)).toBe(false);
    expect(verifyPaymentSignature('order_ABC', 'pay_XYZ', 'deadbeef', SECRET)).toBe(false);
  });
  it('accepts valid webhook signature over raw body', () => {
    const raw = '{"event":"payment.captured"}';
    expect(verifyWebhookSignature(raw, sign(raw), SECRET)).toBe(true);
  });
  it('rejects webhook signature for a different body/secret', () => {
    const raw = '{"event":"payment.captured"}';
    expect(verifyWebhookSignature(raw, sign('{"event":"refund.processed"}'), SECRET)).toBe(false);
    expect(verifyWebhookSignature(raw, sign(raw, 'wrong-secret'), SECRET)).toBe(false);
  });
  it('rejects empty signature/secret', () => {
    expect(verifyHmacSha256('x', '', SECRET)).toBe(false);
    expect(verifyHmacSha256('x', sign('x'), '')).toBe(false);
  });
});
