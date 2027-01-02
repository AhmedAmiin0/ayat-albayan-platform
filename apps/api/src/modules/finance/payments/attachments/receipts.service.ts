import type { SignedDownload, SignedUpload } from '@ab/shared';
import { RECEIPT_MAX_BYTES, type ReceiptUpload } from '@ab/money';
import { Injectable } from '@nestjs/common';
import { BUCKETS, isPathOf, receiptPath } from '@/common/storage/storage.paths';
import { StorageService } from '@/common/storage/storage.service';
import { badRequest, conflict, notFound } from '@/common/http/errors';
import { PaymentAttachmentsRepo } from './payment-attachments.repo';
import { PaymentsRepo, type PaymentSubscription } from '@/modules/finance/payments/payments.repo';

/**
 * Receipts in the private `receipts` bucket (R-PAY-01, R-MOB-02 camera): the client uploads to a
 * signed URL for receipts/{subscription_id}/{uuid}.{ext}, then registers the path on the payment.
 */
@Injectable()
export class ReceiptsService {
  constructor(
    private readonly payments: PaymentsRepo,
    private readonly storage: StorageService,
    private readonly files: PaymentAttachmentsRepo,
  ) {}

  /** P6 (404 subscription_not_found; 400 receipt_too_large over maxBytes = settings.upload_max_mb). */
  async uploadUrl(input: ReceiptUpload, maxBytes = RECEIPT_MAX_BYTES): Promise<SignedUpload> {
    if (input.size > maxBytes) throw badRequest('receipt_too_large');
    const sub = await this.subscription(input.subscriptionId);
    return this.storage.signedUpload({
      bucket: BUCKETS.receipts,
      path: receiptPath({ subscriptionId: sub.id, mime: input.mime }),
      file: { size: input.size, mime: input.mime },
    });
  }

  /** P7: signed for 1 h; 404 receipt_not_found when the payment has none. */
  async download(path: string | null): Promise<SignedDownload> {
    if (!path) throw notFound('receipt_not_found');
    return this.storage.signedDownload({ bucket: BUCKETS.receipts, path });
  }

  /**
   * A client-sent path must be this package's and already uploaded (docs/11 §3), else 400; 409
   * attachment_in_use when another payment already holds it (paymentId: the one being edited may).
   */
  async check(input: {
    subscriptionId: string;
    path: string;
    paymentId?: string | undefined;
  }): Promise<void> {
    const { path } = input;
    const ok =
      isPathOf(path, input.subscriptionId) &&
      (await this.storage.exists({ bucket: BUCKETS.receipts, path }));
    if (!ok) throw badRequest('receipt_path');
    const owners = await this.files.owners([path]);
    if (owners.some((o) => o.paymentId !== input.paymentId)) throw conflict('attachment_in_use', { path });
  }

  /** A receipt for a payment booked without one. */
  async addTo(payment: { id: string; subscription_id: string }, path: string): Promise<void> {
    const { id: paymentId, subscription_id: subscriptionId } = payment;
    await this.check({ subscriptionId, path, paymentId });
    await this.payments.update(paymentId, { receipt_path: path });
  }

  async subscription(id: string): Promise<PaymentSubscription> {
    const sub = await this.payments.subscription(id);
    if (!sub) throw notFound('subscription_not_found');
    return sub;
  }
}
