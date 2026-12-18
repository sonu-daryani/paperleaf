import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { config } from '../common/config';
import { toPublic } from '../common/serialize';

@Injectable()
export class AuthService {
  constructor(private readonly jwt: JwtService) {}

  hash(password: string) {
    return bcrypt.hash(password, 12);
  }

  verify(password: string, hash: string) {
    return bcrypt.compare(password, hash);
  }

  accessToken(email: string, roles: string[]) {
    return this.jwt.signAsync({ sub: email, roles }, { expiresIn: `${config.accessTokenMinutes}m` });
  }

  refreshToken(email: string, roles: string[]) {
    return this.jwt.signAsync({ sub: email, roles, type: 'refresh' }, { expiresIn: `${config.refreshTokenDays}d` });
  }

  async verifyRefresh(token: string): Promise<any | null> {
    try {
      const payload = await this.jwt.verifyAsync(token);
      return payload.type === 'refresh' ? payload : null;
    } catch {
      return null;
    }
  }

  cookieOptions(maxAgeSeconds?: number) {
    return {
      httpOnly: true,
      secure: config.isProduction,
      sameSite: config.cookieSameSite,
      domain: config.cookieDomain,
      path: '/',
      ...(maxAgeSeconds ? { maxAge: maxAgeSeconds * 1000 } : {}),
    };
  }
}

/** Shape returned by /auth/me and the users endpoints. */
export function formatUser(user: any) {
  const roles = (user.userRoles ?? []).map((ur: any) => formatRole(ur.role));

  const branchIds = [...new Set<number>([...(user.branchAssignments ?? []).map((a: any) => a.branchId), ...(user.branchId ? [user.branchId] : [])])].sort((a, b) => a - b);
  const subcentreIds = [...new Set<number>([...(user.subcentreAssignments ?? []).map((a: any) => a.subCentreId), ...(user.subCentreId ? [user.subCentreId] : [])])].sort((a, b) => a - b);
  const entityType = !branchIds.length && !subcentreIds.length ? 'hq' : branchIds.length && !subcentreIds.length ? 'branch' : subcentreIds.length && !branchIds.length ? 'subcentre' : 'multi';

  let branchPublicIds: string[] = (user.branchAssignments ?? []).map((a: any) => a.branch?.uuid).filter(Boolean);
  if (!branchPublicIds.length && user.branch) branchPublicIds = [user.branch.uuid];
  let subcentrePublicIds: string[] = (user.subcentreAssignments ?? []).map((a: any) => a.subCentre?.uuid).filter(Boolean);
  if (!subcentrePublicIds.length && user.subCentre) subcentrePublicIds = [user.subCentre.uuid];

  return {
    id: user.uuid,
    email: user.email,
    firstName: user.firstName ?? null,
    lastName: user.lastName ?? null,
    roles,
    entityType,
    branchId: branchIds[0] ?? null,
    subcentreId: subcentreIds[0] ?? null,
    branchIds: branchIds.length ? branchIds : null,
    subcentreIds: subcentreIds.length ? subcentreIds : null,
    branchPublicId: branchPublicIds[0] ?? null,
    subcentrePublicId: subcentrePublicIds[0] ?? null,
    branchPublicIds: branchPublicIds.length ? branchPublicIds : null,
    subcentrePublicIds: subcentrePublicIds.length ? subcentrePublicIds : null,
    locationContext: locationContext(user),
  };
}

function locationContext(user: any) {
  const fromSubCentre = (sc: any, branch: any) => {
    const zone = sc.zone;
    const state = zone?.state;
    const country = state?.country;
    return {
      countryId: country?.id ?? null,
      countryName: country?.name ?? null,
      stateId: state?.id ?? null,
      stateName: state?.name ?? null,
      zoneId: zone?.id ?? null,
      zoneName: zone?.name ?? null,
      subcentreId: sc.id,
      subcentreName: sc.name,
      branchId: branch?.id ?? null,
      branchName: branch?.name ?? null,
    };
  };
  if (user.branch?.subCentre) return fromSubCentre(user.branch.subCentre, user.branch);
  if (user.subCentre) return fromSubCentre(user.subCentre, null);
  return null;
}

export function formatRole(role: any) {
  const perms = role.rolePermissions;
  return {
    id: role.uuid,
    name: role.name,
    description: role.description ?? null,
    permissions: perms ? perms.map((rp: any) => toPublic(rp.permission)) : null,
  };
}
