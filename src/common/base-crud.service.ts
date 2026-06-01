import { NotFoundException } from '@nestjs/common';
import { Model } from 'mongoose';

/**
 * Generic CRUD service shared by the simple resource modules.
 * Feature modules can extend it and add their own domain methods.
 */
export class BaseCrudService<T> {
  constructor(
    protected readonly model: Model<T>,
    protected readonly populateFields: string[] = [],
  ) {}

  private withPopulate(query: any) {
    let q = query;
    for (const field of this.populateFields) q = q.populate(field);
    return q;
  }

  async create(dto: any): Promise<T> {
    return this.model.create(dto);
  }

  async findAll(filter: Record<string, any> = {}): Promise<T[]> {
    return this.withPopulate(this.model.find(filter).sort({ createdAt: -1 })).exec();
  }

  async findOne(id: string): Promise<T> {
    const doc = await this.withPopulate(this.model.findById(id)).exec();
    if (!doc) throw new NotFoundException(`Resource ${id} not found`);
    return doc;
  }

  async update(id: string, dto: any): Promise<T> {
    const doc = await this.model.findByIdAndUpdate(id, dto, { new: true }).exec();
    if (!doc) throw new NotFoundException(`Resource ${id} not found`);
    return doc;
  }

  async remove(id: string): Promise<{ deleted: boolean }> {
    const res = await this.model.findByIdAndDelete(id).exec();
    if (!res) throw new NotFoundException(`Resource ${id} not found`);
    return { deleted: true };
  }
}
