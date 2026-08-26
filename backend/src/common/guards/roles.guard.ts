import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { RoleType } from '../constants/roles.enum';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<(RoleType | string)[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const { user } = context.switchToHttp().getRequest();

    if (!user || !user.role) {
      throw new ForbiddenException('Access denied: User role information missing');
    }

    const userRoleName = typeof user.role === 'string' ? user.role : user.role.name;

    // SUPER_ADMIN has access to all resources
    if (userRoleName === RoleType.SUPER_ADMIN) {
      return true;
    }

    const hasRole = requiredRoles.some((role) => role === userRoleName);

    if (!hasRole) {
      throw new ForbiddenException(
        `Forbidden resource: Requires one of [${requiredRoles.join(', ')}] roles. Your role is ${userRoleName}.`,
      );
    }

    return true;
  }
}
