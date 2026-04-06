import {
  Controller,
  Post,
  UploadedFiles,
  UseInterceptors,
  Body,
  Res,
  BadRequestException,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { BulkService } from './bulk.service';
import { DocxService } from './docx.service';
import { memoryStorage } from 'multer';

@Controller('docx/bulk')
export class BulkController {
  constructor(
    private readonly bulkService: BulkService,
    private readonly docxService: DocxService,
  ) {}

  // ── Preview cột từ file Excel ──
  @Post('parse-excel')
  @UseInterceptors(FileFieldsInterceptor(
    [{ name: 'excel', maxCount: 1 }],
    { storage: memoryStorage() },
  ))
  parseExcel(
    @UploadedFiles() files: { excel?: Express.Multer.File[] },
  ) {
    const excel = files?.excel?.[0];
    if (!excel) throw new BadRequestException('Vui lòng upload file Excel/CSV');

    const rows = this.bulkService.parseSpreadsheet(excel.buffer);
    const columns = Object.keys(rows[0] ?? {});

    return {
      success: true,
      data: {
        columns,
        rowCount: rows.length,
        preview: rows.slice(0, 3), // xem trước 3 dòng đầu
      },
    };
  }

  // ── Generate bulk ──
  @Post('generate')
  @UseInterceptors(FileFieldsInterceptor(
    [
      { name: 'template', maxCount: 1 },
      { name: 'excel', maxCount: 1 },
    ],
    { storage: memoryStorage(), limits: { fileSize: undefined } },
  ))
  async generateBulk(
    @UploadedFiles() files: {
      template?: Express.Multer.File[];
      excel?: Express.Multer.File[];
    },
    @Body('fileNameColumn') fileNameColumn: string,
    @Res() res: Response,
  ) {
    const template = files?.template?.[0];
    const excel = files?.excel?.[0];

    if (!template) throw new BadRequestException('Vui lòng upload file template .docx');
    if (!excel) throw new BadRequestException('Vui lòng upload file Excel/CSV');

    // Đọc dữ liệu từ Excel
    const dataRows = this.bulkService.parseSpreadsheet(excel.buffer);

    // Validate template variables khớp với cột Excel
    const templateVars = this.docxService.parseVariables(template.buffer);
    const excelColumns = Object.keys(dataRows[0] ?? {});
    const missingColumns = templateVars.filter(
      (v) => !excelColumns.includes(v),
    );

    if (missingColumns.length > 0) {
      throw new BadRequestException({
        message: 'File Excel thiếu các cột sau',
        missing: missingColumns,
      });
    }

    // Generate bulk
    const zipBuffer = await this.bulkService.generateBulk(
      template.buffer,
      dataRows,
      fileNameColumn || undefined,
    );

    res.set({
      'Content-Type': 'application/zip',
      'Content-Disposition': `attachment; filename="bulk_output_${Date.now()}.zip"`,
      'X-Row-Count': String(dataRows.length),
    });
    res.send(zipBuffer);
  }
}