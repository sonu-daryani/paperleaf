import { BadRequestException, Body, Controller, Get, HttpCode, Post, Req, Res, UnauthorizedException } from '@nestjs/common';
import { Request, Response } from 'express';
import { PrismaService } from '../common/prisma.service';
import { config } from '../common/config';
import { AuthService, formatUser } from './auth.service';
import { CurrentUser, Public, userInclude } from './auth.guard';
import { AuthUser } from './auth.types';
import { UsersService } from '../modules/users/users.service';

const locationInclude = {
  ...userInclude,
  branch: { include: { subCentre: { include: { zone: { include: { state: { include: { country: true } } } } } } } },
  subCentre: { include: { zone: { include: { state: { include: { country: true } } } } } },
};

@Controller('auth')
export class AuthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auth: AuthService,
    private readonly users: UsersService,
  ) {}

  @Public()
  @Post('register')
  @HttpCode(201)
  async register(@Body() body: any) {
    if (!body?.email || !body?.password || String(body.password).length < 6) {
      throw new BadRequestException('Email and a password of at least 6 characters are required');
    }
    const user = await this.users.create({ ...body, role_names: body.role_names ?? ['user'] });
    return { id: user.uuid, email: user.email, message: 'User registered successfully' };
  }

  @Public()
  @Post('login')
  @HttpCode(200)
  async login(@Body() body: any, @Res({ passthrough: true }) res: Response) {
    const user = await this.prisma.user.findFirst({
      where: { email: String(body?.email ?? ''), deletedAt: null },
      include: userInclude,
    });
    if (!user || !(await this.auth.verify(String(body?.password ?? ''), user.hashedPassword))) {
      throw new UnauthorizedException('Incorrect email or password');
    }
    const roles = user.userRoles.map((ur) => ur.role.name);
    const access = await this.auth.accessToken(user.email, roles);
    const refresh = await this.auth.refreshToken(user.email, roles);
    res.cookie('access_token', access, this.auth.cookieOptions(config.accessTokenMinutes * 60));
    res.cookie('refresh_token', refresh, this.auth.cookieOptions(config.refreshTokenDays * 86400));
    return { access_token: access, token_type: 'bearer' };
  }

  @Public()
  @Post('refresh')
  @HttpCode(200)
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const token = req.cookies?.refresh_token;
    if (!token) throw new UnauthorizedException('Refresh token not found');
    const payload = await this.auth.verifyRefresh(token);
    if (!payload) throw new UnauthorizedException('Invalid refresh token');
    const access = await this.auth.accessToken(payload.sub, payload.roles ?? []);
    res.cookie('access_token', access, this.auth.cookieOptions(config.accessTokenMinutes * 60));
    return { access_token: access, token_type: 'bearer' };
  }

  @Public()
  @Post('logout')
  @HttpCode(200)
  logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie('access_token', this.auth.cookieOptions());
    res.clearCookie('refresh_token', this.auth.cookieOptions());
    return { message: 'Logged out successfully' };
  }

  @Get('me')
  async me(@CurrentUser() user: AuthUser) {
    const full = await this.prisma.user.findUniqueOrThrow({ where: { id: user.id }, include: locationInclude });
    return formatUser(full);
  }

  @Post('change-password')
  @HttpCode(200)
  async changePassword(@CurrentUser() user: AuthUser, @Body() body: any) {
    const { current_password, new_password } = body ?? {};
    if (!new_password || String(new_password).length < 6) throw new BadRequestException('New password must be at least 6 characters');
    if (!(await this.auth.verify(String(current_password ?? ''), user.raw.hashedPassword))) {
      throw new BadRequestException('Current password is incorrect');
    }
    if (current_password === new_password) throw new BadRequestException('New password must be different from current password');
    await this.prisma.user.update({ where: { id: user.id }, data: { hashedPassword: await this.auth.hash(new_password) } });
    return { message: 'Password changed successfully' };
  }
}
