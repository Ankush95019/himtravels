import { Body, Controller, Get, Headers, Post, Req, BadRequestException, Inject } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { Public } from '../../common/auth';

@Controller('payments')
export class PaymentsController {
  constructor(@Inject(PaymentsService) private readonly paymentsService: PaymentsService) {}

  @Public()
  @Get('config')
  config() {
    return { onlineEnabled: this.paymentsService.isRazorpayConfigured, mode: this.paymentsService.isRazorpayConfigured ? 'razorpay' : 'mock' };
  }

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
  webhook(@Body() body: any, @Headers('x-razorpay-signature') signature: string | undefined, @Req() req: any) {
    // Razorpay signs the RAW body. Prefer req.rawBody when available (main.ts can enable it);
    // fall back to re-serialised JSON (exact for Razorpay's canonical payloads in tests/dev).
    const raw: string = typeof req?.rawBody === 'string' ? req.rawBody : JSON.stringify(body || {});
    if (!this.paymentsService.verifyWebhook(raw, signature || '')) {
      throw new BadRequestException('Invalid webhook signature');
    }
    const result: any = this.paymentsService.handleWebhook(body?.event || '', body);
    return { ok: true, received: true, event: body?.event || null, alreadyCaptured: result?.alreadyCaptured ?? null, paymentStatus: result?.payment?.status ?? null };
  }
}
