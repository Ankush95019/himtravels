import { describe, expect, it, vi } from 'vitest';
import { ForbiddenException } from '@nestjs/common';
import { BookingsService } from './bookings.service';

function createService(client: any) {
  const service = Object.create(BookingsService.prototype) as any;
  service.prisma = { enabled: true, client };
  return service as BookingsService;
}

describe('driver marketplace authorization and booking consequences', () => {
  it('requires an active, verified driver profile before publishing', async () => {
    const client = { driver: { findUnique: vi.fn().mockResolvedValue({ id: 'driver-1', isActive: false, isVerified: true, user: { isActive: true } }) } };
    const service = createService(client);
    await expect((service as any).createDriverRideOffer('user-1', {})).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('books seats for the authenticated customer id and commits a seat decrement', async () => {
    const offer = { id: 'offer-1', seatsAvailable: 3, isPublished: true, departureAt: new Date(Date.now() + 86400000) };
    const updateMany = vi.fn().mockResolvedValue({ count: 1 });
    const create = vi.fn().mockImplementation(async ({ data }: any) => ({ id: 'booking-1', ...data }));
    const tx = {
      driverRideOffer: { findFirst: vi.fn().mockResolvedValue(offer), updateMany },
      driverRideBooking: { create },
    };
    const client = { $transaction: (callback: any) => callback(tx) };
    const service = createService(client);
    await service.bookMarketplaceRide('authenticated-customer-id', 'offer-1', 2);
    expect(updateMany).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ id: 'offer-1', seatsAvailable: { gte: 2 } }) }));
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ data: { offerId: 'offer-1', customerId: 'authenticated-customer-id', seats: 2 } }));
  });

  it('refuses withdrawal when confirmed customer bookings exist and explains the impact', async () => {
    const client = {
      driver: { findUnique: vi.fn().mockResolvedValue({ id: 'driver-1', isActive: true, isVerified: true, user: { isActive: true } }) },
      driverRideOffer: { findFirst: vi.fn().mockResolvedValue({ id: 'offer-1', driverId: 'driver-1', isPublished: true }), updateMany: vi.fn().mockResolvedValue({ count: 0 }) },
      driverRideBooking: { count: vi.fn().mockResolvedValue(2) },
    };
    const service = createService(client);
    await expect(service.withdrawDriverRideOffer('driver-user', 'offer-1')).rejects.toThrow(/2 confirmed customer booking/);
  });

  it('rejects bookings when no durable database is connected rather than creating fake reservations', async () => {
    const service = createService({});
    (service as any).prisma.enabled = false;
    await expect(service.bookMarketplaceRide('customer-1', 'offer-1', 1)).rejects.toThrow(/temporarily unavailable/);
  });
});
