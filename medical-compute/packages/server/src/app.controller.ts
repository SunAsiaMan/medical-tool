import { Controller, Get } from '@nestjs/common';
import { Public } from './common/decorators/public.decorator';

@Controller()
export class AppController {
  @Public()
  @Get('health')
  health() {
    return { code: 200, message: 'ok', data: { timestamp: new Date().toISOString() } };
  }
}
