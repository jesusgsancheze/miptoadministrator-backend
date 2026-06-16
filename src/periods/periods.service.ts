import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BaseCrudService } from '../common/base-crud.service';
import { Period, PeriodDocument } from '../schemas/period.schema';
import { Payment, PaymentDocument } from '../schemas/payment.schema';
import { Income, IncomeDocument } from '../schemas/income.schema';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

@Injectable()
export class PeriodsService extends BaseCrudService<PeriodDocument> {
  constructor(
    @InjectModel(Period.name) model: Model<PeriodDocument>,
    @InjectModel(Payment.name) private readonly paymentModel: Model<PaymentDocument>,
    @InjectModel(Income.name) private readonly incomeModel: Model<IncomeDocument>,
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
   * Create (or reuse) a period and clone matching recurrent payments forward.
   *
   * Strategy: walk every prior period, gather all recurrent payments whose
   * `recurrentHalf` matches this period's half (or `both`), then dedupe by a
   * "logical template" key (concept + person + project + account + paymentType
   * + recurrentHalf). Sorting priors most-recent-first means the dedup keeps
   * the latest version of each template, so any rename or amount change made
   * later propagates forward.
   */
  async openPeriod(dto: any): Promise<{ period: PeriodDocument; clonedPayments: number; clonedIncomes: number; reusedExisting: boolean }> {
    let period: PeriodDocument;
    let reusedExisting = false;
    try {
      period = await this.create(dto);
    } catch (err: any) {
      if (err?.code === 11000) {
        const found = await this.model.findOne({
          year: Number(dto.year), month: Number(dto.month), half: Number(dto.half),
        });
        if (!found) throw err;
        period = found;
        reusedExisting = true;
      } else {
        throw err;
      }
    }

    const priors = await this.model
      .find({
        _id: { $ne: period._id },
        $or: [
          { year: { $lt: period.year } },
          { year: period.year, month: { $lt: period.month } },
          { year: period.year, month: period.month, half: { $lt: period.half } },
        ],
      })
      .sort({ year: -1, month: -1, half: -1 })
      .exec();

    // Collect candidates from ALL priors, most-recent first.
    // Some legacy records store `period` as a string instead of an ObjectId,
    // so match both forms with $in to be robust.
    const periodIdMatch = (id: any) => ({ $in: [id, String(id)] });
    const candidates: PaymentDocument[] = [];
    for (const prior of priors) {
      const matches = await this.paymentModel.find({
        period: periodIdMatch(prior._id),
        isRecurrent: true,
        recurrentHalf: { $in: [String(period.half), 'both'] },
      });
      candidates.push(...matches);
    }

    // Dedupe by a logical-template key so each recurring payment clones once.
    const keyOf = (p: any) =>
      [
        (p.concept || '').trim().toLowerCase(),
        String(p.payee || ''),
        String(p.project || ''),
        String(p.personalCategory || ''),
        String(p.paymentType || ''),
        String(p.account || ''),
        String(p.recurrentHalf || ''),
      ].join('|');
    const seen = new Set<string>();
    const toClone: PaymentDocument[] = [];
    for (const c of candidates) {
      const k = keyOf(c);
      if (seen.has(k)) continue;
      seen.add(k);
      toClone.push(c);
    }

    // Skip templates that already exist in this period (avoids dupes on re-runs).
    const existingHere = await this.paymentModel.find({
      period: periodIdMatch(period._id),
    });
    const existingKeys = new Set(existingHere.map(keyOf));

    let clonedPayments = 0;
    for (const src of toClone) {
      if (existingKeys.has(keyOf(src))) continue;
      const clone: any = src.toObject();
      delete clone._id;
      delete clone.createdAt;
      delete clone.updatedAt;
      clone.period = period._id;
      clone.isDone = false;
      // A recurrence always starts clean - deductions and partial payments
      // are per-period and the net resets to the gross.
      clone.deductions = [];
      clone.partialPayments = [];
      clone.paidAmount = 0;
      clone.netAmount = clone.amount;
      await this.paymentModel.create(clone);
      clonedPayments += 1;
    }

    const clonedIncomes = await this.cloneRecurrentIncomes(period, priors, periodIdMatch);

    return { period, clonedPayments, clonedIncomes, reusedExisting };
  }

  /**
   * Clone recurrent incomes forward, mirroring the payment logic: gather
   * recurrent incomes from all priors whose `recurrentHalf` matches this
   * period's half (or `both`), dedupe by a logical-template key keeping the
   * most recent version, and skip any that already exist in this period.
   */
  private async cloneRecurrentIncomes(
    period: PeriodDocument,
    priors: PeriodDocument[],
    periodIdMatch: (id: any) => any,
  ): Promise<number> {
    const candidates: IncomeDocument[] = [];
    for (const prior of priors) {
      const matches = await this.incomeModel.find({
        period: periodIdMatch(prior._id),
        isRecurrent: true,
        recurrentHalf: { $in: [String(period.half), 'both'] },
      });
      candidates.push(...matches);
    }

    const keyOf = (i: any) =>
      [
        String(i.kind || ''),
        String(i.project || ''),
        String(i.client || ''),
        String(i.account || ''),
        String(i.recurrentHalf || ''),
        (i.description || '').trim().toLowerCase(),
      ].join('|');

    const seen = new Set<string>();
    const toClone: IncomeDocument[] = [];
    for (const c of candidates) {
      const k = keyOf(c);
      if (seen.has(k)) continue;
      seen.add(k);
      toClone.push(c);
    }

    const existingHere = await this.incomeModel.find({
      period: periodIdMatch(period._id),
    });
    const existingKeys = new Set(existingHere.map(keyOf));

    let clonedIncomes = 0;
    for (const src of toClone) {
      if (existingKeys.has(keyOf(src))) continue;
      const clone: any = src.toObject();
      delete clone._id;
      delete clone.createdAt;
      delete clone.updatedAt;
      clone.period = period._id;
      clone.isDone = false;
      await this.incomeModel.create(clone);
      clonedIncomes += 1;
    }
    return clonedIncomes;
  }
}
