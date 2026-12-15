import { Body, Controller, Get, Param, Patch, Post, Query, Req, Inject, Delete, ForbiddenException, forwardRef } from '@nestjs/common';
import { PlatformService } from './platform.service';
import { BookingsService } from '../bookings/bookings.service';
import { Public, Roles } from '../../common/auth';
import { AuditService } from '../../common/audit';
import { tripOtpForBooking } from './platform.engine';

@Controller()
export class PlatformController {
  constructor(
    @Inject(PlatformService) private readonly svc: PlatformService,
    @Inject(AuditService) private readonly audit: AuditService,
    @Inject(forwardRef(() => BookingsService)) private readonly bookings: BookingsService,
  ) {}

  private assertSameCustomerPhone(phone: string, user: any) {
    if (user?.role === 'ADMIN' || user?.role === 'OPS') return;
    const clean = (value: string) => String(value || '').replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');
    if (!clean(phone) || clean(phone) !== clean(user?.phone || '')) {
      throw new ForbiddenException('This information is only available to the account owner.');
    }
  }

  // Road & weather board
  @Public() @Get('road-alerts') roadAlerts() { return this.svc.listRoadAlerts(); }
  @Roles('ADMIN', 'OPS') @Delete('road-alerts/:id') async deleteAlert(@Param('id') id: string, @Req() r: any) { const out = this.svc.deleteRoadAlert(id); this.audit.record({ actorId: r.user?.sub, actorPhone: r.user?.phone, actorRole: r.user?.role, action: 'ROAD_ALERT_DELETE', resourceType: 'road_alert', resourceId: id }); return out; }
  @Roles('ADMIN', 'OPS') @Post('road-alerts') async createAlert(@Body() b: any, @Req() r: any) { const out = this.svc.createRoadAlert(b); this.audit.record({ actorId: r.user?.sub, actorPhone: r.user?.phone, actorRole: r.user?.role, action: 'ROAD_ALERT_CREATE', resourceType: 'road_alert', resourceId: (out.data as any).id }); return out; }

  // Seat sharing + empty legs

  // Pricing helpers
  @Public() @Get('platform/cancellation-preview') cancellation(@Query('amountPaise') a: string, @Query('pickupAt') p: string, @Query('cancelledBy') c?: string) { return this.svc.cancellationPreview(Number(a || 0), p, c); }
  @Public() @Get('platform/compare') compare(@Query('distanceMeters') d: string, @Query('durationSeconds') du: string, @Query('cabPaise') c: string, @Query('passengers') p?: string) { return this.svc.compare(Number(d || 115000), Number(du || 14400), Number(c || 350000), p ? Number(p) : 2); }
  @Public() @Post('platform/coupons/validate') validateCoupon(@Body() b: any) { return this.svc.validateCoupon(b?.code, Number(b?.totalPaise || 0)); }
  @Public() @Get('coupons') coupons() { return this.svc.listCoupons(); }
  @Roles('ADMIN') @Delete('coupons/:code') async deleteCoupon(@Param('code') code: string, @Req() r: any) { const out = this.svc.deleteCoupon(code); this.audit.record({ actorId: r.user?.sub, actorPhone: r.user?.phone, actorRole: r.user?.role, action: 'COUPON_DELETE', resourceType: 'coupon', resourceId: code }); return out; }
  @Roles('ADMIN') @Post('coupons') async createCoupon(@Body() b: any, @Req() r: any) { const out = this.svc.createCoupon(b); this.audit.record({ actorId: r.user?.sub, actorPhone: r.user?.phone, actorRole: r.user?.role, action: 'COUPON_CREATE', resourceType: 'coupon', resourceId: b.code }); return out; }

  // Dispatch intelligence
  @Roles('ADMIN', 'OPS') @Post('platform/dispatch/suggestions') suggestions(@Body() b: any) { return this.svc.dispatchSuggestions(b?.drivers, b?.opts); }

  // Marketplace listings: customer browse is public, all mutations require the
  // corresponding authenticated account and are owner-scoped in the service.
  @Public() @Get('marketplace/rides') marketplaceRides() { return this.bookings.listMarketplaceRides(); }
  @Roles('DRIVER') @Get('driver/rides') driverRideOffers(@Req() r: any) { return this.bookings.listDriverRideOffers(r.user.sub); }
  @Roles('DRIVER') @Post('driver/rides') createDriverRideOffer(@Body() b: any, @Req() r: any) { return this.bookings.createDriverRideOffer(r.user.sub, b || {}); }
  @Roles('DRIVER') @Patch('driver/rides/:id') updateDriverRideOffer(@Param('id') id: string, @Body() b: any, @Req() r: any) { return this.bookings.updateDriverRideOffer(r.user.sub, id, b || {}); }
  @Roles('DRIVER') @Delete('driver/rides/:id') withdrawDriverRideOffer(@Param('id') id: string, @Req() r: any) { return this.bookings.withdrawDriverRideOffer(r.user.sub, id); }
  @Roles('CUSTOMER') @Post('marketplace/rides/:id/book') bookMarketplaceRide(@Param('id') id: string, @Body() b: any, @Req() r: any) { return this.bookings.bookMarketplaceRide(r.user.sub, id, Number(b?.seats || 1)); }
  @Roles('CUSTOMER') @Get('customer/rides') customerRideBookings(@Req() r: any) { return this.bookings.listCustomerRideBookings(r.user.sub); }
  @Roles('CUSTOMER') @Post('customer/rides/:id/cancel') cancelCustomerRideBooking(@Param('id') id: string, @Req() r: any) { return this.bookings.cancelCustomerRideBooking(r.user.sub, id); }

  // Verified driver accounts can only see bookings assigned to their own profile.
  @Roles('DRIVER') @Get('driver/trips') driverTrips(@Req() r: any) { return this.bookings.listDriverBookings(r.user.sub); }
  @Roles('DRIVER') @Post('driver/trips/:bookingId/accept') async acceptDriverTrip(@Param('bookingId') id: string, @Req() r: any) {
    const out = await this.bookings.acceptDriverBooking(r.user.sub, id);
    this.audit.record({ actorId: r.user?.sub, actorPhone: r.user?.phone, actorRole: r.user?.role, action: 'DRIVER_ACCEPT_TRIP', resourceType: 'booking', resourceId: id });
    return out;
  }

  // Live trips
  @Get('trips/:bookingId') async trip(@Param('bookingId') id: string, @Req() r: any) { await this.bookings.assertBookingAccess(id, r.user); return this.svc.getTrip(id); }
  @Post('trips/:bookingId/ping') async ping(@Param('bookingId') id: string, @Body() b: any, @Req() r: any) { await this.bookings.assertBookingAccess(id, r.user); return this.svc.addPing(id, b); }
  @Post('trips/:bookingId/sos') async sos(@Param('bookingId') id: string, @Body() b: any, @Req() r: any) { await this.bookings.assertBookingAccess(id, r.user); return this.svc.sos(id, b); }
  @Post('trips/:bookingId/verify-otp') async verifyOtp(@Param('bookingId') id: string, @Body() b: any, @Req() r: any) { await this.bookings.assertBookingAccess(id, r.user); return this.svc.verifyTripOtp(id, b?.kind === 'END' ? 'END' : 'START', b?.otp || ''); }
  @Get('trips/:bookingId/otps') async otps(@Param('bookingId') id: string, @Req() r: any) { await this.bookings.assertBookingAccess(id, r.user); return { data: { startOtp: tripOtpForBooking(id, 'START'), endOtp: tripOtpForBooking(id, 'END') } }; }

  // Reviews (verified trips only)
  @Public() @Get('reviews') reviews() { return this.svc.listReviews(); }
  @Public() @Post('reviews') createReview(@Body() b: any) { return this.svc.createReview(b); }

  // Support tickets / lost & found / callback
  @Public() @Post('support/tickets') createTicket(@Body() b: any) { return this.svc.createTicket(b); }
  @Roles('ADMIN', 'OPS') @Get('support/tickets') tickets() { return this.svc.listTickets(); }
  @Roles('ADMIN', 'OPS') @Patch('support/tickets/:id') async updateTicket(@Param('id') id: string, @Body() b: any, @Req() r: any) { const out = this.svc.updateTicket(id, b); this.audit.record({ actorId: r.user?.sub, actorPhone: r.user?.phone, actorRole: r.user?.role, action: 'TICKET_UPDATE', resourceType: 'support_ticket', resourceId: id, meta: b }); return out; }

  // Wallet + payouts
  @Get('wallet/:phone') wallet(@Param('phone') p: string, @Req() r: any) { this.assertSameCustomerPhone(p, r.user); return this.svc.getWallet(p); }
  @Roles('ADMIN', 'OPS') @Post('wallet/credit') credit(@Body() b: any) { return this.svc.creditWallet(b?.phone, Number(b?.amountPaise || 0), b?.reason || 'adjustment'); }
  @Roles('ADMIN', 'OPS') @Get('payouts') payouts() { return this.svc.listPayouts(); }

  // Driver KYC / onboarding documents
  @Roles('ADMIN', 'OPS') @Get('driver/kyc/:driverId') driverKyc(@Param('driverId') id: string) { return this.svc.getDriverKyc(id); }
  @Roles('ADMIN', 'OPS') @Post('driver/kyc/:driverId/documents') async submitKyc(@Param('driverId') id: string, @Body() b: any, @Req() r: any) { const out = this.svc.submitDriverKyc(id, b); this.audit.record({ actorId: r.user?.sub, actorPhone: r.user?.phone, actorRole: r.user?.role, action: 'DRIVER_KYC_SUBMIT', resourceType: 'driver_kyc', resourceId: id, meta: { docType: b?.docType } }); return out; }
  @Roles('ADMIN', 'OPS') @Get('admin/driver-kyc') adminKycList() { return this.svc.listDriverKyc(); }
  @Roles('ADMIN', 'OPS') @Patch('admin/driver-kyc/:driverId/:docType') async reviewKyc(@Param('driverId') id: string, @Param('docType') docType: string, @Body() b: any, @Req() r: any) { const out = this.svc.reviewDriverKyc(id, docType, b); this.audit.record({ actorId: r.user?.sub, actorPhone: r.user?.phone, actorRole: r.user?.role, action: 'DRIVER_KYC_REVIEW', resourceType: 'driver_kyc', resourceId: `${id}:${docType}`, meta: b }); return out; }

  // Referrals (Phase 4 growth)
  @Post('referrals/code') referralCode(@Body() b: any, @Req() r: any) { this.assertSameCustomerPhone(b?.phone, r.user); return this.svc.getReferralCode(b?.phone); }
  @Post('referrals/apply') applyReferral(@Body() b: any, @Req() r: any) { this.assertSameCustomerPhone(b?.phone, r.user); return this.svc.applyReferral(b?.phone, b?.code); }
  @Get('referrals/:phone') referralStats(@Param('phone') p: string, @Req() r: any) { this.assertSameCustomerPhone(p, r.user); return this.svc.getReferralStats(p); }
  @Roles('ADMIN', 'OPS') @Get('admin/referrals') adminReferrals() { return this.svc.listReferrals(); }
}
