import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BaseCrudService } from '../common/base-crud.service';
import { Account, AccountDocument } from '../schemas/account.schema';

@Injectable()
export class AccountService extends BaseCrudService<AccountDocument> {
  constructor(@InjectModel(Account.name) model: Model<AccountDocument>) {
    super(model);
  }
}
