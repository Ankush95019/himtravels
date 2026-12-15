import { describe, expect, it, vi } from 'vitest';
import { ForbiddenException } from '@nestjs/common';
import { BookingsService } from './bookings.service';

function serviceWithBooking(booking: any) {
  const service = Object.create(BookingsService.prototype) as any;
  service.getBookingRecord = vi.fn().mockResolvedValue(booking);
  return service as BookingsService;
}

const booking = {
  id: 'booking-private',
  customer: { phone: '+91 98765 43210', email: 'owner@example.com' },
};

describe('booking customer privacy checks', () => {
  it('allows the owner by normalized phone or matching email', async () => {
    const service = serviceWithBooking(booking);
    await expect(service.assertBookingAccess('booking-private', { phone: '9876543210' })).resolves.toBeUndefined();
    await expect(service.assertBookingAccess('booking-private', { email: 'OWNER@example.com' })).resolves.toBeUndefined();
  });

  it('rejects another customer even when they know a booking id', async () => {
    const service = serviceWithBooking(booking);
    await expect(service.assertBookingAccess('booking-private', { phone: '9876543211', email: 'other@example.com' }))
      .rejects.toBeInstanceOf(ForbiddenException);
    // A matching phone cannot override a conflicting email on accounts with both identifiers.
    await expect(service.assertBookingAccess('booking-private', { phone: '9876543210', email: 'other@example.com' }))
      .rejects.toBeInstanceOf(ForbiddenException);
  });

  it('allows authorized operations staff to access a booking', async () => {
    const service = serviceWithBooking(booking);
    await expect(service.assertBookingAccess('booking-private', { role: 'OPS' })).resolves.toBeUndefined();
  });

  it('requires a booking contact to match the signed-in customer', () => {
    const service = serviceWithBooking(booking);
    expect(() => service.assertCustomerIdentity({ phone: '9876543210' }, { phone: '+91 98765 43210', role: 'CUSTOMER' })).not.toThrow();
    expect(() => service.assertCustomerIdentity({ email: 'owner@example.com' }, { email: 'OWNER@example.com', role: 'CUSTOMER' })).not.toThrow();
    expect(() => service.assertCustomerIdentity({ phone: '9876543211' }, { phone: '9876543210', role: 'CUSTOMER' })).toThrow(ForbiddenException);
  });
});
