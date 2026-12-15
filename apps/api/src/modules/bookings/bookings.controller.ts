import { Body, Controller, Get, Param, Post, Req, Inject } from '@nestjs/common';
import { BookingsService, type CreateBookingDto } from './bookings.service';
import { Public, Roles } from '../../common/auth';
import { AuditService } from '../../common/audit';
import type { BookingAction, ActorType } from './booking-state.machine';

@Controller('bookings')
export class BookingsController {
  constructor(
    @Inject(BookingsService) private readonly bookingsService: BookingsService,
    @Inject(AuditService) private readonly audit: AuditService,
  ) {}

  @Post()
  create(@Body() body: CreateBookingDto, @Req() req: any) {
    this.bookingsService.assertCustomerIdentity(body.customer, req.user);
    return this.bookingsService.create(body);
  }

  @Roles('ADMIN', 'OPS')
  @Get()
  list() {
    return this.bookingsService.list();
  }

  @Roles('ADMIN', 'OPS')
  @Get('drivers')
  drivers() {
    return this.bookingsService.listDrivers();
  }

  @Get('mine')
  async mine(@Req() req: any) {
    return this.bookingsService.listOwnBookings({ phone: req.user?.phone, email: req.user?.email });
  }

  @Get(':id')
  async get(@Param('id') id: string, @Req() req: any) {
    await this.bookingsService.assertBookingAccess(id, req.user);
    return this.bookingsService.findOne(id);
  }

  @Get(':id/invoice')
  async invoice(@Param('id') id: string, @Req() req: any) {
    await this.bookingsService.assertBookingAccess(id, req.user);
    return this.bookingsService.getInvoice(id);
  }

  @Post(':id/create-payment')
  async createPayment(@Param('id') id: string, @Req() req: any) {
    await this.bookingsService.assertBookingAccess(id, req.user);
    return this.bookingsService.createPaymentForBooking(id);
  }

  @Post(':id/confirm-payment')
  async confirmPayment(@Param('id') id: string, @Body() body: { orderId: string; paymentId: string; signature?: string; method?: string }, @Req() req: any) {
    await this.bookingsService.assertBookingAccess(id, req.user);
    return this.bookingsService.confirmPayment(id, body);
  }

  @Roles('ADMIN', 'OPS')
  @Post(':id/confirm-cash')
  async confirmCash(@Param('id') id: string, @Req() req: any) {
    const result = await this.bookingsService.confirmCash(id);
    this.audit.record({ actorId: req.user?.sub || null, actorPhone: req.user?.phone || null, actorRole: req.user?.role || null, action: 'BOOKING_CONFIRM_CASH', resourceType: 'booking', resourceId: id });
    return result;
  }

  @Roles('ADMIN', 'OPS')
  @Post(':id/assign-driver')
  async assignDriver(@Param('id') id: string, @Body() body: { driverId: string; actorId?: string }, @Req() req: any) {
    const result = await this.bookingsService.assignDriver(id, body.driverId, body.actorId || req.user?.sub || null);
    this.audit.record({ actorId: req.user?.sub || null, actorPhone: req.user?.phone || null, actorRole: req.user?.role || null, action: 'BOOKING_ASSIGN_DRIVER', resourceType: 'booking', resourceId: id, meta: { driverId: body.driverId } });
    return result;
  }

  @Post(':id/confirm-pay-driver')
  async confirmPayDriver(@Param('id') id: string, @Req() req: any) {
    await this.bookingsService.assertBookingAccess(id, req.user);
    // Pay-to-driver bookings skip online payment; the customer confirms
    // the booking here and pays the driver at trip end (UPI/cash).
    return this.bookingsService.confirmCash(id);
  }

  @Post(':id/cancel')
  async cancelOwn(@Param('id') id: string, @Body() b: any, @Req() req: any) {
    const result = await this.bookingsService.cancelOwnBooking(
      id,
      { sub: req.user?.sub, phone: req.user?.phone, email: req.user?.email },
      b?.reason,
    );
    this.audit.record({ actorId: req.user?.sub || null, actorPhone: req.user?.phone || null, actorRole: req.user?.role || null, action: 'BOOKING_CANCELLED_BY_CUSTOMER', resourceType: 'booking', resourceId: id, meta: { reason: b?.reason } });
    return result;
  }

  @Roles('ADMIN', 'OPS')
  @Post(':id/transition')
  async transition(
    @Param('id') id: string,
    @Body() body: { action: BookingAction; actorType: ActorType; actorId?: string; reason?: string },
    @Req() req: any,
  ) {
    const result = await this.bookingsService.transitionStatus(id, body.action, body.actorType, body.actorId || req.user?.sub || null, body.reason);
    this.audit.record({ actorId: req.user?.sub || null, actorPhone: req.user?.phone || null, actorRole: req.user?.role || null, action: `BOOKING_${body.action}`, resourceType: 'booking', resourceId: id, meta: { reason: body.reason, actorType: body.actorType } });
    return result;
  }
}
