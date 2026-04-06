import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ToolsModule } from './tools/tools.module';
import { DocxModule } from './docx/docx.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ToolsModule,
    DocxModule,
  ],
})
export class AppModule {}