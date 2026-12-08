import { NextResponse } from 'next/server';
import { csvDb } from '@/lib/db';
import { PaymentStatus } from '@/lib/types';
import { verifyRazorpayWebhookSignature } from '@/lib/security/razorpay';
import { recordAuditEvent } from '@/lib/security/audit';

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get('x-razorpay-signature');

  if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: 'Invalid Razorpay signature' }, { status: 401 });
  }

  const event = JSON.parse(rawBody) as {
    event?: string;
    payload?: {
      payment?: {
        entity?: {
          id?: string;
          order_id?: string;
          amount?: number;
          status?: string;
        };
      };
    };
  };

  if (event.event === 'payment.captured') {
    const payment = event.payload?.payment?.entity;
    if (payment?.order_id && payment?.id) {
      const reg = await csvDb.registrations.findByRazorpayOrderId(payment.order_id);
      if (reg) {
        await csvDb.registrations.update(reg.id, {
          paymentStatus: PaymentStatus.PAID,
          razorpayPaymentId: payment.id,
        });
        await csvDb.transactions.create({
          registrationId: reg.id,
          userId: reg.userId,
          type: 'PAYMENT',
          amountPaise: payment.amount ?? reg.amountPaise,
          currency: 'INR',
          status: 'COMPLETED',
          razorpayOrderId: payment.order_id,
          razorpayPaymentId: payment.id,
          notes: null,
        });

        await recordAuditEvent({
          action: 'RAZORPAY_PAYMENT_CAPTURED',
          targetType: 'Registration',
          targetId: reg.id,
          details: { orderId: payment.order_id, paymentId: payment.id },
        }).catch(() => {});
      }
    }
  }

  return NextResponse.json({ received: true });
}
