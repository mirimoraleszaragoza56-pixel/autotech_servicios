import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import Swal from 'sweetalert2';
import { AppLayoutComponent } from '../shared/app-layout.component';
import { VehiculosService } from './vehiculos.service';

@Component({
  selector: 'app-vehiculos',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, AppLayoutComponent],
  template: `
    <app-layout>
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h3 class="fw-bold mb-0">Vehículos</h3>
          <small class="text-muted">Catálogo general de vehículos registrados y su historial de servicio</small>
        </div>
        <a routerLink="/clientes" class="btn btn-autotech btn-sm">
          <i class="bi bi-people me-1"></i> Ir a clientes y altas
        </a>
      </div>

      <div class="card border-0 shadow-sm mb-3">
        <div class="card-body py-2">
          <input
            [(ngModel)]="filtro"
            type="text"
            class="form-control form-control-sm"
            placeholder="Filtrar por placas, marca, modelo o propietario..."
          />
        </div>
      </div>

      <div class="card border-0 shadow-sm">
        <div class="card-body table-responsive">
          <table class="table table-hover align-middle small mb-0">
            <thead class="table-light">
              <tr>
                <th>Placas</th>
                <th>Vehículo</th>
                <th>Color / Km</th>
                <th>Propietario</th>
                <th class="text-end">Historial</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let v of vehiculosFiltrados()">
                <td><span class="badge bg-navy">{{ v.placas }}</span></td>
                <td class="fw-semibold">{{ v.marca }} {{ v.modelo }} {{ v.anio }}</td>
                <td>{{ v.color || '—' }} · {{ v.kilometraje || 0 }} km</td>
                <td>{{ v.cliente_nombre || v.propietario || '—' }}</td>
                <td class="text-end">
                  <button class="btn btn-outline-secondary btn-sm py-0" (click)="verHistorial(v.id_vehiculo)">
                    Ver historial
                  </button>
                </td>
              </tr>
              <tr *ngIf="vehiculosFiltrados().length === 0">
                <td colspan="5" class="text-center text-muted py-4">No se encontraron vehículos.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </app-layout>
  `,
})
export class VehiculosComponent implements OnInit {
  vehiculos: any[] = [];
  filtro = '';

  constructor(private vehiculosService: VehiculosService) {}

  async ngOnInit() {
    const res = await this.vehiculosService.listar();
    this.vehiculos = res.success && Array.isArray(res.data) ? res.data : [];
  }

  vehiculosFiltrados() {
    const q = this.filtro.trim().toLowerCase();
    if (!q) return this.vehiculos;
    return this.vehiculos.filter((v) =>
      `${v.placas || ''} ${v.marca || ''} ${v.modelo || ''} ${v.cliente_nombre || ''}`.toLowerCase().includes(q)
    );
  }

  async verHistorial(idVehiculo: number) {
    const res = await this.vehiculosService.historial(idVehiculo);
    const items = res.data?.historial || [];
    const html = items.length
      ? items.map((h: any) => `<div class="text-start small border-bottom py-1"><strong>${h.fecha_servicio || h.fecha || ''}</strong>: ${h.descripcion || h.observaciones || 'Servicio registrado'}</div>`).join('')
      : '<p class="text-muted small mb-0">Sin mantenimientos registrados aún.</p>';
    await Swal.fire({ title: 'Historial de mantenimiento', html, confirmButtonColor: '#C55A11' });
  }
}
