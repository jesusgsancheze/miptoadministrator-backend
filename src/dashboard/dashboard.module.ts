import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Account, AccountSchema } from '../schemas/account.schema';
import { Income, IncomeSchema } from '../schemas/income.schema';
import { Payment, PaymentSchema } from '../schemas/payment.schema';
import { Loan, LoanSchema } from '../schemas/loan.schema';
import { Project, ProjectSchema } from '../schemas/project.schema';
import { Category, CategorySchema } from '../schemas/category.schema';
import { Period, PeriodSchema } from '../schemas/period.schema';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Account.name, schema: AccountSchema },
      { name: Income.name, schema: IncomeSchema },
      { name: Payment.name, schema: PaymentSchema },
      { name: Loan.name, schema: LoanSchema },
      { name: Project.name, schema: ProjectSchema },
      { name: Category.name, schema: CategorySchema },
      { name: Period.name, schema: PeriodSchema },
    ]),
  ],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
