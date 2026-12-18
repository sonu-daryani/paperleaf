import { BadRequestException, Body, Controller, Get, HttpCode, Logger, Post, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { randomBytes } from 'crypto';
import { config } from '../../common/config';
import { CurrentUser, Public, RequirePermission } from '../../auth/auth.guard';
import { AuthUser } from '../../auth/auth.types';

const ALLOWED = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

@Controller()
export class MiscController {
  private readonly logger = new Logger('Support');

  @Public()
  @Get()
  root() {
    return { message: 'Welcome to the Paperleaf API', version: '1.0.0' };
  }

  @Public()
  @Get('health')
  health() {
    return { status: 'healthy' };
  }

  // Serverless hosts have no writable disk, so the image goes back to the client as a data URL
  // and is stored in the row that references it.
  @Post('upload')
  @RequirePermission('category:write', 'product:write', 'payment_ledger:write')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: config.maxUploadBytes } }))
  upload(@UploadedFile() file?: Express.Multer.File) {
    if (!file) throw new BadRequestException('No file uploaded');
    if (!ALLOWED.includes(file.mimetype)) throw new BadRequestException('Allowed types: image/jpeg, image/png, image/gif, image/webp');
    return { path: `data:${file.mimetype};base64,${file.buffer.toString('base64')}` };
  }

  @Post('support/disputes')
  @HttpCode(201)
  dispute(@CurrentUser() user: AuthUser, @Body() body: any) {
    const ticket = `DSP-${randomBytes(4).toString('hex').toUpperCase()}`;
    this.logger.log(`Dispute ${ticket} from ${user.email}: ${body?.subject ?? ''}`);
    return { id: ticket, message: 'Your dispute has been logged' };
  }
}
