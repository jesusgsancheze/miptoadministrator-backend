import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BaseCrudService } from '../common/base-crud.service';
import { Period, PeriodDocument } from '../schemas/period.schema';
import { Payment, PaymentDocument } from '../schemas/payment.schema';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

@Injectable()
export class PeriodsService extends BaseCrudService<PeriodDocument> {
  constructor(
    @InjectModel(Period.name) model: Model<PeriodDocument>,
    @InjectModel(Payment.name) private readonly paymentModel: Model<PaymentDocument>,
  ) {
    super(model);
  }

  /** Build the label. Inputs are coerced to numbers since form values
   *  arrive as strings (e.g. half = "1"). */
  private buildLabel(year: any, month: any, half: any) {
    const m = MONTHS[Number(month) - 1] || '?';
    return `${m} ${Number(year)} - ${Number(half) === 1 ? 'Start' : 'Mid'}`;
  }

  async create(dto: any): Promise<PeriodDocument> {
    return this.model.create({
      ...dto,
      label: this.buildLabel(dto.year, dto.month, dto.half),
    });
  }

  /** Recompute the label whenever a period is edited. */
  async update(id: string, dto: any): Promise<PeriodDocument> {
    const existing = await this.model.findById(id);
    if (!existing) throw new NotFoundException(`Period ${id} not found`);
    const year = dto.year ?? existing.year;
    const month = dto.month ?? existing.month;
    const half = dto.half ?? existing.half;
    const updated = await this.model.findByIdAndUpdate(
      id,
      { ...dto, label: this.buildLabel(year, month, half) },
      { new: true },
    );
    return updated as PeriodDocument;
  }

  /** The latest open period = "this moment's payment". */
  async current(): Promise<PeriodDocument> {
    const periods = await this.model
      .find()
      .sort({ year: -1, month: -1, half: -1 })
      .limit(1)
      .exec();
    return periods[0];
  }

  /**
   * Create a new period and clone the recurrent payments that belong to its
   * half-month from the most recent prior period (as not-yet-done copies).
   */
  async openPeriod(dto: any): Promise<{ period: PeriodDocument; clonedPayments: number }> {
    const period = await this.create(dto);

    const previous = await this.model
      .findOne({
        $or: [
          { year: { $lt: period.year } },
          { year: period.year, month: { $lt: period.month } },
          { year: period.year, month: period.month, half: { $lt: period.half } },
        ],
      })
      .sort({ year: -1, month: -1, half: -1 })
      .exec();

    let clonedPayments = 0;
    if (previous) {
      const recurrents = await this.paymentModel.find({
        period: previous._id,
        isRecurrent: true,
        $or: [{ recurrentHalf: String(period.half) }, { recurrentHalf: 'both' }],
      });
      for (const src of recurrents) {
        const clone: any = src.toObject();
        delete clone._id;
        delete clone.createdAt;
        delete clone.updatedAt;
        clone.period = period._id;
        clone.isDone = false;
        // Deductions are one-off: a recurrence starts clean at the gross amount.
        clone.deductions = [];
        clone.netAmount = clone.amount;
        await this.paymentModel.create(clone);
        clonedPayments += 1;
      }
    }
    return { period, clonedPayments };
  }
}
