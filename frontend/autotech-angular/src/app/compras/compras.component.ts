import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';
import { AppLayoutComponent } from '../shared/app-layout.component';
import { ApiService } from '../core/api.service';

@Component({
  selector: 'app-compras',
  standalone: true,
  imports: [CommonModule, FormsModule, AppLayoutComponent],
  template: `
    <app-layout>
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h3 class="fw-bold mb-0">Proveedores y compras</h3>
          <small class="text-muted">Reabastecimiento de almacén con actualización automática al recibir</small>
        </div>
        <div class="d-flex gap-2">
          <button class="btn btn-outline-secondary btn-sm" (click)="showProvModal = true">+ Nuevo proveedor</button>
          <button class="btn btn-autotech btn-sm" (click)="showCompraModal = true">+ Registrar compra</button>
        </div>
      </div>

      <div class="card border-0 shadow-sm mb-4">
        <div class="card-header bg-white fw-bold">Órdenes de compra</div>
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0 small">
            <thead class="table-light">
              <tr><th>Folio</th><th>Fecha</th><th>Proveedor</th><th>Partidas</th><th>Total</th><th>Estatus</th><th class="text-end">Acción</th></tr>
            </thead>
            <tbody>
              <tr *ngFor="let c of compras">
                <td class="fw-bold">{{ c.folio_compra }}</td>
                <td>{{ c.fecha_compra }}</td>
                <td>{{ c.proveedor }}</td>
                <td>{{ c.partidas?.length || 0 }} refacción(es)</td>
                <td class="fw-semibold">{{ money(c.total) }}</td>
                <td>
                  <span class="badge" [ngClass]="c.estatus === 'recibida' ? 'bg-success' : 'bg-warning text-dark'">{{ c.estatus }}</span>
                </td>
                <td class="text-end">
                  <button *ngIf="c.estatus === 'pendiente'" class="btn btn-success btn-sm py-0" (click)="recibirCompra(c)">Recibir</button>
                  <span *ngIf="c.estatus !== 'pendiente'" class="text-muted small">Completada</span>
                </td>
              </tr>
              <tr *ngIf="compras.length === 0">
                <td colspan="7" class="text-center text-muted py-4">No hay compras registradas aún.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="card border-0 shadow-sm">
        <div class="card-header bg-white fw-bold">Catálogo de proveedores</div>
        <div class="table-responsive">
          <table class="table table-sm align-middle mb-0 small">
            <thead class="table-light"><tr><th>Empresa</th><th>Contacto</th><th>Teléfono</th><th>Correo</th></tr></thead>
            <tbody>
              <tr *ngFor="let p of proveedores">
                <td class="fw-semibold">{{ p.nombre_empresa }}</td>
                <td>{{ p.nombre_contacto || '—' }}</td>
                <td>{{ p.telefono }}</td>
                <td>{{ p.correo || '—' }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Modal Proveedor -->
      <div *ngIf="showProvModal" class="modal d-block" style="background: rgba(0,0,0,0.45);">
        <div class="modal-dialog">
          <div class="modal-content">
            <div class="modal-header bg-navy text-white">
              <h5 class="modal-title">Nuevo proveedor</h5>
              <button type="button" class="btn-close btn-close-white" (click)="showProvModal = false"></button>
            </div>
            <form (ngSubmit)="guardarProveedor()">
              <div class="modal-body row g-3">
                <div class="col-12">
                  <label class="form-label small">Empresa *</label>
                  <input [(ngModel)]="provForm.nombre_empresa" name="nombre_empresa" class="form-control" required />
                </div>
                <div class="col-6">
                  <label class="form-label small">Contacto</label>
                  <input [(ngModel)]="provForm.nombre_contacto" name="nombre_contacto" class="form-control" />
                </div>
                <div class="col-6">
                  <label class="form-label small">Teléfono (10 dígitos) *</label>
                  <input [(ngModel)]="provForm.telefono" name="telefono" maxlength="10" class="form-control" required />
                </div>
                <div class="col-12">
                  <label class="form-label small">Correo</label>
                  <input [(ngModel)]="provForm.correo" name="correo" type="email" class="form-control" />
                </div>
                <div class="col-12">
                  <label class="form-label small">Dirección</label>
                  <input [(ngModel)]="provForm.direccion" name="direccion" class="form-control" />
                </div>
              </div>
              <div class="modal-footer">
                <button type="button" class="btn btn-secondary btn-sm" (click)="showProvModal = false">Cancelar</button>
                <button type="submit" class="btn btn-autotech btn-sm">Guardar proveedor</button>
              </div>
            </form>
          </div>
        </div>
      </div>

      <!-- Modal Nueva Compra -->
      <div *ngIf="showCompraModal" class="modal d-block" style="background: rgba(0,0,0,0.45);">
        <div class="modal-dialog modal-lg">
          <div class="modal-content">
            <div class="modal-header bg-navy text-white">
              <h5 class="modal-title">Registrar compra a proveedor</h5>
              <button type="button" class="btn-close btn-close-white" (click)="showCompraModal = false"></button>
            </div>
            <form (ngSubmit)="guardarCompra()">
              <div class="modal-body">
                <div class="mb-3">
                  <label class="form-label small">Proveedor *</label>
                  <select [(ngModel)]="compraForm.id_proveedor" name="id_proveedor" class="form-select" required>
                    <option value="">Seleccione proveedor...</option>
                    <option *ngFor="let p of proveedores" [value]="p.id_proveedor">{{ p.nombre_empresa }}</option>
                  </select>
                </div>
                <div *ngFor="let part of compraForm.partidas; let idx = index" class="row g-2 mb-2 align-items-end">
                  <div class="col-md-6">
                    <label class="form-label small">Refacción</label>
                    <select [(ngModel)]="part.id_refaccion" [name]="'ref_' + idx" class="form-select form-select-sm" required>
                      <option value="">Seleccione...</option>
                      <option *ngFor="let r of refacciones" [value]="r.id_refaccion">{{ r.codigo }} - {{ r.nombre_refaccion }}</option>
                    </select>
                  </div>
                  <div class="col-md-2">
                    <label class="form-label small">Cant.</label>
                    <input [(ngModel)]="part.cantidad" [name]="'cant_' + idx" type="number" min="1" class="form-control form-control-sm" required />
                  </div>
                  <div class="col-md-3">
                    <label class="form-label small">Costo unit.</label>
                    <input [(ngModel)]="part.costo_unitario" [name]="'costo_' + idx" type="number" step="0.01" min="0.01" class="form-control form-control-sm" required />
                  </div>
                  <div class="col-md-1">
                    <button type="button" class="btn btn-outline-danger btn-sm w-100" (click)="quitarPartida(idx)">×</button>
                  </div>
                </div>
                <button type="button" class="btn btn-outline-secondary btn-sm mt-1" (click)="agregarPartida()">+ Agregar renglón</button>
                <div class="text-end mt-3 fs-5 fw-bold">Total compra: {{ money(totalCompra) }}</div>
              </div>
              <div class="modal-footer">
                <button type="button" class="btn btn-secondary btn-sm" (click)="showCompraModal = false">Cancelar</button>
                <button type="submit" class="btn btn-autotech btn-sm">Guardar compra</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </app-layout>
  `,
})
export class ComprasComponent implements OnInit {
  proveedores: any[] = [];
  compras: any[] = [];
  refacciones: any[] = [];

  showProvModal = false;
  provForm: any = { nombre_empresa: '', nombre_contacto: '', telefono: '', correo: '', direccion: '' };

  showCompraModal = false;
  compraForm: any = { id_proveedor: '', partidas: [{ id_refaccion: '', cantidad: 1, costo_unitario: 100 }] };

  constructor(private api: ApiService) {}

  get totalCompra() {
    return this.compraForm.partidas.reduce((acc: number, p: any) => acc + Number(p.cantidad || 0) * Number(p.costo_unitario || 0), 0);
  }

  money(v: any) {
    return Number(v || 0).toLocaleString('es-MX', { style: 'currency', currency: 'MXN' });
  }

  async ngOnInit() {
    await this.cargar();
  }

  async cargar() {
    const [pRes, cRes, rRes] = await Promise.all([
      this.api.get('/proveedores'),
      this.api.get('/compras'),
      this.api.get('/refacciones'),
    ]);
    if (pRes.success && pRes.data) this.proveedores = pRes.data.proveedores;
    if (cRes.success && cRes.data) this.compras = cRes.data.compras;
    if (rRes.success && rRes.data) this.refacciones = rRes.data.refacciones;
  }

  async guardarProveedor() {
    const res = await this.api.post('/proveedores', this.provForm);
    if (res.success) {
      this.showProvModal = false;
      this.provForm = { nombre_empresa: '', nombre_contacto: '', telefono: '', correo: '', direccion: '' };
      await this.cargar();
      Swal.fire({ icon: 'success', title: 'Proveedor registrado', timer: 1400, showConfirmButton: false });
    } else {
      Swal.fire({ icon: 'error', title: 'Error', text: res.message });
    }
  }

  agregarPartida() {
    this.compraForm.partidas.push({ id_refaccion: '', cantidad: 1, costo_unitario: 100 });
  }

  quitarPartida(idx: number) {
    if (this.compraForm.partidas.length > 1) this.compraForm.partidas.splice(idx, 1);
  }

  async guardarCompra() {
    const res = await this.api.post('/compras', this.compraForm);
    if (res.success) {
      this.showCompraModal = false;
      this.compraForm = { id_proveedor: '', partidas: [{ id_refaccion: '', cantidad: 1, costo_unitario: 100 }] };
      await this.cargar();
      Swal.fire({ icon: 'success', title: `Compra ${res.data.folio_compra} registrada`, timer: 1500, showConfirmButton: false });
    } else {
      Swal.fire({ icon: 'error', title: 'Error', text: res.message });
    }
  }

  async recibirCompra(c: any) {
    const confirm = await Swal.fire({
      title: `¿Recibir compra ${c.folio_compra}?`,
      text: 'Se sumarán las refacciones al inventario automáticamente.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#198754',
      confirmButtonText: 'Sí, recibir pedido',
      cancelButtonText: 'Cancelar',
    });
    if (!confirm.isConfirmed) return;

    const res = await this.api.put(`/compras/${c.id_compra}/recibir`, {});
    if (res.success) {
      await this.cargar();
      Swal.fire({ icon: 'success', title: 'Inventario actualizado', timer: 1500, showConfirmButton: false });
    } else {
      Swal.fire({ icon: 'error', title: 'Error', text: res.message });
    }
  }
}
