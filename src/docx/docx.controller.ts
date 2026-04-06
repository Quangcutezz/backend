import {
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
  Body,
  Res,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { DocxService } from './docx.service';
import { memoryStorage } from 'multer';

const uploadInterceptor = FileInterceptor('template', {
  storage: memoryStorage(),
  limits: { fileSize: undefined },
  fileFilter: (req, file, cb) => {
    if (!file.originalname.match(/\.docx$/)) {
      return cb(new BadRequestException('Chỉ chấp nhận file .docx') as any, false);
    }
    cb(null, true);
  },
});

@Controller('docx')
export class DocxController {
  constructor(private readonly docxService: DocxService) {}

  @Post('parse')
  @UseInterceptors(uploadInterceptor)
  parseVariables(@UploadedFile() template: Express.Multer.File) {
    if (!template) throw new BadRequestException('Vui lòng upload file .docx');
    const variables = this.docxService.parseVariables(template.buffer);
    return { success: true, data: variables };
  }

  @Post('preview')
  @UseInterceptors(uploadInterceptor)
  async preview(
    @UploadedFile() template: Express.Multer.File,
    @Body('data') dataJson: string,
  ) {
    if (!template) throw new BadRequestException('Vui lòng upload file .docx');
    let data: Record<string, string> = {};
    if (dataJson) {
      try { data = JSON.parse(dataJson); } catch {
        throw new BadRequestException('data phải là JSON hợp lệ');
      }
    }
    const html = await this.docxService.generatePreview(template.buffer, data);
    return { success: true, html };
  }

  @Post('generate')
  @UseInterceptors(uploadInterceptor)
  async generate(
    @UploadedFile() template: Express.Multer.File,
    @Body('data') dataJson: string,
    @Res() res: Response,
  ) {
    if (!template) throw new BadRequestException('Vui lòng upload file .docx');
    let data: Record<string, string> = {};
    if (dataJson) {
      try { data = JSON.parse(dataJson); } catch {
        throw new BadRequestException('data phải là JSON hợp lệ');
      }
    }
    const outputBuffer = await this.docxService.generate(template.buffer, data);
    res.set({
      'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'Content-Disposition': 'attachment; filename="output.docx"',
    });
    res.send(outputBuffer);
  }
}