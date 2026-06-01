import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Account, AccountDocument } from '../schemas/account.schema';
import { Income, IncomeDocument } from '../schemas/income.schema';
import { Payment, PaymentDocument } from '../schemas/payment.schema';
import { Loan, LoanDocument } from '../schemas/loan.schema';
import { Project, ProjectDocument } from '../schemas/project.schema';
import { Category, CategoryDocument } from '../schemas/category.schema';
import { Period, PeriodDocument } from '../schemas/period.schema';

const sum = (rows: any[], field = 'amount') =>
  rows.reduce((s, r) => s + (r[field] || 0), 0);

/** Payments count by their net amount (after deductions). */
const payTotal = (rows: any[]) =>
  rows.reduce((s, p) => s + (p.netAmount ?? p.amount ?? 0), 0);

/** Money actually paid out so far on a payment: paidAmount if present,
 *  otherwise the full net for legacy/fully-done records. */
const paidOf = (p: any) => {
  const net = p.netAmount ?? p.amount ?? 0;
  const paid = p.paidAmount ?? (p.isDone ? net : 0);
  return p.isDone ? Math.max(paid, net) : paid;
};
const payPaid = (rows: any[]) => rows.reduce((s, p) => s + paidOf(p), 0);
const payRemaining = (rows: any[]) =>
  rows.reduce((s, p) => {
    const net = p.netAmount ?? p.amount ?? 0;
    return s + Math.max(net - paidOf(p), 0);
  }, 0);

@Injectable()
export class DashboardService {
  constructor(
    @InjectModel(Account.name) private readonly accounts: Model<AccountDocument>,
    @InjectModel(Income.name) private readonly incomes: Model<IncomeDocument>,
    @InjectModel(Payment.name) private readonly payments: Model<PaymentDocument>,
    @InjectModel(Loan.name) private readonly loans: Model<LoanDocument>,
    @InjectModel(Project.name) private readonly projects: Model<ProjectDocument>,
    @InjectModel(Category.name) private readonly categories: Model<CategoryDocument>,
    @InjectModel(Period.name) private readonly periods: Model<PeriodDocument>,
  ) {}

  /** Computed balance ("Disponible") for each account - always cumulative. */
  async balances() {
    const accounts = await this.accounts.find({ isActive: true });
    const incomes = await this.incomes.find();
    const payments = await this.payments.find();
    const loans = await this.loans.find();

    return accounts.map((acc) => {
      const id = acc._id.toString();
      const inc = sum(incomes.filter((i) => String(i.account) === id));
      const pay = payTotal(payments.filter((p) => String(p.account) === id));
      const loanOut = sum(loans.filter((l) => String(l.account) === id), 'principal');
      const repaidIn = loans
        .flatMap((l) => l.repayments || [])
        .filter((r) => String(r.account) === id)
        .reduce((s, r) => s + r.amount, 0);
      return {
        account: acc.name,
        accountId: id,
        openingBalance: acc.openingBalance,
        income: inc,
        payments: pay,
        loansIssued: loanOut,
        repaymentsReceived: repaidIn,
        balance: acc.openingBalance + inc - pay - loanOut + repaidIn,
      };
    });
  }

  /** Income vs. payment summary for one period (defaults to all time). */
  async periodSummary(periodId?: string) {
    const filter = periodId ? { period: periodId } : {};
    const incomes = await this.incomes.find(filter);
    const payments = await this.payments.find(filter);
    return {
      periodId: periodId || null,
      income: {
        total: sum(incomes),
        profit: sum(incomes, 'profit'),
        done: sum(incomes.filter((i) => i.isDone)),
        pending: sum(incomes.filter((i) => !i.isDone)),
        count: incomes.length,
      },
      payments: {
        total: payTotal(payments),
        // Cash actually paid: fully-paid records + partial installments on pending records.
        done: payPaid(payments),
        // Money still owed across all payments (full pending + remaining on partials).
        pending: payRemaining(payments),
        count: payments.length,
      },
      net: sum(incomes) - payTotal(payments),
    };
  }

  /** Earnings per project, optionally scoped to one period. */
  async projectEarnings(periodId?: string) {
    const projects = await this.projects.find();
    const incFilter: Record<string, any> = { kind: 'project' };
    const payFilter: Record<string, any> = { project: { $ne: null } };
    if (periodId) {
      incFilter.period = periodId;
      payFilter.period = periodId;
    }
    const incomes = await this.incomes.find(incFilter);
    const payments = await this.payments.find(payFilter);

    return projects.map((proj) => {
      const id = proj._id.toString();
      const inc = sum(incomes.filter((i) => String(i.project) === id));
      const profit = sum(incomes.filter((i) => String(i.project) === id), 'profit');
      const pay = payTotal(payments.filter((p) => String(p.project) === id));
      return {
        project: proj.name,
        projectId: id,
        income: inc,
        profit,
        payments: pay,
        earnings: inc - pay,
      };
    });
  }

  /** Personal outcomes grouped by personal-expense category. */
  async personalSpending(periodId?: string) {
    const filter: Record<string, any> = { personalCategory: { $ne: null } };
    if (periodId) filter.period = periodId;
    const payments = await this.payments.find(filter);
    const categories = await this.categories.find({ scope: 'personalExpense' });

    return categories.map((cat) => {
      const id = cat._id.toString();
      const rows = payments.filter((p) => String(p.personalCategory) === id);
      return { category: cat.name, categoryId: id, total: payTotal(rows), count: rows.length };
    });
  }

  /** Income vs. payments for every period, in chronological order (for charts). */
  async timeline() {
    const periods = await this.periods
      .find()
      .sort({ year: 1, month: 1, half: 1 })
      .exec();
    const incomes = await this.incomes.find();
    const payments = await this.payments.find();

    return periods.map((p) => {
      const id = p._id.toString();
      const inc = incomes.filter((i) => String(i.period) === id);
      const pay = payments.filter((pm) => String(pm.period) === id);
      return {
        periodId: id,
        label: p.label,
        income: sum(inc),
        profit: sum(inc, 'profit'),
        payments: payTotal(pay),
        net: sum(inc) - payTotal(pay),
      };
    });
  }
}
