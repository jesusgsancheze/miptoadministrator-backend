import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BaseCrudService } from '../common/base-crud.service';
import { Project, ProjectDocument } from '../schemas/project.schema';

@Injectable()
export class ProjectService extends BaseCrudService<ProjectDocument> {
  constructor(@InjectModel(Project.name) model: Model<ProjectDocument>) {
    super(model);
  }
}
