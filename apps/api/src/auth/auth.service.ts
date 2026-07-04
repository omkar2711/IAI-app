import {
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { GoogleAuthDto } from './dto/google-auth.dto';
import { GoogleTokenVerifierService } from './google-token-verifier.service';

function parseAllowlist(value: string | undefined): string[] {
  return (value ?? '')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly googleTokenVerifier: GoogleTokenVerifierService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (existing) {
      throw new ConflictException('Email is already registered');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    // Self-service registration is learner-only — role is never taken from
    // the client here, full stop.
    const user = await this.prisma.user.create({
      data: { email: dto.email, passwordHash, name: dto.name, role: 'learner' },
    });

    return this.buildAuthResponse(user.id, user.email, user.name, user.role);
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (!user || !user.passwordHash) {
      throw new UnauthorizedException(
        user && !user.passwordHash
          ? 'This account uses Google sign-in — continue with Google instead.'
          : 'Invalid email or password',
      );
    }

    const passwordMatches = await bcrypt.compare(
      dto.password,
      user.passwordHash,
    );
    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid email or password');
    }

    this.assertRoleMatches(user.role, dto.role);
    if (dto.role !== 'learner') {
      this.assertEmailAllowlisted(dto.role, user.email);
    }

    return this.buildAuthResponse(user.id, user.email, user.name, user.role);
  }

  async googleLogin(dto: GoogleAuthDto) {
    const profile = await this.googleTokenVerifier.verify(dto.idToken);

    if (dto.role !== 'learner') {
      this.assertEmailAllowlisted(dto.role, profile.email);
    }

    const existing = await this.prisma.user.findFirst({
      where: { OR: [{ googleId: profile.googleId }, { email: profile.email }] },
    });

    if (existing) {
      this.assertRoleMatches(existing.role, dto.role);
      const user = existing.googleId
        ? existing
        : await this.prisma.user.update({
            where: { id: existing.id },
            data: { googleId: profile.googleId },
          });
      return this.buildAuthResponse(user.id, user.email, user.name, user.role);
    }

    const user = await this.prisma.user.create({
      data: {
        email: profile.email,
        name: profile.name,
        googleId: profile.googleId,
        role: dto.role,
      },
    });

    return this.buildAuthResponse(user.id, user.email, user.name, user.role);
  }

  private assertRoleMatches(actual: UserRole, expected: UserRole) {
    if (actual !== expected) {
      throw new ForbiddenException(
        `This account is registered as ${actual}, not ${expected}.`,
      );
    }
  }

  private assertEmailAllowlisted(role: 'instructor' | 'admin', email: string) {
    const envKey = role === 'instructor' ? 'INSTRUCTOR_EMAILS' : 'ADMIN_EMAILS';
    const allowlist = parseAllowlist(this.configService.get<string>(envKey));
    if (!allowlist.includes(email.toLowerCase())) {
      throw new ForbiddenException(
        `This email is not approved for the ${role} role.`,
      );
    }
  }

  private buildAuthResponse(
    userId: string,
    email: string,
    name: string,
    role: UserRole,
  ) {
    const accessToken = this.jwtService.sign({ sub: userId, email, role });
    return { accessToken, user: { id: userId, email, name, role } };
  }
}
