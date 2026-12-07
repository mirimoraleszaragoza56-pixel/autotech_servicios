import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { AppLayoutComponent } from '../shared/app-layout.component';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, AppLayoutComponent],
  template: `
    <app-layout>
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h3 class="fw-bold mb-0">Dashboard principal</h3>
          <small class="text-muted">Resumen operativo de AutoTech Servicios</small>
        </div>
        <div class="d-flex gap-2">
          <button *ngIf="auth.hasModule('citas') && !auth.isRole('Mecanico')" class="btn btn-autotech btn-sm" (click)="router.navigateByUrl('/citas')">
            <i class="bi bi-calendar-plus me-1"></i> Nueva cita
          </button>
          <button *ngIf="auth.hasModule('ordenes') && !auth.isRole('Mecanico')" class="btn btn-autotech btn-sm" (click)="router.navigateByUrl('/ordenes')">
            <i class="bi bi-file-earmark-plus me-1"></i> Nueva orden
          </button>
        </div>
      </div>

      <div *ngIf="loading" class="text-center py-5">
        <div class="spinner-border text-autotech"></div>
      </div>

      <ng-container *ngIf="!loading">
        <div class="row g-3 mb-4">
          <div class="col-6 col-xl-3">
            <div class="card border-0 shadow-sm h-100">
              <div class="card-body">
                <div class="small text-muted">Órdenes activas</div>
                <div class="fs-2 fw-bold">{{ indicadores.ordenes_activas }}</div>
              </div>
            </div>
          </div>
          <div class="col-6 col-xl-3">
            <div class="card border-0 shadow-sm h-100">
              <div class="card-body">
                <div class="small text-muted">Citas del día</div>
                <div class="fs-2 fw-bold">{{ indicadores.citas_hoy }}</div>
              </div>
            </div>
          </div>
          <div class="col-6 col-xl-3">
            <div class="card border-0 shadow-sm h-100">
              <div class="card-body">
                <div class="small text-muted d-flex justify-content-between">
                  <span>Refacciones stock bajo</span>
                  <i class="bi bi-exclamation-triangle-fill text-warning"></i>
                </div>
                <div class="fs-2 fw-bold text-danger">{{ indicadores.stock_bajo }}</div>
              </div>
            </div>
          </div>
          <div class="col-6 col-xl-3" *ngIf="!auth.isRole('Mecanico')">
            <div class="card border-0 shadow-sm h-100">
              <div class="card-body">
                <div class="small text-muted">Ingresos del mes</div>
                <div class="fs-2 fw-bold text-success">{{ money(indicadores.ingresos_mes) }}</div>
              </div>
            </div>
          </div>
        </div>

        <div class="row g-4">
          <div class="col-lg-8">
            <div class="card border-0 shadow-sm h-100">
              <div class="card-header bg-white fw-bold d-flex justify-content-between align-items-center">
                <span>Órdenes recientes</span>
                <a routerLink="/ordenes" class="small text-autotech text-decoration-none">Ver todas →</a>
              </div>
              <div class="table-responsive">
                <table class="table table-hover align-middle mb-0 small">
                  <thead class="table-light">
                    <tr>
                      <th>Folio</th>
                      <th>Cliente</th>
                      <th>Vehículo</th>
                      <th>Mecánico</th>
                      <th>Estatus</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr *ngFor="let o of ordenesRecientes">
                      <td class="fw-bold">{{ o.folio }}</td>
                      <td>{{ o.cliente }}</td>
                      <td>{{ o.vehiculo }} <span class="text-muted">({{ o.placas }})</span></td>
                      <td>{{ o.mecanico }}</td>
                      <td>
                        <span class="badge" [ngClass]="'badge-' + o.estatus">{{ o.estatus.replace('_', ' ') }}</span>
                      </td>
                    </tr>
                    <tr *ngIf="ordenesRecientes.length === 0">
                      <td colspan="5" class="text-center text-muted py-3">No hay órdenes registradas.</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div class="col-lg-4">
            <div class="card border-0 shadow-sm h-100">
              <div class="card-header bg-white fw-bold">Alertas de inventario</div>
              <div class="card-body">
                <div *ngIf="alertasInventario.length === 0" class="text-muted small">
                  Todo el inventario está por encima del nivel mínimo.
                </div>
                <ul *ngIf="alertasInventario.length > 0" class="list-group list-group-flush mb-3">
                  <li *ngFor="let a of alertasInventario" class="list-group-item px-0 d-flex justify-content-between align-items-center">
                    <div>
                      <div class="fw-semibold small">{{ a.nombre_refaccion }}</div>
                      <small [ngClass]="a.estado_stock === 'bajo' ? 'text-danger' : 'text-warning'">
                        {{ a.estado_stock === 'bajo' ? 'Stock bajo' : 'En el mínimo' }} · {{ a.existencia }} disponibles
                      </small>
                    </div>
                    <span class="badge" [ngClass]="a.estado_stock === 'bajo' ? 'bg-danger' : 'bg-warning text-dark'">
                      Mín: {{ a.existencia_minima }}
                    </span>
                  </li>
                </ul>
                <button *ngIf="auth.hasModule('compras')" class="btn btn-autotech w-100 btn-sm" (click)="router.navigateByUrl('/compras')">
                  <i class="bi bi-cart-plus me-1"></i> Generar compra
                </button>
              </div>
            </div>
          </div>
        </div>
      </ng-container>
    </app-layout>
  `,
})
export class DashboardComponent implements OnInit {
  loading = true;
  indicadores = { ordenes_activas: 0, citas_hoy: 0, stock_bajo: 0, ingresos_mes: 0 };
  ordenesRecientes: any[] = [];
  alertasInventario: any[] = [];

  constructor(private api: ApiService, public auth: AuthService, public router: Router) {}

  async ngOnInit() {
    this.loading = true;
    try {
      const res = await this.api.get('/dashboard');
      if (res.success && res.data) {
        this.indicadores = res.data.indicadores;
        this.ordenesRecientes = res.data.ordenes_recientes;
        this.alertasInventario = res.data.alertas_inventario;
      }
    } finally {
      this.loading = false;
    }
  }

  money(v: any) {
    return Number(v || 0).toLocaleString('es-MX', { style: 'currency', currency: 'MXN' });
  }
}
