import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from './auth/auth.module';
import { AccountsModule } from './accounts/accounts.module';
import { ProjectsModule } from './projects/projects.module';
import { ClientsModule } from './clients/clients.module';
import { PeopleModule } from './people/people.module';
import { CategoriesModule } from './categories/categories.module';
import { PeriodsModule } from './periods/periods.module';
import { IncomesModule } from './incomes/incomes.module';
import { PaymentsModule } from './payments/payments.module';
import { LoansModule } from './loans/loans.module';
import { DashboardModule } from './dashboard/dashboard.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.get<string>('MONGODB_URI', 'mongodb://localhost:27017/mipto_administrator'),
      }),
    }),
    AuthModule,
    AccountsModule,
    ProjectsModule,
    ClientsModule,
    PeopleModule,
    CategoriesModule,
    PeriodsModule,
    IncomesModule,
    PaymentsModule,
    LoansModule,
    DashboardModule,
  ],
})
export class AppModule {}
