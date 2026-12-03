import { Body, Controller, Get, Headers, Inject, Put } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { mergeSaves, sanitizeSave } from '../../../packages/shared/src/types/SaveData';
import type { SaveData } from '../../../packages/shared/src/types/SaveData';
import { PrismaService } from './prisma.service';
import { userFromHeader } from './session';

/** The player's save. Everything coming in is repaired with the game's own `sanitizeSave`. */
@Controller('save')
export class SaveController {
  constructor(@Inject(PrismaService) private readonly db: PrismaService) {}

  @Get()
  async get(@Headers('authorization') auth?: string): Promise<{ save: SaveData | null }> {
    const user = await this.db.user.findUnique({ where: { id: userFromHeader(auth) } });
    return { save: user?.save ? sanitizeSave(user.save) : null };
  }

  /** Stores the merge of what the server has and what the device sends (two phones never undo each other). */
  @Put()
  async put(@Body() body: { save?: unknown }, @Headers('authorization') auth?: string): Promise<{ save: SaveData }> {
    const id = userFromHeader(auth);
    const incoming = sanitizeSave(body?.save);
    const user = await this.db.user.findUnique({ where: { id } });
    const merged = user?.save ? mergeSaves(incoming, sanitizeSave(user.save)) : incoming;
    await this.db.user.update({ where: { id }, data: { save: merged as unknown as Prisma.InputJsonValue } });
    return { save: merged };
  }
}
