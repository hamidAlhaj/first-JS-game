import { Injectable } from '@nestjs/common';
import { OAuth2Client } from 'google-auth-library';

export interface GoogleIdentity {
  sub: string;
  email?: string;
  name?: string;
}

/** Checks a Google ID token (signature, expiry, audience = one of OUR client ids). */
@Injectable()
export class GoogleVerifier {
  private readonly client = new OAuth2Client();
  private readonly audience = (process.env.GOOGLE_CLIENT_IDS ?? '').split(',').map((s) => s.trim()).filter(Boolean);

  async verify(idToken: string): Promise<GoogleIdentity> {
    if (this.audience.length === 0) throw new Error('GOOGLE_CLIENT_IDS is not set');
    const ticket = await this.client.verifyIdToken({ idToken, audience: this.audience });
    const p = ticket.getPayload();
    if (!p?.sub) throw new Error('no subject in token');
    return { sub: p.sub, ...(p.email ? { email: p.email } : {}), ...(p.name ? { name: p.name } : {}) };
  }
}
