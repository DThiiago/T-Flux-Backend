import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import {
  Controller,
  Post,
  Param,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { UploadService } from './upload.service';
import { RequirePermission } from '../common/decorators/require-permission.decorator';

@ApiTags('Upload')
@ApiBearerAuth()
@Controller('upload')
export class UploadController {
  constructor(private readonly uploadService: UploadService) {}

  @Post('avatar')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
      fileFilter: (req, file, cb) => {
        if (!file.mimetype.match(/\/(jpg|jpeg|png|gif)$/)) {
          return cb(
            new BadRequestException(
              'Apenas imagens são permitidas para avatar',
            ),
            false,
          );
        }
        cb(null, true);
      },
    }),
  )
  async uploadAvatar(@UploadedFile() file: any) {
    if (!file) throw new BadRequestException('Nenhum arquivo enviado');
    const url = await this.uploadService.uploadAvatar(file);
    return { url };
  }

  @Post('manual')
  @RequirePermission('trainings.manage')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 50 * 1024 * 1024 }, // 50MB para PDFs e Videos
      fileFilter: (req, file, cb) => {
        if (!file.mimetype.match(/\/(pdf|mp4|webm|mkv)$/)) {
          return cb(
            new BadRequestException('Apenas PDF ou vídeos são permitidos'),
            false,
          );
        }
        cb(null, true);
      },
    }),
  )
  async uploadManual(@UploadedFile() file: any) {
    if (!file) throw new BadRequestException('Nenhum arquivo enviado');
    const url = await this.uploadService.uploadManual(file);
    return { url };
  }

  @Post('ticket/:ticketId')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
    }),
  )
  async uploadTicketAttachment(
    @Param('ticketId') ticketId: string,
    @UploadedFile() file: any,
  ) {
    if (!file) throw new BadRequestException('Nenhum arquivo enviado');
    const url = await this.uploadService.uploadTicketAttachment(file, ticketId);
    return { url };
  }

  @Post('chat/:conversationId')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
    }),
  )
  async uploadChatAttachment(
    @Param('conversationId') conversationId: string,
    @UploadedFile() file: any,
  ) {
    if (!file) throw new BadRequestException('Nenhum arquivo enviado');
    const url = await this.uploadService.uploadChatAttachment(
      file,
      conversationId,
    );
    return { url };
  }
}
