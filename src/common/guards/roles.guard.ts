import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!requiredRoles) {
      return true;
    }
    const { user } = context.switchToHttp().getRequest();
    if (!user || !user.role || !user.role.nome) {
      throw new ForbiddenException('Acesso negado: Perfil não identificado');
    }
    const hasRole = requiredRoles.includes(user.role.nome);
    if (!hasRole) {
      throw new ForbiddenException(
        `Acesso negado: Requer cargo [${requiredRoles.join(', ')}]`,
      );
    }
    return true;
  }
}
