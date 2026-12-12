import { Injectable, Logger } from '@nestjs/common';

export type NotificationEvent =
  | 'BOOKING_CONFIRMED'
  | 'DRIVER_ASSIGNED'
  | 'BOOKING_CANCELLED'
  | 'TRIP_STARTED'
  | 'TRIP_COMPLETED';

interface NotifyPayload {
  phone?: string;
  email?: string;
  bookingNumber?: string;
  data?: Record<string, any>;
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  async notify(event: NotificationEvent, payload: NotifyPayload) {
    const msg91Key = process.env.MSG91_AUTH_KEY;
    const msg91TemplateId = process.env.MSG91_TEMPLATE_ID;
    const msg91SenderId = process.env.MSG91_SENDER_ID || 'GIRCAB';
    const whatsappEnabled = process.env.WHATSAPP_ENABLED === 'true';

    const summary = { event, booking: payload.bookingNumber || '-', phone: payload.phone || '-', email: payload.email || '-' };

    // SMS/OTP provider (MSG91) - real send when configured
    if (msg91Key && msg91TemplateId && payload.phone) {
      try {
        const body = {
          template_id: msg91TemplateId,
          short_url: '0',
          recipients: [
            {
              mobiles: payload.phone.replace(/^\+/, ''),
              booking: payload.bookingNumber || '',
              status: event,
              ...(payload.data || {}),
            },
          ],
        };
        const res = await fetch('https://control.msg91.com/api/v5/flow/', {
          method: 'POST',
          headers: { authkey: msg91Key, 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        const text = await res.text();
        this.logger.log(`[NOTIFY][${event}] MSG91 status=${res.status} body=${text.slice(0, 200)}`);
        return { ok: res.ok, event, channel: 'MSG91', providerStatus: res.status };
      } catch (e: any) {
        this.logger.warn(`[NOTIFY][${event}] MSG91 failed: ${e?.message || e}`);
        // fall through to console fallback
      }
    }

    // WhatsApp placeholder (provider integration point)
    if (whatsappEnabled && payload.phone) {
      this.logger.log(`[NOTIFY][${event}] WHATSAPP (stub) to=${payload.phone} booking=${payload.bookingNumber}`);
      // Integrate Gupshup/Interakt/Meta WABA here.
    }

    // Dev fallback
    this.logger.log(`[NOTIFY][${event}] channel=DEV-CONSOLE booking=${summary.booking} phone=${summary.phone} email=${summary.email}`);
    if (payload.data) this.logger.debug(`[NOTIFY][${event}] data=${JSON.stringify(payload.data)}`);
    return { ok: true, event, channel: 'DEV-CONSOLE', queuedAt: new Date().toISOString() };
  }
}
