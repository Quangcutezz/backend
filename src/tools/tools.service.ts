import { Injectable } from '@nestjs/common';

export interface Tool {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon: string;
  category: string;
  isActive: boolean;
}

@Injectable()
export class ToolsService {
  private readonly tools: Tool[] = [
    {
      id: '1',
      slug: 'docx-generator',
      name: 'DOCX Generator',
      description: 'Upload template Word, điền dữ liệu, tải file về',
      icon: '📄',
      category: 'Document',
      isActive: true,
    },
    {
      id: '2',
      slug: 'pdf-converter',
      name: 'PDF Converter',
      description: 'Chuyển đổi và xử lý file PDF',
      icon: '📑',
      category: 'Document',
      isActive: false,
    },
    {
      id: '3',
      slug: 'image-resizer',
      name: 'Image Resizer',
      description: 'Resize và tối ưu ảnh hàng loạt',
      icon: '🖼️',
      category: 'Image',
      isActive: false,
    },
  ];

  findAll(): Tool[] {
    return this.tools;
  }

  findOne(slug: string): Tool | undefined {
    return this.tools.find((t) => t.slug === slug);
  }
}