import { Controller, Get, Param, NotFoundException } from '@nestjs/common';
import { ToolsService } from './tools.service';

@Controller('tools')
export class ToolsController {
  constructor(private readonly toolsService: ToolsService) {}

  @Get()
  findAll() {
    return {
      success: true,
      data: this.toolsService.findAll(),
    };
  }

  @Get(':slug')
  findOne(@Param('slug') slug: string) {
    const tool = this.toolsService.findOne(slug);
    if (!tool) {
      throw new NotFoundException(`Tool "${slug}" không tồn tại`);
    }
    return {
      success: true,
      data: tool,
    };
  }
}