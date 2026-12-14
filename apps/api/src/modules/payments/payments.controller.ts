import { Body, Controller, Headers, Post, Inject } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { Public } from '../../common/auth';

@Controller('payments')
export class PaymentsController {
  constructor(@Inject(PaymentsService) private readonly paymentsService: PaymentsService) {}

  @Public()
  @Post('order')
  createOrder(@Body() body: { bookingId: string; bookingNumber: string; amountPaise: number; customer: { name: string; phone: string; email?: string } }) {
    return this.paymentsService.createOrder(body);
  }

  @Public()
  @Post('confirm')
  confirm(@Body() body: { orderId: string; paymentId: string; signature?: string }) {
    const result = this.paymentsService.confirmPayment(body);
    return { ok: result.ok, ...body, status: result.payment.status };
  }

  @Public()
  @Post('webhook/razorpay')
  webhook(@Body() body: any, @Headers('x-razorpay-signature') signature?: string) {
    // In production: verify signature and reconcile payment/booking idempotently.
    return { ok: true, received: true, hasSignature: Boolean(signature), event: body?.event || null };
  }
}
