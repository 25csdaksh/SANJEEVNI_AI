import { Controller, Get, Param } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { DoctorsService } from './doctors.service';
import { Public } from '../common/decorators/public.decorator';

@ApiTags('Doctors Management')
@Controller('doctors')
export class DoctorsController {
  constructor(private readonly doctorsService: DoctorsService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Get list of active doctors (Public access)' })
  @ApiResponse({ status: 200, description: 'List of doctors' })
  async findAll() {
    return this.doctorsService.findAll();
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Get doctor details by ID (Public access)' })
  @ApiResponse({ status: 200, description: 'Doctor details' })
  async findOne(@Param('id') id: string) {
    return this.doctorsService.findOne(id);
  }
}
