import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';
import { AppLayoutComponent } from '../shared/app-layout.component';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-inventario',
  standalone: true,
  imports: [CommonModule, FormsModule, AppLayoutComponent],
  template: `
    <app-layout>
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h3 class="fw-bold mb-0">Inventario de refacciones</h3>
          <small class="text-muted">Control automático de existencias y alertas de reabastecimiento</small>
        </div>
        <button *ngIf="auth.isRole('Administrador')" class="btn btn-autotech btn-sm" (click)="abrirNueva()">
          <i class="bi bi-plus-lg me-1"></i> Nueva refacción
        </button>
      </div>

      <div *ngIf="hayStockBajo" class="alert alert-warning d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <i class="bi bi-exclamation-triangle-fill me-2"></i>
          <strong>Reabastecer stock bajo:</strong> Existen piezas en nivel mínimo o por debajo del mínimo.
        </div>
        <button *ngIf="auth.isRole('Administrador')" class="btn btn-autotech btn-sm" (click)="router.navigateByUrl('/compras')">
          Generar compra
        </button>
      </div>

      <div class="card border-0 shadow-sm mb-3">
        <div class="card-body py-2 row g-2">
          <div class="col-md-6">
            <input [(ngModel)]="buscar" (keyup.enter)="cargar()" class="form-control form-control-sm" placeholder="Buscar refacción por código o nombre..." />
          </div>
          <div class="col-md-4">
            <select [(ngModel)]="categoriaFiltro" (change)="cargar()" class="form-select form-select-sm">
              <option value="">Todas las categorías</option>
              <option *ngFor="let c of categorias" [value]="c.id_categoria">{{ c.nombre_categoria }}</option>
            </select>
          </div>
          <div class="col-md-2">
            <button class="btn btn-autotech btn-sm w-100" (click)="cargar()">Buscar</button>
          </div>
        </div>
      </div>

      <div class="card border-0 shadow-sm">
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0 small">
            <thead class="table-light">
              <tr>
                <th>Código</th>
                <th>Refacción</th>
                <th>Categoría</th>
                <th>Existencia</th>
                <th>Mínimo</th>
                <th>Precio venta</th>
                <th>Estado</th>
                <th *ngIf="auth.isRole('Administrador')" class="text-end">Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let r of refacciones">
                <td class="fw-bold">{{ r.codigo }}</td>
                <td>{{ r.nombre_refaccion }}</td>
                <td>{{ r.categoria }}</td>
                <td class="fw-bold">{{ r.existencia }}</td>
                <td>{{ r.existencia_minima }}</td>
                <td>{{ money(r.precio_venta) }}</td>
                <td>
                  <span *ngIf="r.estado_stock === 'bajo'" class="badge bg-danger">Stock bajo</span>
                  <span *ngIf="r.estado_stock === 'minimo'" class="badge bg-warning text-dark">En el mínimo</span>
                  <span *ngIf="r.estado_stock === 'disponible'" class="badge bg-success">Disponible</span>
                </td>
                <td *ngIf="auth.isRole('Administrador')" class="text-end">
                  <button class="btn btn-outline-secondary btn-sm py-0" (click)="abrirEditar(r)">Editar</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div *ngIf="showModal" class="modal d-block" style="background: rgba(0,0,0,0.45);">
        <div class="modal-dialog modal-lg">
          <div class="modal-content">
            <div class="modal-header bg-navy text-white">
              <h5 class="modal-title">{{ editandoId ? 'Editar refacción' : 'Nueva refacción' }}</h5>
              <button type="button" class="btn-close btn-close-white" (click)="showModal = false"></button>
            </div>
            <form (ngSubmit)="guardar()">
              <div class="modal-body row g-3">
                <div class="col-md-4">
                  <label class="form-label small">Código *</label>
                  <input [(ngModel)]="form.codigo" name="codigo" [disabled]="!!editandoId" class="form-control text-uppercase" [class.is-invalid]="errors['codigo']" required />
                  <div class="invalid-feedback">{{ errors['codigo'] }}</div>
                </div>
                <div class="col-md-8">
                  <label class="form-label small">Nombre *</label>
                  <input [(ngModel)]="form.nombre_refaccion" name="nombre_refaccion" class="form-control" required />
                </div>
                <div class="col-md-3" *ngIf="!editandoId">
                  <label class="form-label small">Existencia inicial *</label>
                  <input [(ngModel)]="form.existencia" name="existencia" type="number" min="0" class="form-control" required />
                </div>
                <div class="col-md-3">
                  <label class="form-label small">Existencia mínima *</label>
                  <input [(ngModel)]="form.existencia_minima" name="existencia_minima" type="number" min="0" class="form-control" required />
                </div>
                <div class="col-md-3">
                  <label class="form-label small">Precio compra *</label>
                  <input [(ngModel)]="form.precio_compra" name="precio_compra" type="number" step="0.01" min="0" class="form-control" required />
                </div>
                <div class="col-md-3">
                  <label class="form-label small">Precio venta *</label>
                  <input [(ngModel)]="form.precio_venta" name="precio_venta" type="number" step="0.01" min="0" class="form-control" [class.is-invalid]="errors['precio_venta']" required />
                  <div class="invalid-feedback">{{ errors['precio_venta'] }}</div>
                </div>
                <div class="col-md-6">
                  <label class="form-label small">Categoría *</label>
                  <select [(ngModel)]="form.id_categoria" name="id_categoria" class="form-select" required>
                    <option value="">Seleccione...</option>
                    <option *ngFor="let c of categorias" [value]="c.id_categoria">{{ c.nombre_categoria }}</option>
                  </select>
                </div>
                <div class="col-md-6">
                  <label class="form-label small">Proveedor principal *</label>
                  <select [(ngModel)]="form.id_proveedor" name="id_proveedor" class="form-select" required>
                    <option value="">Seleccione...</option>
                    <option *ngFor="let p of proveedores" [value]="p.id_proveedor">{{ p.nombre_empresa }}</option>
                  </select>
                </div>
              </div>
              <div class="modal-footer">
                <button type="button" class="btn btn-secondary btn-sm" (click)="showModal = false">Cancelar</button>
                <button type="submit" class="btn btn-autotech btn-sm">Guardar</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </app-layout>
  `,
})
export class InventarioComponent implements OnInit {
  refacciones: any[] = [];
  categorias: any[] = [];
  proveedores: any[] = [];
  buscar = '';
  categoriaFiltro = '';

  showModal = false;
  editandoId: number | null = null;
  errors: Record<string, string> = {};
  form: any = {};

  constructor(private api: ApiService, public auth: AuthService, public router: Router) {}

  get hayStockBajo() {
    return this.refacciones.some((r) => r.estado_stock === 'bajo' || r.estado_stock === 'minimo');
  }

  money(v: any) {
    return Number(v || 0).toLocaleString('es-MX', { style: 'currency', currency: 'MXN' });
  }

  async ngOnInit() {
    await this.cargar();
  }

  async cargar() {
    const qs = new URLSearchParams();
    if (this.buscar.trim()) qs.set('buscar', this.buscar.trim());
    if (this.categoriaFiltro) qs.set('categoria', this.categoriaFiltro);
    const res = await this.api.get(`/refacciones?${qs.toString()}`);
    if (res.success && res.data) {
      this.refacciones = res.data.refacciones;
      this.categorias = res.data.categorias;
    }
    if (this.auth.isRole('Administrador')) {
      const pRes = await this.api.get('/proveedores');
      if (pRes.success && pRes.data) this.proveedores = pRes.data.proveedores;
    }
  }

  abrirNueva() {
    this.editandoId = null;
    this.errors = {};
    this.form = {
      codigo: '', nombre_refaccion: '', existencia: 0, existencia_minima: 5,
      precio_compra: 0, precio_venta: 0, id_categoria: '', id_proveedor: '',
    };
    this.showModal = true;
  }

  abrirEditar(r: any) {
    this.editandoId = r.id_refaccion;
    this.errors = {};
    this.form = { ...r };
    this.showModal = true;
  }

  async guardar() {
    this.errors = {};
    const res = this.editandoId
      ? await this.api.put(`/refacciones/${this.editandoId}`, this.form)
      : await this.api.post('/refacciones', this.form);

    if (res.success) {
      this.showModal = false;
      await this.cargar();
      Swal.fire({ icon: 'success', title: res.message, timer: 1400, showConfirmButton: false });
    } else {
      this.errors = res.errors || {};
      Swal.fire({ icon: 'error', title: 'Error', text: res.message });
    }
  }
}
