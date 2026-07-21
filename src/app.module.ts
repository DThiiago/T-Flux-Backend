import { Module } from '@nestjs/common';
import { CacheModule } from '@nestjs/cache-manager';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { ClsModule } from 'nestjs-cls';
import { v4 as uuidv4 } from 'uuid';

import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ScheduleModule } from '@nestjs/schedule';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { RolesModule } from './roles/roles.module';
import { PermissionsModule } from './permissions/permissions.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { SalesModule } from './sales/sales.module';
import { PaymentLinksModule } from './payment-links/payment-links.module';
import { TerminalsModule } from './terminals/terminals.module';
import { SimulationModule } from './simulation/simulation.module';
import { ReportsModule } from './reports/reports.module';
import { ChatModule } from './chat/chat.module';
import { TicketsModule } from './tickets/tickets.module';
import { NotificationsModule } from './notifications/notifications.module';
import { TrainingsModule } from './trainings/trainings.module';
import { ManualsModule } from './manuals/manuals.module';
import { AuditModule } from './audit/audit.module';
import { CommonModule } from './common/common.module';
import { ConfigModule } from './config/config.module';
import { DatabaseModule } from './database/database.module';
import { WebsocketModule } from './websocket/websocket.module';
import { UploadModule } from './upload/upload.module';
import { MailModule } from './mail/mail.module';

import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { PermissionGuard } from './common/guards/permission.guard';
import { AuditInterceptor } from './common/interceptors/audit.interceptor';
import { PrismaService } from './database/prisma.service';
import { AppLogger } from './common/logger/app-logger.service';

@Module({
  imports: [
    // ─── Correlation ID (Request ID) ────────────────────────────────────────
    ClsModule.forRoot({
      global: true,
      middleware: {
        mount: true,
        generateId: true,
        idGenerator: (req: any) => req.headers['x-request-id'] ?? uuidv4(),
      },
    }),

    // ─── Cache global (in-memory) ───────────────────────────────────────────
    CacheModule.register({ isGlobal: true, ttl: 30_000, max: 200 }),

    // ─── Rate Limiter global ────────────────────────────────────────────────
    ThrottlerModule.forRoot([
      {
        ttl: 60000, // 60 segundos
        limit: 100, // 100 requisições por minuto por IP
      },
    ]),

    // ─── Schedule module ────────────────────────────────────────────────────
    ScheduleModule.forRoot(),

    // ─── Feature Modules ────────────────────────────────────────────────────
    AuthModule,
    UsersModule,
    RolesModule,
    PermissionsModule,
    DashboardModule,
    SalesModule,
    PaymentLinksModule,
    TerminalsModule,
    SimulationModule,
    ReportsModule,
    ChatModule,
    TicketsModule,
    NotificationsModule,
    TrainingsModule,
    ManualsModule,
    AuditModule,
    CommonModule,
    ConfigModule,
    DatabaseModule,
    WebsocketModule,
    UploadModule,
    MailModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    PrismaService,
    AppLogger,

    // ─── Guards globais ─────────────────────────────────────────────────────
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_GUARD, useClass: PermissionGuard },
    { provide: APP_GUARD, useClass: ThrottlerGuard },

    // ─── Audit interceptor global — captura toda mutação automaticamente ───
    { provide: APP_INTERCEPTOR, useClass: AuditInterceptor },
  ],
})
export class AppModule {}
