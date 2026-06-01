import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BaseCrudService } from '../common/base-crud.service';
import { Loan, LoanDocument } from '../schemas/loan.schema';

@Injectable()
export class LoansService extends BaseCrudService<LoanDocument> {
  constructor(@InjectModel(Loan.name) model: Model<LoanDocument>) {
    super(model, ['borrower', 'account']);
  }

  private outstanding(loan: LoanDocument): number {
    const repaid = (loan.repayments || []).reduce((s, r) => s + r.amount, 0);
    return loan.principal - repaid;
  }

  /** Add a repayment installment and update the loan status. */
  async addRepayment(id: string, dto: any): Promise<LoanDocument> {
    const loan = await this.model.findById(id);
    if (!loan) throw new NotFoundException(`Loan ${id} not found`);
    loan.repayments.push({
      date: dto.date ? new Date(dto.date) : new Date(),
      amount: dto.amount,
      account: dto.account,
      note: dto.note,
    });
    loan.status = this.outstanding(loan) <= 0 ? 'paid' : 'open';
    await loan.save();
    return loan;
  }

  /** Per-person lending history with outstanding balances. */
  async findAll(filter: Record<string, any> = {}): Promise<any> {
    const loans = await this.model
      .find(filter)
      .populate('borrower')
      .populate('account')
      .sort({ dateIssued: -1 })
      .exec();
    return loans.map((loan) => ({
      ...loan.toObject(),
      outstanding: this.outstanding(loan),
    }));
  }
}
