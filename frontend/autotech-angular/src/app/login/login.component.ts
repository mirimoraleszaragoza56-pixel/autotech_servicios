import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="min-vh-100 d-flex align-items-center justify-content-center p-3" style="background: linear-gradient(135deg, #1B2A4A 0%, #2B4170 100%);">
      <div class="card border-0 shadow-lg w-100" style="max-width: 420px;">
        <div class="card-body p-4 p-md-5">
          <div class="text-center mb-4">
            <i class="bi bi-wrench-adjustable-circle-fill text-autotech" style="font-size: 2.8rem;"></i>
            <h3 class="fw-bold mt-2 mb-0" style="color: #1B2A4A;">AutoTech Servicios</h3>
            <p class="text-muted small mb-0">Sistema de gestión para taller mecánico</p>
          </div>

          <h5 class="fw-semibold mb-3">Iniciar sesión</h5>

          <div *ngIf="errorMsg" class="alert alert-danger py-2 small">
            <i class="bi bi-exclamation-circle-fill me-1"></i>{{ errorMsg }}
          </div>

          <form (ngSubmit)="submitLogin()" novalidate>
            <div class="mb-3">
              <label class="form-label small fw-semibold">Usuario</label>
              <input
                [(ngModel)]="nombreUsuario"
                name="nombreUsuario"
                type="text"
                class="form-control"
                [class.is-invalid]="fieldErrors['nombre_usuario']"
                placeholder="Ej. admin, recep, carlos"
                autocomplete="username"
              />
              <div class="invalid-feedback">{{ fieldErrors['nombre_usuario'] }}</div>
            </div>

            <div class="mb-4">
              <label class="form-label small fw-semibold">Contraseña</label>
              <input
                [(ngModel)]="contrasena"
                name="contrasena"
                type="password"
                class="form-control"
                [class.is-invalid]="fieldErrors['contrasena']"
                placeholder="••••••••"
                autocomplete="current-password"
              />
              <div class="invalid-feedback">{{ fieldErrors['contrasena'] }}</div>
            </div>

            <button type="submit" class="btn btn-autotech w-100 py-2 fw-semibold" [disabled]="loading">
              <span *ngIf="loading" class="spinner-border spinner-border-sm me-2"></span>
              Iniciar sesión
            </button>
          </form>

          <div class="mt-4 pt-3 border-top small text-muted">
            <div class="fw-semibold mb-1">Cuentas de demostración:</div>
            <div><code>admin</code> / <code>Admin2026</code> (Administrador)</div>
            <div><code>recep</code> / <code>Recep2026</code> (Recepcionista)</div>
            <div><code>carlos</code> / <code>Mecanico2026</code> (Mecánico)</div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class LoginComponent {
  nombreUsuario = '';
  contrasena = '';
  loading = false;
  errorMsg = '';
  fieldErrors: Record<string, string> = {};

  constructor(private auth: AuthService, private router: Router) {}

  async submitLogin() {
    this.errorMsg = '';
    this.fieldErrors = {};

    if (!this.nombreUsuario.trim()) {
      this.fieldErrors['nombre_usuario'] = 'Ingrese su nombre de usuario.';
    }
    if (!this.contrasena) {
      this.fieldErrors['contrasena'] = 'Ingrese su contraseña.';
    }
    if (Object.keys(this.fieldErrors).length > 0) return;

    this.loading = true;
    try {
      const res = await this.auth.login(this.nombreUsuario.trim(), this.contrasena);
      if (res.success) {
        this.router.navigateByUrl('/dashboard');
      } else {
        this.errorMsg = res.message || 'Usuario o contraseña incorrectos.';
        if (res.errors) this.fieldErrors = res.errors;
      }
    } catch {
      this.errorMsg = 'No se pudo conectar con el servidor. Verifica Apache/MySQL en XAMPP.';
    } finally {
      this.loading = false;
    }
  }
}
