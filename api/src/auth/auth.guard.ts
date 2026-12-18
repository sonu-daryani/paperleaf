import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
  UnauthorizedException,
  createParamDecorator,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../common/prisma.service';
import { AuthUser } from './auth.types';

export const PERMS_KEY = 'perms';
export const PERMS_ALL_KEY = 'perms_all';
export const PUBLIC_KEY = 'public';

export const Public = () => SetMetadata(PUBLIC_KEY, true);
/** Allow the request when the user has at least one of these permissions. */
export const RequirePermission = (...names: string[]) => SetMetadata(PERMS_KEY, names);
export const CurrentUser = createParamDecorator((_d, ctx: ExecutionContext): AuthUser => ctx.switchToHttp().getRequest().user);

export const userInclude = {
  userRoles: {
    include: { role: { include: { rolePermissions: { include: { permission: true } } } } },
  },
  branchAssignments: { include: { branch: true } },
  subcentreAssignments: { include: { subCentre: true } },
};

export function extractToken(req: any): string | undefined {
  const header: string | undefined = req.headers?.authorization;
  if (header?.startsWith('Bearer ')) {
    const t = header.split(' ')[1];
    if (t) return t;
  }
  return req.cookies?.access_token;
}

export function toAuthUser(user: any): AuthUser {
  const names = new Set<string>();
  const roleNames: string[] = [];
  for (const ur of user.userRoles ?? []) {
    roleNames.push(ur.role.name);
    for (const rp of ur.role.rolePermissions ?? []) names.add(rp.permission.name);
  }
  const branchIds = (user.branchAssignments ?? []).map((a: any) => a.branchId);
  const subcentreIds = (user.subcentreAssignments ?? []).map((a: any) => a.subCentreId);
  if (!branchIds.length && user.branchId) branchIds.push(user.branchId);
  if (!subcentreIds.length && user.subCentreId) subcentreIds.push(user.subCentreId);
  return {
    id: user.id,
    uuid: user.uuid,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    branchId: user.branchId,
    subCentreId: user.subCentreId,
    branchIds,
    subcentreIds,
    permissionNames: names,
    roleNames,
    raw: user,
  };
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    if (this.reflector.getAllAndOverride<boolean>(PUBLIC_KEY, [ctx.getHandler(), ctx.getClass()])) return true;

    const req = ctx.switchToHttp().getRequest();
    const token = extractToken(req);
    if (!token) throw new UnauthorizedException('Could not validate credentials');

    let email: string;
    try {
      email = (await this.jwt.verifyAsync(token)).sub;
    } catch (e: any) {
      if (e?.name === 'TokenExpiredError') throw new UnauthorizedException('Token expired');
      throw new UnauthorizedException('Could not validate credentials');
    }

    const user = await this.prisma.user.findFirst({ where: { email, deletedAt: null }, include: userInclude });
    if (!user) throw new UnauthorizedException('Could not validate credentials');
    req.user = toAuthUser(user);

    const needed = this.reflector.getAllAndOverride<string[]>(PERMS_KEY, [ctx.getHandler(), ctx.getClass()]);
    if (needed?.length && !needed.some((p) => req.user.permissionNames.has(p))) {
      throw new ForbiddenException(
        needed.length === 1 ? `Requires permission: ${needed[0]}` : `Requires one of the following permissions: ${needed.join(', ')}`,
      );
    }
    return true;
  }
}
