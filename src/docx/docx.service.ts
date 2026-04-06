import { Injectable, BadRequestException } from '@nestjs/common';
import PizZip from 'pizzip';
import Docxtemplater from 'docxtemplater';
import * as mammoth from 'mammoth';

@Injectable()
export class DocxService {

  parseVariables(templateBuffer: Buffer): string[] {
    try {
      const zip = new PizZip(templateBuffer);
      const doc = new Docxtemplater(zip, {
        paragraphLoop: true,
        linebreaks: true,
        delimiters: { start: '{', end: '}' },
      });
      const fullText = doc.getFullText();
      const regex = /\{([^{}]+)\}/g;
      const variables = new Set<string>();
      let match;
      while ((match = regex.exec(fullText)) !== null) {
        variables.add(match[1].trim());
      }
      return Array.from(variables);
    } catch {
      throw new BadRequestException('Không thể đọc file template');
    }
  }

  validateVariables(
    templateBuffer: Buffer,
    inputData: Record<string, string>,
  ): { missing: string[]; extra: string[] } {
    const variables = this.parseVariables(templateBuffer);
    const inputKeys = Object.keys(inputData);
    const missing = variables.filter((v) => !inputKeys.includes(v));
    const extra = inputKeys.filter((k) => !variables.includes(k));
    return { missing, extra };
  }

  async generate(
    templateBuffer: Buffer,
    data: Record<string, string>,
  ): Promise<Buffer> {
    const { missing } = this.validateVariables(templateBuffer, data);
    if (missing.length > 0) {
      throw new BadRequestException({
        message: 'Thiếu giá trị cho một số biến trong template',
        missing,
      });
    }
    try {
      const zip = new PizZip(templateBuffer);
      const doc = new Docxtemplater(zip, {
        paragraphLoop: true,
        linebreaks: true,
        delimiters: { start: '{', end: '}' },
      });
      doc.render(data);
      return doc.getZip().generate({
        type: 'nodebuffer',
        compression: 'DEFLATE',
      });
    } catch (error) {
      throw new BadRequestException(
        'Lỗi xử lý template: ' + (error as Error).message,
      );
    }
  }

  async generatePreview(
    templateBuffer: Buffer,
    data: Record<string, string>,
  ): Promise<string> {
    try {
      const docxBuffer = await this.generate(templateBuffer, data);
      const result = await mammoth.convertToHtml(
        { buffer: docxBuffer },
        {
          styleMap: [
            "p[style-name='Heading 1'] => h1:fresh",
            "p[style-name='Heading 2'] => h2:fresh",
            "b => strong",
            "i => em",
            "u => u",
          ],
          convertImage: mammoth.images.imgElement((image) => {
            return image.read('base64').then((imageContent) => ({
              src: `data:${image.contentType};base64,${imageContent}`,
            }));
          }),
        },
      );
      return result.value;
    } catch (error) {
      throw new BadRequestException(
        'Lỗi tạo preview: ' + (error as Error).message,
      );
    }
  }
}