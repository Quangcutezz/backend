import { Injectable, BadRequestException } from '@nestjs/common';
import { DocxService } from './docx.service';
import * as XLSX from 'xlsx';
import * as archiver from 'archiver';
import { PassThrough } from 'stream';

@Injectable()
export class BulkService {
  constructor(private readonly docxService: DocxService) {}

  // ── Đọc Excel/CSV → array of objects ──
  parseSpreadsheet(buffer: Buffer): Record<string, string>[] {
    try {
      const workbook = XLSX.read(buffer, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json<Record<string, string>>(sheet, {
        defval: '',
        raw: false,
      });
      if (rows.length === 0) {
        throw new BadRequestException('File Excel/CSV không có dữ liệu');
      }
      return rows;
    } catch (error) {
      throw new BadRequestException(
        'Không thể đọc file Excel/CSV: ' + (error as Error).message,
      );
    }
  }

  // ── Generate nhiều file → trả về zip buffer ──
  async generateBulk(
    templateBuffer: Buffer,
    dataRows: Record<string, string>[],
    fileNameColumn?: string,
  ): Promise<Buffer> {
    return new Promise(async (resolve, reject) => {
      const archive = archiver.default('zip', { zlib: { level: 6 } });
      const chunks: Buffer[] = [];
      const passThrough = new PassThrough();

      passThrough.on('data', (chunk) => chunks.push(chunk));
      passThrough.on('end', () => resolve(Buffer.concat(chunks)));
      passThrough.on('error', reject);

      archive.pipe(passThrough);
      archive.on('error', reject);

      for (let i = 0; i < dataRows.length; i++) {
        const row = dataRows[i];

        try {
          const docxBuffer = await this.docxService.generate(
            templateBuffer,
            row,
          );

          // Tên file: dùng cột chỉ định hoặc tự đánh số
          const fileName = fileNameColumn && row[fileNameColumn]
            ? `${row[fileNameColumn].toString().replace(/[^a-zA-Z0-9_\-\u00C0-\u024F\u1E00-\u1EFF]/g, '_')}.docx`
            : `output_${String(i + 1).padStart(3, '0')}.docx`;

          archive.append(docxBuffer as any, { name: fileName });
        } catch (error) {
          // Bỏ qua dòng lỗi, tiếp tục các dòng khác
          console.error(`[Bulk] Lỗi dòng ${i + 1}:`, (error as Error).message);
        }
      }

      await archive.finalize();
    });
  }
}