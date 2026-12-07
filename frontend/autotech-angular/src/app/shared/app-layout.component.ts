import { Component, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import Swal from 'sweetalert2';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  template: `
    <div class="d-flex min-vh-100 flex-column flex-lg-row">
      <!-- Sidebar escritorio -->
      <aside class="bg-navy text-white d-none d-lg-flex flex-column p-3 flex-shrink-0" style="width: 245px;">
        <div class="d-flex align-items-center gap-2 pb-3 mb-3 border-bottom border-secondary">
          <i class="bi bi-wrench-adjustable-circle-fill text-autotech fs-3"></i>
          <div>
            <div class="fw-bold lh-1">AutoTech Servicios</div>
            <small class="text-white-50">{{ auth.user()?.rol }} · Angular</small>
          </div>
        </div>

        <ul class="nav nav-pills flex-column gap-1 flex-grow-1">
          <li *ngFor="let item of menuItems()" class="nav-item">
            <a
              [routerLink]="item.to"
              routerLinkActive="bg-autotech-active"
              class="nav-link text-white d-flex align-items-center gap-2 py-2"
            >
              <i class="bi" [ngClass]="item.icon"></i>
              <span>{{ item.label }}</span>
            </a>
          </li>
        </ul>

        <button class="btn btn-outline-light btn-sm mt-3 d-flex align-items-center justify-content-center gap-2" (click)="handleLogout()">
          <i class="bi bi-box-arrow-left"></i> Cerrar sesión
        </button>
      </aside>

      <!-- Contenedor principal -->
      <div class="flex-grow-1 d-flex flex-column min-w-0">
        <header class="bg-navy text-white px-3 py-2 d-flex align-items-center justify-content-between shadow-sm">
          <div class="d-flex align-items-center gap-2 d-lg-none">
            <i class="bi bi-wrench-adjustable-circle-fill text-autotech fs-4"></i>
            <span class="fw-bold">AutoTech Servicios</span>
          </div>
          <div class="d-none d-lg-block small text-white-50">
            Sistema de Gestión Integral para Taller Mecánico
          </div>
          <div class="d-flex align-items-center gap-3">
            <span class="small">
              <i class="bi bi-person-circle me-1"></i>
              <strong>{{ auth.user()?.nombre }}</strong>
              <span class="badge bg-secondary ms-1">{{ auth.user()?.rol }}</span>
            </span>
            <button class="btn btn-sm btn-outline-light d-lg-none" (click)="handleLogout()" title="Cerrar sesión">
              <i class="bi bi-box-arrow-right"></i>
            </button>
          </div>
        </header>

        <!-- Barra horizontal Tablet -->
        <nav class="bg-navy border-top border-secondary d-none d-md-flex d-lg-none overflow-auto px-2 py-1 gap-1">
          <a
            *ngFor="let item of menuItems()"
            [routerLink]="item.to"
            routerLinkActive="btn-autotech"
            class="btn btn-sm text-nowrap text-white"
          >
            <i class="bi me-1" [ngClass]="item.icon"></i>{{ item.label }}
          </a>
        </nav>

        <!-- Contenido -->
        <main class="p-3 p-md-4 flex-grow-1 pb-5 pb-md-4">
          <ng-content></ng-content>
        </main>

        <!-- Barra inferior Móvil -->
        <nav class="d-md-none fixed-bottom bg-white border-top shadow-sm d-flex justify-content-around py-2">
          <a
            *ngFor="let item of menuItems().slice(0, 5)"
            [routerLink]="item.to"
            routerLinkActive="text-autotech fw-bold"
            class="text-decoration-none text-center small text-secondary"
          >
            <i class="bi d-block fs-5" [ngClass]="item.icon"></i>
            <span style="font-size: 0.7rem;">{{ item.label.split(' ')[0] }}</span>
          </a>
        </nav>
      </div>
    </div>
  `,
})
export class AppLayoutComponent {
  private readonly allItems = [
    { key: 'dashboard', label: 'Inicio', icon: 'bi-house-door', to: '/dashboard' },
    { key: 'clientes', label: 'Clientes y vehículos', icon: 'bi-people', to: '/clientes' },
    { key: 'citas', label: 'Citas', icon: 'bi-calendar-event', to: '/citas' },
    { key: 'ordenes', label: 'Órdenes de servicio', icon: 'bi-clipboard2-check', to: '/ordenes' },
    { key: 'inventario', label: 'Inventario', icon: 'bi-box-seam', to: '/inventario' },
    { key: 'compras', label: 'Compras', icon: 'bi-cart3', to: '/compras' },
    { key: 'facturacion', label: 'Facturación', icon: 'bi-receipt', to: '/facturacion' },
    { key: 'reportes', label: 'Reportes', icon: 'bi-bar-chart-line', to: '/reportes' },
    { key: 'empleados', label: 'Personal', icon: 'bi-person-badge', to: '/empleados' },
    { key: 'bitacora', label: 'Bitácora', icon: 'bi-shield-check', to: '/bitacora' },
  ];

  menuItems = computed(() => this.allItems.filter((i) => this.auth.hasModule(i.key)));

  constructor(public auth: AuthService, private router: Router) {}

  async handleLogout() {
    const result = await Swal.fire({
      title: '¿Cerrar sesión?',
      text: 'Se registrará tu salida en la bitácora del sistema.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#C55A11',
      cancelButtonText: 'Cancelar',
      confirmButtonText: 'Sí, salir',
    });
    if (result.isConfirmed) {
      await this.auth.logout();
      this.router.navigateByUrl('/login');
    }
  }
}
