import { BadRequestException, Body, Controller, Inject, Post, UnauthorizedException } from '@nestjs/common';
import { GoogleVerifier } from './google.verifier';
import { PrismaService } from './prisma.service';
import { signSession } from './session';

@Controller('auth')
export class AuthController {
  constructor(
    @Inject(PrismaService) private readonly db: PrismaService,
    @Inject(GoogleVerifier) private readonly google: GoogleVerifier,
  ) {}

  /** Body `{ idToken }` from Google Sign-In → `{ token, name }` (our session). Creates the account on first sign-in. */
  @Post('google')
  async signIn(@Body() body: { idToken?: unknown }): Promise<{ token: string; name: string | null }> {
    if (typeof body?.idToken !== 'string' || body.idToken.length > 4096) throw new BadRequestException('idToken missing');
    let who;
    try {
      who = await this.google.verify(body.idToken);
    } catch {
      throw new UnauthorizedException('invalid Google token');
    }
    const user = await this.db.user.upsert({
      where: { googleSub: who.sub },
      create: { googleSub: who.sub, email: who.email ?? null, name: who.name ?? null },
      update: { email: who.email ?? null, name: who.name ?? null },
    });
    return { token: signSession(user.id), name: user.name };
  }
}
