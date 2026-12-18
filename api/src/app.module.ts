import { Global, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { config } from './common/config';
import { PrismaService } from './common/prisma.service';
import { AnalyticsController } from './modules/analytics/analytics.controller';
import { AuthController } from './auth/auth.controller';
import { AuthGuard } from './auth/auth.guard';
import { AuthService } from './auth/auth.service';
import { crudControllers } from './crud/entities';
import { CatalogueController } from './modules/catalogue/catalogue.controller';
import { MiscController } from './modules/misc/misc.controller';
import { PaymentLedgerController } from './modules/payment-ledger/payment-ledger.controller';
import { PermissionsController } from './modules/permissions/permissions.controller';
import { RolesController } from './modules/roles/roles.controller';
import { UsersController } from './modules/users/users.controller';
import { UsersService } from './modules/users/users.service';
import { RequisitionsController } from './modules/requisitions/requisitions.controller';
import { StockService } from './modules/requisitions/stock.service';
import { StockReturnsController } from './modules/stock-returns/stock-returns.controller';
import { VendorsController } from './modules/vendors/vendors.controller';

@Global()
@Module({
  imports: [JwtModule.register({ global: true, secret: config.secretKey, signOptions: { algorithm: 'HS256' } })],
  controllers: [
    AuthController,
    AnalyticsController,
    UsersController,
    RolesController,
    PermissionsController,
    CatalogueController,
    VendorsController,
    RequisitionsController,
    StockReturnsController,
    PaymentLedgerController,
    MiscController,
    ...crudControllers,
  ],
  providers: [PrismaService, AuthService, UsersService, StockService, { provide: APP_GUARD, useClass: AuthGuard }],
  exports: [PrismaService, AuthService],
})
export class AppModule {}
