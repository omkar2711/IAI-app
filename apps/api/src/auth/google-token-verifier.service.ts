import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OAuth2Client } from 'google-auth-library';

export interface GoogleProfile {
  googleId: string;
  email: string;
  name: string;
}

@Injectable()
export class GoogleTokenVerifierService {
  private client: OAuth2Client | null = null;

  constructor(private readonly configService: ConfigService) {}

  // Lazy init so the app can boot without GOOGLE_CLIENT_ID set — Google
  // sign-in is optional, email/password auth must keep working regardless.
  private getClient(): OAuth2Client {
    if (!this.client) {
      this.client = new OAuth2Client(
        this.configService.getOrThrow<string>('GOOGLE_CLIENT_ID'),
      );
    }
    return this.client;
  }

  async verify(idToken: string): Promise<GoogleProfile> {
    const clientId = this.configService.getOrThrow<string>('GOOGLE_CLIENT_ID');
    const ticket = await this.getClient().verifyIdToken({
      idToken,
      audience: clientId,
    });
    const payload = ticket.getPayload();
    if (!payload?.email || !payload.sub) {
      throw new UnauthorizedException('Invalid Google token');
    }
    return {
      googleId: payload.sub,
      email: payload.email,
      name: payload.name ?? payload.email,
    };
  }
}
