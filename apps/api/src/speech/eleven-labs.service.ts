import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

// "Sarah" — a standard premade voice usable on the free tier. Some library
// voices (e.g. Rachel) require a paid plan to use via the API, so we default
// to one that works everywhere. Override with ELEVENLABS_VOICE_ID.
const DEFAULT_VOICE_ID = 'EXAVITQu4vr4xnSDxMaL';

@Injectable()
export class ElevenLabsService {
  constructor(private readonly configService: ConfigService) {}

  async synthesize(text: string): Promise<Buffer> {
    const apiKey = this.configService.getOrThrow<string>('ELEVENLABS_API_KEY');
    const voiceId = this.configService.get<string>('ELEVENLABS_VOICE_ID', DEFAULT_VOICE_ID);

    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
      {
        method: 'POST',
        headers: {
          'xi-api-key': apiKey,
          'Content-Type': 'application/json',
          Accept: 'audio/mpeg',
        },
        body: JSON.stringify({
          text,
          model_id: 'eleven_turbo_v2_5',
          voice_settings: { stability: 0.5, similarity_boost: 0.75 },
        }),
      },
    );

    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      throw new InternalServerErrorException(
        `ElevenLabs request failed (${response.status}): ${detail.slice(0, 200)}`,
      );
    }

    const arrayBuffer = await response.arrayBuffer();
    return Buffer.from(arrayBuffer);
  }
}
