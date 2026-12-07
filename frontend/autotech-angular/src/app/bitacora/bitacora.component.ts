import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AppLayoutComponent } from '../shared/app-layout.component';
import { ApiService } from '../core/api.service';

@Component({
  selector: 'app-bitacora',
  standalone: true,
  imports: [CommonModule, FormsModule, AppLayoutComponent],
  template: `
    <app-layout>
      <div class="mb-4">
        <h3 class="fw-bold mb-0">Bitácora de auditoría</h3>
        <small class="text-muted">Trazabilidad automática de sesiones y operaciones del sistema</small>
      </div>

      <div class="card border-0 shadow-sm mb-3">
        <div class="card-body py-2 row g-2 align-items-end">
          <div class="col-md-2">
            <label class="form-label small">Desde</label>
            <input [(ngModel)]="filtros.desde" type="date" class="form-control form-control-sm" />
          </div>
          <div class="col-md-2">
            <label class="form-label small">Hasta</label>
            <input [(ngModel)]="filtros.hasta" type="date" class="form-control form-control-sm" />
          </div>
          <div class="col-md-3">
            <label class="form-label small">Usuario</label>
            <select [(ngModel)]="filtros.id_usuario" class="form-select form-select-sm">
              <option value="">Todos</option>
              <option *ngFor="let u of usuarios" [value]="u.id_usuario">{{ u.nombre_usuario }}</option>
            </select>
          </div>
          <div class="col-md-3">
            <label class="form-label small">Acción</label>
            <select [(ngModel)]="filtros.accion" class="form-select form-select-sm">
              <option value="">Todas</option>
              <option value="LOGIN">LOGIN</option>
              <option value="LOGOUT">LOGOUT</option>
              <option value="INSERT">INSERT</option>
              <option value="UPDATE">UPDATE</option>
              <option value="DELETE">DELETE</option>
            </select>
          </div>
          <div class="col-md-2">
            <button class="btn btn-autotech btn-sm w-100" (click)="cargar(1)">Filtrar</button>
          </div>
        </div>
      </div>

      <div class="card border-0 shadow-sm">
        <div class="table-responsive">
          <table class="table table-sm table-hover align-middle mb-0 small">
            <thead class="table-light">
              <tr><th>Fecha y hora</th><th>Usuario</th><th>Acción</th><th>Tabla</th><th>ID Reg.</th><th>Detalle</th></tr>
            </thead>
            <tbody>
              <tr *ngFor="let r of registros">
                <td class="text-nowrap">{{ r.fecha_hora }}</td>
                <td><code>{{ r.usuario }}</code></td>
                <td><span class="badge bg-navy">{{ r.accion }}</span></td>
                <td>{{ r.tabla_afectada }}</td>
                <td>{{ r.id_registro ?? '—' }}</td>
                <td>{{ r.detalle || '—' }}</td>
              </tr>
              <tr *ngIf="registros.length === 0">
                <td colspan="6" class="text-center text-muted py-4">Sin movimientos registrados.</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="card-footer bg-white d-flex justify-content-between align-items-center small">
          <span>Total: {{ total }} registros</span>
          <div class="btn-group btn-group-sm">
            <button class="btn btn-outline-secondary" [disabled]="pagina <= 1" (click)="cargar(pagina - 1)">Anterior</button>
            <button class="btn btn-outline-secondary" [disabled]="pagina * 20 >= total" (click)="cargar(pagina + 1)">Siguiente</button>
          </div>
        </div>
      </div>
    </app-layout>
  `,
})
export class BitacoraComponent implements OnInit {
  registros: any[] = [];
  usuarios: any[] = [];
  total = 0;
  pagina = 1;
  filtros: any = { desde: '', hasta: '', id_usuario: '', accion: '' };

  constructor(private api: ApiService) {}

  async ngOnInit() {
    await this.cargar(1);
  }

  async cargar(pag = 1) {
    this.pagina = pag;
    const qs = new URLSearchParams({ pagina: String(pag) });
    if (this.filtros.desde) qs.set('desde', this.filtros.desde);
    if (this.filtros.hasta) qs.set('hasta', this.filtros.hasta);
    if (this.filtros.id_usuario) qs.set('id_usuario', this.filtros.id_usuario);
    if (this.filtros.accion) qs.set('accion', this.filtros.accion);

    const res = await this.api.get(`/bitacora?${qs.toString()}`);
    if (res.success && res.data) {
      this.registros = res.data.registros;
      this.total = res.data.total;
      this.usuarios = res.data.usuarios || [];
    }
  }
}
