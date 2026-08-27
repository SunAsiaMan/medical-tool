import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '@medical-compute/shared';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const { user } = context.switchToHttp().getRequest();
    if (!user) {
      return false;
    }

    const userTypeMap: Record<number, string> = {
      0: 'doctor',
      1: 'nurse',
      2: 'content_editor',
      3: 'content_admin',
      4: 'super_admin',
      5: 'auditor',
    };

    const role = userTypeMap[user.user_type];
    return requiredRoles.includes(role);
  }
}
