import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import Swal from 'sweetalert2';
import { AppLayoutComponent } from '../shared/app-layout.component';
import { ProveedoresService } from './proveedores.service';

@Component({
  selector: 'app-proveedores',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, AppLayoutComponent],
  template: `
    <app-layout>
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h3 class="fw-bold mb-0">Proveedores</h3>
          <small class="text-muted">Catálogo de proveedores de refacciones e insumos</small>
        </div>
        <div class="d-flex gap-2">
          <a routerLink="/compras" class="btn btn-outline-secondary btn-sm">Ir a compras</a>
          <button class="btn btn-autotech btn-sm" (click)="showModal = true">+ Nuevo proveedor</button>
        </div>
      </div>

      <div class="card border-0 shadow-sm">
        <div class="table-responsive">
          <table class="table table-hover align-middle small mb-0">
            <thead class="table-light">
              <tr><th>Empresa</th><th>Contacto</th><th>Teléfono</th><th>Correo</th></tr>
            </thead>
            <tbody>
              <tr *ngFor="let p of proveedores">
                <td class="fw-semibold">{{ p.nombre_empresa }}</td>
                <td>{{ p.nombre_contacto || '—' }}</td>
                <td>{{ p.telefono }}</td>
                <td>{{ p.correo || '—' }}</td>
              </tr>
              <tr *ngIf="proveedores.length === 0">
                <td colspan="4" class="text-center text-muted py-4">No hay proveedores registrados.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div *ngIf="showModal" class="modal d-block" style="background: rgba(0,0,0,0.45);">
        <div class="modal-dialog">
          <div class="modal-content">
            <div class="modal-header bg-navy text-white">
              <h5 class="modal-title">Nuevo proveedor</h5>
              <button type="button" class="btn-close btn-close-white" (click)="showModal = false"></button>
            </div>
            <form (ngSubmit)="guardar()">
              <div class="modal-body row g-3">
                <div class="col-12">
                  <label class="form-label small">Empresa *</label>
                  <input [(ngModel)]="form.nombre_empresa" name="nombre_empresa" class="form-control" required />
                </div>
                <div class="col-6">
                  <label class="form-label small">Contacto</label>
                  <input [(ngModel)]="form.nombre_contacto" name="nombre_contacto" class="form-control" />
                </div>
                <div class="col-6">
                  <label class="form-label small">Teléfono *</label>
                  <input [(ngModel)]="form.telefono" name="telefono" class="form-control" required />
                </div>
                <div class="col-12">
                  <label class="form-label small">Correo</label>
                  <input [(ngModel)]="form.correo" name="correo" type="email" class="form-control" />
                </div>
              </div>
              <div class="modal-footer">
                <button type="button" class="btn btn-light btn-sm" (click)="showModal = false">Cancelar</button>
                <button type="submit" class="btn btn-autotech btn-sm">Guardar</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </app-layout>
  `,
})
export class ProveedoresComponent implements OnInit {
  proveedores: any[] = [];
  showModal = false;
  form = { nombre_empresa: '', nombre_contacto: '', telefono: '', correo: '' };

  constructor(private proveedoresService: ProveedoresService) {}

  async ngOnInit() {
    await this.cargar();
  }

  async cargar() {
    const res = await this.proveedoresService.listar();
    this.proveedores = res.success && Array.isArray(res.data) ? res.data : [];
  }

  async guardar() {
    const res = await this.proveedoresService.crear(this.form);
    if (!res.success) {
      await Swal.fire('Error', res.message || 'No se pudo registrar el proveedor.', 'error');
      return;
    }
    this.showModal = false;
    this.form = { nombre_empresa: '', nombre_contacto: '', telefono: '', correo: '' };
    await this.cargar();
    await Swal.fire('Registrado', 'Proveedor guardado correctamente.', 'success');
  }
}
