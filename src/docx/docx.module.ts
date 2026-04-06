import { Module } from '@nestjs/common';
import { DocxController } from './docx.controller';
import { DocxService } from './docx.service';
import { BulkController } from './bulk.controller';
import { BulkService } from './bulk.service';

@Module({
  controllers: [DocxController, BulkController],
  providers: [DocxService, BulkService],
})
export class DocxModule {}