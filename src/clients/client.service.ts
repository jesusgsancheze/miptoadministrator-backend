import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BaseCrudService } from '../common/base-crud.service';
import { Client, ClientDocument } from '../schemas/client.schema';

@Injectable()
export class ClientService extends BaseCrudService<ClientDocument> {
  constructor(@InjectModel(Client.name) model: Model<ClientDocument>) {
    super(model);
  }
}
