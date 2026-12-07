import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = async (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const user = await auth.checkSession();

  if (!user) {
    return router.createUrlTree(['/login']);
  }

  const requiredModule = route.data?.['module'] as string | undefined;
  if (requiredModule && !auth.hasModule(requiredModule)) {
    return router.createUrlTree(['/dashboard']);
  }

  return true;
};

export const guestGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const user = await auth.checkSession();

  if (user) {
    return router.createUrlTree(['/dashboard']);
  }
  return true;
};
