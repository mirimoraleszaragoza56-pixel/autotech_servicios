import { Injectable, signal } from '@angular/core';
import { ApiService } from './api.service';

export interface AuthUser {
  id_usuario: number;
  id_empleado: number;
  nombre_usuario: string;
  nombre: string;
  rol: string;
  modulos: string[];
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  user = signal<AuthUser | null>(null);
  private checked = false;

  constructor(private api: ApiService) {}

  async checkSession(): Promise<AuthUser | null> {
    if (this.checked && this.user()) {
      return this.user();
    }
    try {
      const res = await this.api.get<AuthUser>('/auth/me');
      this.user.set(res.success && res.data ? res.data : null);
    } catch {
      this.user.set(null);
    } finally {
      this.checked = true;
    }
    return this.user();
  }

  async login(nombre_usuario: string, contrasena: string) {
    const res = await this.api.post<AuthUser>('/auth/login', { nombre_usuario, contrasena });
    if (res.success && res.data) {
      this.user.set(res.data);
      this.checked = true;
    }
    return res;
  }

  async logout() {
    try {
      await this.api.post('/auth/logout');
    } finally {
      this.user.set(null);
      this.checked = true;
    }
  }

  hasModule(mod: string): boolean {
    const u = this.user();
    return Array.isArray(u?.modulos) && u!.modulos.includes(mod);
  }

  isRole(roleName: string): boolean {
    return (this.user()?.rol || '').toLowerCase() === roleName.toLowerCase();
  }
}
