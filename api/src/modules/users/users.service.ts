import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';
import { resolvePk } from '../../common/resolve';
import { AuthService } from '../../auth/auth.service';
import { userInclude } from '../../auth/auth.guard';

export const userFullInclude = {
  ...userInclude,
  branch: { include: { subCentre: { include: { zone: { include: { state: { include: { country: true } } } } } } } },
  subCentre: { include: { zone: { include: { state: { include: { country: true } } } } } },
};

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auth: AuthService,
  ) {}

  async findOne(id: number) {
    const user = await this.prisma.user.findFirst({ where: { id, deletedAt: null }, include: userFullInclude });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  private async refs(model: 'branch' | 'subCentre', values: any, label: string): Promise<number[]> {
    const list: any[] = Array.isArray(values) ? values : values ? [values] : [];
    const out = new Set<number>();
    for (const v of list) {
      if (v === null || v === undefined || String(v).trim() === '') continue;
      out.add(await resolvePk(this.prisma, model, v, `${label} not found`));
    }
    return [...out].sort((a, b) => a - b);
  }

  private async replaceAssignments(userId: number, body: any) {
    const branchIds = await this.refs('branch', body.branchIds ?? body.branchId, 'Branch');
    const subIds = await this.refs('subCentre', body.subcentreIds ?? body.subcentreId, 'Sub-centre');
    await this.prisma.userBranchAssignment.deleteMany({ where: { userId } });
    await this.prisma.userSubCentreAssignment.deleteMany({ where: { userId } });
    if (branchIds.length) await this.prisma.userBranchAssignment.createMany({ data: branchIds.map((branchId) => ({ userId, branchId })) });
    if (subIds.length) await this.prisma.userSubCentreAssignment.createMany({ data: subIds.map((subCentreId) => ({ userId, subCentreId })) });
    await this.prisma.user.update({ where: { id: userId }, data: { branchId: branchIds[0] ?? null, subCentreId: subIds[0] ?? null } });
  }

  async create(body: any) {
    const email = String(body.email ?? '').trim();
    if (await this.prisma.user.findFirst({ where: { email } })) throw new BadRequestException('Email already registered');

    const roleNames: string[] = body.role_names ?? ['user'];
    const roles = await this.prisma.role.findMany({ where: { name: { in: roleNames }, deletedAt: null } });
    for (const name of roleNames) {
      if (!roles.find((r) => r.name === name)) throw new BadRequestException(`Role '${name}' does not exist`);
    }

    const user = await this.prisma.user.create({
      data: {
        email,
        hashedPassword: await this.auth.hash(String(body.password)),
        firstName: body.firstName ?? null,
        lastName: body.lastName ?? null,
      },
    });
    await this.replaceAssignments(user.id, body);
    await this.prisma.userRole.createMany({ data: roles.map((r) => ({ userId: user.id, roleId: r.id })) });
    return this.findOne(user.id);
  }

  async update(id: number, body: any) {
    await this.findOne(id);
    const data: any = {};
    if (body.firstName !== undefined && body.firstName !== null) data.firstName = body.firstName;
    if (body.lastName !== undefined && body.lastName !== null) data.lastName = body.lastName;
    if (Object.keys(data).length) await this.prisma.user.update({ where: { id }, data });
    const touchesEntity = ['branchIds', 'subcentreIds', 'branchId', 'subcentreId'].some((k) => k in body);
    if (touchesEntity) await this.replaceAssignments(id, body);
    return this.findOne(id);
  }

  async setRoles(id: number, roleNames: string[]) {
    await this.findOne(id);
    const roles = await this.prisma.role.findMany({ where: { name: { in: roleNames }, deletedAt: null } });
    for (const name of roleNames) {
      if (!roles.find((r) => r.name === name)) throw new BadRequestException(`Role '${name}' does not exist`);
    }
    await this.prisma.userRole.deleteMany({ where: { userId: id } });
    await this.prisma.userRole.createMany({ data: roles.map((r) => ({ userId: id, roleId: r.id })) });
    return this.findOne(id);
  }

  async removeRoles(id: number, roleNames: string[]) {
    await this.findOne(id);
    const roles = await this.prisma.role.findMany({ where: { name: { in: roleNames } } });
    if (roles.length) await this.prisma.userRole.deleteMany({ where: { userId: id, roleId: { in: roles.map((r) => r.id) } } });
    return this.findOne(id);
  }

  async remove(id: number) {
    await this.findOne(id);
    await this.prisma.user.update({ where: { id }, data: { deletedAt: new Date() } });
  }
}
