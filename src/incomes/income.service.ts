import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BaseCrudService } from '../common/base-crud.service';
import { Income, IncomeDocument } from '../schemas/income.schema';

@Injectable()
export class IncomeService extends BaseCrudService<IncomeDocument> {
  constructor(@InjectModel(Income.name) model: Model<IncomeDocument>) {
    super(model, ['period', 'account', 'project', 'client']);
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

  async create(dto: any): Promise<IncomeDocument> {
    return super.create(this.applyRecurrence(dto));
  }

  async update(id: string, dto: any): Promise<IncomeDocument> {
    return super.update(id, this.applyRecurrence(dto));
  }

  /** Toggle the done / paid flag. */
  async toggleDone(id: string): Promise<IncomeDocument> {
    const doc = await this.model.findById(id);
    if (!doc) throw new NotFoundException(`Resource ${id} not found`);
    doc.isDone = !doc.isDone;
    await doc.save();
    return doc;
  }

  /** Set isDone for many incomes at once. */
  async bulkSetDone(ids: string[], isDone: boolean) {
    if (!Array.isArray(ids) || ids.length === 0) return { modified: 0 };
    const result: any = await this.model.updateMany(
      { _id: { $in: ids } },
      { $set: { isDone } },
    );
    return { modified: result.modifiedCount ?? 0 };
  }

  /** Delete many incomes at once. */
  async bulkRemove(ids: string[]) {
    if (!Array.isArray(ids) || ids.length === 0) return { deleted: 0 };
    const result: any = await this.model.deleteMany({ _id: { $in: ids } });
    return { deleted: result.deletedCount ?? 0 };
  }
}
