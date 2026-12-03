import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { PrismaService } from './prisma.service';
import { SaveController } from './save.controller';
import { GoogleVerifier } from './google.verifier';

@Module({
  controllers: [AuthController, SaveController],
  providers: [PrismaService, GoogleVerifier],
})
// eslint-disable-next-line @typescript-eslint/no-extraneous-class -- a Nest module is an empty decorated class
export class AppModule {}
