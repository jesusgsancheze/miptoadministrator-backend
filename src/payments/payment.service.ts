import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { BaseCrudService } from '../common/base-crud.service';
import { Payment, PaymentDocument } from '../schemas/payment.schema';

const ID_FIELDS = ['period', 'account', 'paymentType', 'payee', 'project', 'personalCategory'];
/** Defensively cast any string ObjectIds to real ObjectIds. Some Mongoose
 *  update paths skip casting; doing it here makes the stored type consistent. */
function castIds(doc: any) {
  for (const f of ID_FIELDS) {
    const v = doc?.[f];
    if (typeof v === 'string' && Types.ObjectId.isValid(v)) {
      doc[f] = new Types.ObjectId(v);
    }
  }
  return doc;
}

@Injectable()
export class PaymentService extends BaseCrudService<PaymentDocument> {
  constructor(@InjectModel(Payment.name) model: Model<PaymentDocument>) {
    super(model, ['period', 'account', 'paymentType', 'payee', 'project', 'personalCategory']);
  }

  /** Translate the frontend's single `recurrence` field
   *  ('none' | '1' | '2' | 'both') into the stored isRecurrent + recurrentHalf. */
  private applyRecurrence(dto: any) {
    if (dto?.recurrence !== undefined) {
      if (!dto.recurrence || dto.recurrence === 'none') {
        dto.isRecurrent = false;
        dto.recurrentHalf = 'both';
      } else {
        dto.isRecurrent = true;
        dto.recurrentHalf = dto.recurrence;
      }
      delete dto.recurrence;
    }
    return dto;
  }

  /** netAmount = amount - sum(deductions). */
  private computeNet(dto: any, existing?: any): number {
    const amount = dto.amount ?? existing?.amount ?? 0;
    const deductions = dto.deductions ?? existing?.deductions ?? [];
    const totalDeductions = deductions.reduce(
      (s: number, d: any) => s + (Number(d?.amount) || 0),
      0,
    );
    return Number(amount) - totalDeductions;
  }

  /** Sum of installments paid so far. */
  private computePaid(partials: any[]): number {
    return (partials || []).reduce((s: number, p: any) => s + (Number(p?.amount) || 0), 0);
  }

  /** Apply derived fields (netAmount, paidAmount) and keep isDone in sync.
   *  - If installments cover netAmount, isDone is auto-set to true.
   *  - If isDone is true, paidAmount is saturated to netAmount so the
   *    "remaining" view always reads 0 for a paid record. */
  private applyDerived(doc: any, existing?: any) {
    const netAmount = this.computeNet(doc, existing);
    const partials = doc.partialPayments ?? existing?.partialPayments ?? [];
    const partialsPaid = this.computePaid(partials);
    const out: any = { ...doc, netAmount };
    let isDone = doc.isDone ?? existing?.isDone ?? false;
    if (partialsPaid > 0 && partialsPaid + 1e-9 >= netAmount) isDone = true;
    out.isDone = isDone;
    out.paidAmount = isDone ? Math.max(partialsPaid, netAmount) : partialsPaid;
    return out;
  }

  async create(dto: any): Promise<PaymentDocument> {
    dto = this.applyRecurrence(castIds(dto));
    return this.model.create(this.applyDerived(dto));
  }

  async update(id: string, dto: any): Promise<PaymentDocument> {
    const existing = await this.model.findById(id);
    if (!existing) throw new NotFoundException(`Resource ${id} not found`);
    dto = this.applyRecurrence(castIds(dto));
    const doc = await this.model.findByIdAndUpdate(
      id,
      this.applyDerived(dto, existing),
      { new: true },
    );
    return doc as PaymentDocument;
  }

  /** Add one installment (partial payment) to a payment. */
  async addPartial(
    id: string,
    dto: { amount: number; date?: string | Date; account?: string; note?: string },
  ): Promise<PaymentDocument> {
    const doc = await this.model.findById(id);
    if (!doc) throw new NotFoundException(`Resource ${id} not found`);
    const amount = Number(dto?.amount);
    if (!amount || amount <= 0) throw new BadRequestException('Amount must be > 0');
    doc.partialPayments.push({
      amount,
      date: dto.date ? new Date(dto.date) : new Date(),
      account: (dto.account as any) || undefined,
      note: dto.note,
    } as any);
    const partialsPaid = this.computePaid(doc.partialPayments);
    const net = doc.netAmount ?? doc.amount ?? 0;
    if (partialsPaid + 1e-9 >= net) doc.isDone = true;
    doc.paidAmount = doc.isDone ? Math.max(partialsPaid, net) : partialsPaid;
    await doc.save();
    return doc;
  }

  /** Remove one installment by its position in the array. */
  async removePartial(id: string, index: number): Promise<PaymentDocument> {
    const doc = await this.model.findById(id);
    if (!doc) throw new NotFoundException(`Resource ${id} not found`);
    if (index < 0 || index >= doc.partialPayments.length) {
      throw new BadRequestException('Partial index out of range');
    }
    doc.partialPayments.splice(index, 1);
    const partialsPaid = this.computePaid(doc.partialPayments);
    const net = doc.netAmount ?? doc.amount ?? 0;
    if (partialsPaid + 1e-9 < net) doc.isDone = false;
    doc.paidAmount = doc.isDone ? Math.max(partialsPaid, net) : partialsPaid;
    await doc.save();
    return doc;
  }

  /** Toggle the done / paid flag and keep paidAmount in sync. */
  async toggleDone(id: string): Promise<PaymentDocument> {
    const doc = await this.model.findById(id);
    if (!doc) throw new NotFoundException(`Resource ${id} not found`);
    doc.isDone = !doc.isDone;
    const partialsPaid = this.computePaid(doc.partialPayments);
    const net = doc.netAmount ?? doc.amount ?? 0;
    doc.paidAmount = doc.isDone ? Math.max(partialsPaid, net) : partialsPaid;
    await doc.save();
    return doc;
  }

  /** Set isDone for many payments at once, syncing paidAmount on each. */
  async bulkSetDone(ids: string[], isDone: boolean) {
    if (!Array.isArray(ids) || ids.length === 0) return { modified: 0 };
    const docs = await this.model.find({ _id: { $in: ids } });
    for (const doc of docs) {
      doc.isDone = isDone;
      const partialsPaid = this.computePaid(doc.partialPayments);
      const net = doc.netAmount ?? doc.amount ?? 0;
      doc.paidAmount = isDone ? Math.max(partialsPaid, net) : partialsPaid;
      await doc.save();
    }
    return { modified: docs.length };
  }

  /** Delete many payments at once. */
  async bulkRemove(ids: string[]) {
    if (!Array.isArray(ids) || ids.length === 0) return { deleted: 0 };
    const result: any = await this.model.deleteMany({ _id: { $in: ids } });
    return { deleted: result.deletedCount ?? 0 };
  }
}
