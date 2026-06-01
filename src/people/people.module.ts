import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Person, PersonSchema } from '../schemas/person.schema';
import { PersonController } from './person.controller';
import { PersonService } from './person.service';

@Module({
  imports: [MongooseModule.forFeature([{ name: Person.name, schema: PersonSchema }])],
  controllers: [PersonController],
  providers: [PersonService],
  exports: [PersonService],
})
export class PeopleModule {}
