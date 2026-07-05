import { Body, Controller, Post, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ElevenLabsService } from './eleven-labs.service';
import { SpeakDto } from './dto/speak.dto';

@UseGuards(JwtAuthGuard)
@Controller('speech')
export class SpeechController {
  constructor(private readonly elevenLabsService: ElevenLabsService) {}

  @Post('speak')
  async speak(@Body() dto: SpeakDto, @Res() res: Response) {
    const audio = await this.elevenLabsService.synthesize(dto.text);
    res.set({
      'Content-Type': 'audio/mpeg',
      'Content-Length': audio.length,
    });
    res.send(audio);
  }
}
