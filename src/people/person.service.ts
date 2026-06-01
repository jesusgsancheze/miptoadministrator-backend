import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BaseCrudService } from '../common/base-crud.service';
import { Person, PersonDocument } from '../schemas/person.schema';

@Injectable()
export class PersonService extends BaseCrudService<PersonDocument> {
  constructor(@InjectModel(Person.name) model: Model<PersonDocument>) {
    super(model);
  }
}
