import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';
import { AppLayoutComponent } from '../shared/app-layout.component';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-ordenes',
  standalone: true,
  imports: [CommonModule, FormsModule, AppLayoutComponent],
  template: `
    <app-layout>
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h3 class="fw-bold mb-0">Órdenes de servicio</h3>
          <small class="text-muted">Control de servicios, refacciones, cálculo automático de IVA 16% y flujo de estatus</small>
        </div>
        <button *ngIf="!auth.isRole('Mecanico')" class="btn btn-autotech btn-sm" (click)="showNuevaModal = true">
          <i class="bi bi-file-earmark-plus me-1"></i> Nueva orden
        </button>
      </div>

      <div class="card border-0 shadow-sm mb-3">
        <div class="card-body py-2 row g-2 align-items-center">
          <div class="col-md-4">
            <input [(ngModel)]="filtroFolio" (keyup.enter)="cargarOrdenes()" class="form-control form-control-sm" placeholder="Buscar por folio (ej. OS-0001)" />
          </div>
          <div class="col-md-4">
            <select [(ngModel)]="filtroEstatus" (change)="cargarOrdenes()" class="form-select form-select-sm">
              <option value="">Todos los estatus</option>
              <option value="recibido">Recibido</option>
              <option value="en_diagnostico">En diagnóstico</option>
              <option value="en_proceso">En proceso</option>
              <option value="esperando_refaccion">Esperando refacción</option>
              <option value="terminado">Terminado</option>
              <option value="entregado">Entregado</option>
              <option value="cancelado">Cancelado</option>
            </select>
          </div>
          <div class="col-md-4 text-md-end">
            <button class="btn btn-autotech btn-sm" (click)="cargarOrdenes()">Filtrar</button>
          </div>
        </div>
      </div>

      <!-- Tabla escritorio -->
      <div class="card border-0 shadow-sm d-none d-md-block">
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0 small">
            <thead class="table-light">
              <tr>
                <th>Folio</th>
                <th>Cliente</th>
                <th>Vehículo</th>
                <th>Mecánico</th>
                <th>Total est.</th>
                <th>Estatus</th>
                <th class="text-end">Acción</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let o of ordenes">
                <td class="fw-bold">{{ o.folio }}</td>
                <td>{{ o.cliente }}</td>
                <td>{{ o.vehiculo }} <span class="text-muted">({{ o.placas }})</span></td>
                <td>{{ o.mecanico }}</td>
                <td class="fw-semibold">{{ money(o.totales?.total) }}</td>
                <td><span class="badge" [ngClass]="'badge-' + o.estatus">{{ o.estatus.replace('_', ' ') }}</span></td>
                <td class="text-end">
                  <button class="btn btn-autotech btn-sm py-0 px-2" (click)="abrirDetalle(o.id_orden)">Ver orden</button>
                </td>
              </tr>
              <tr *ngIf="ordenes.length === 0">
                <td colspan="7" class="text-center text-muted py-4">No hay órdenes con estos filtros.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Tarjetas móvil -->
      <div class="d-md-none d-flex flex-column gap-3">
        <div *ngFor="let o of ordenes" class="card border-0 shadow-sm">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-center mb-1">
              <strong>{{ o.folio }}</strong>
              <span class="badge" [ngClass]="'badge-' + o.estatus">{{ o.estatus.replace('_', ' ') }}</span>
            </div>
            <div class="small fw-semibold">{{ o.vehiculo }} ({{ o.placas }})</div>
            <div class="small text-muted mb-2">{{ o.cliente }} · {{ money(o.totales?.total) }}</div>
            <button class="btn btn-autotech btn-sm w-100" (click)="abrirDetalle(o.id_orden)">Ver y actualizar orden</button>
          </div>
        </div>
      </div>

      <!-- Modal Nueva Orden -->
      <div *ngIf="showNuevaModal" class="modal d-block" style="background: rgba(0,0,0,0.45);">
        <div class="modal-dialog">
          <div class="modal-content">
            <div class="modal-header bg-navy text-white">
              <h5 class="modal-title">Nueva orden de servicio</h5>
              <button type="button" class="btn-close btn-close-white" (click)="showNuevaModal = false"></button>
            </div>
            <form (ngSubmit)="crearOrden()">
              <div class="modal-body row g-3">
                <div class="col-12">
                  <label class="form-label small">Vehículo *</label>
                  <select [(ngModel)]="nuevaForm.id_vehiculo" name="id_vehiculo" (change)="alElegirVehiculo()" class="form-select" required>
                    <option value="">Seleccione vehículo...</option>
                    <option *ngFor="let v of vehiculos" [value]="v.id_vehiculo">
                      {{ v.placas }} — {{ v.marca }} {{ v.modelo }} ({{ v.cliente }})
                    </option>
                  </select>
                </div>
                <div class="col-6">
                  <label class="form-label small">Mecánico responsable *</label>
                  <select [(ngModel)]="nuevaForm.id_empleado" name="id_empleado" class="form-select" required>
                    <option value="">Seleccione...</option>
                    <option *ngFor="let m of mecanicos" [value]="m.id_empleado">{{ m.nombre_completo }}</option>
                  </select>
                </div>
                <div class="col-6">
                  <label class="form-label small">Kilometraje ingreso *</label>
                  <input [(ngModel)]="nuevaForm.kilometraje_ingreso" name="kilometraje_ingreso" type="number" min="0" class="form-control" required />
                </div>
                <div class="col-12">
                  <label class="form-label small">Fecha estimada de entrega</label>
                  <input [(ngModel)]="nuevaForm.fecha_estimada_entrega" name="fecha_estimada_entrega" type="date" class="form-control" />
                </div>
                <div class="col-12">
                  <label class="form-label small">Diagnóstico inicial</label>
                  <textarea [(ngModel)]="nuevaForm.diagnostico" name="diagnostico" rows="2" class="form-control"></textarea>
                </div>
              </div>
              <div class="modal-footer">
                <button type="button" class="btn btn-secondary btn-sm" (click)="showNuevaModal = false">Cancelar</button>
                <button type="submit" class="btn btn-autotech btn-sm">Crear orden</button>
              </div>
            </form>
          </div>
        </div>
      </div>

      <!-- Modal Detalle Completo -->
      <div *ngIf="ordenActiva" class="modal d-block" style="background: rgba(0,0,0,0.5);">
        <div class="modal-dialog modal-xl modal-dialog-scrollable">
          <div class="modal-content">
            <div class="modal-header bg-navy text-white">
              <div>
                <h5 class="modal-title mb-0">
                  Orden {{ ordenActiva.folio }}
                  <span class="badge ms-2" [ngClass]="'badge-' + ordenActiva.estatus">{{ ordenActiva.estatus.replace('_', ' ') }}</span>
                </h5>
                <small class="text-white-50">{{ ordenActiva.cliente }} · {{ ordenActiva.vehiculo }} ({{ ordenActiva.placas }}) · Mecánico: {{ ordenActiva.mecanico }}</small>
              </div>
              <button type="button" class="btn-close btn-close-white" (click)="ordenActiva = null"></button>
            </div>
            <div class="modal-body">
              <div class="row g-3 mb-3">
                <div class="col-md-8">
                  <label class="form-label small fw-semibold">Diagnóstico</label>
                  <textarea [(ngModel)]="ordenActiva.diagnostico" rows="2" class="form-control form-control-sm" [disabled]="esCerrada"></textarea>
                </div>
                <div class="col-md-4">
                  <div class="bg-light rounded p-3 h-100 small">
                    <div class="d-flex justify-content-between"><span>Subtotal:</span><strong>{{ money(ordenActiva.totales.subtotal) }}</strong></div>
                    <div class="d-flex justify-content-between"><span>IVA (16%):</span><strong>{{ money(ordenActiva.totales.iva) }}</strong></div>
                    <hr class="my-2" />
                    <div class="d-flex justify-content-between fs-6"><span>Total:</span><strong class="text-autotech">{{ money(ordenActiva.totales.total) }}</strong></div>
                  </div>
                </div>
              </div>

              <h6 class="fw-bold mt-3">Servicios</h6>
              <div *ngIf="!esCerrada" class="row g-2 mb-2">
                <div class="col-md-7">
                  <select [(ngModel)]="servForm.id_servicio" class="form-select form-select-sm">
                    <option value="">Agregar servicio del catálogo...</option>
                    <option *ngFor="let s of catalogoServicios" [value]="s.id_servicio">
                      {{ s.nombre_servicio }} ({{ money(s.precio_base) }})
                    </option>
                  </select>
                </div>
                <div class="col-md-2">
                  <input [(ngModel)]="servForm.cantidad" type="number" min="1" max="99" class="form-control form-control-sm" />
                </div>
                <div class="col-md-3">
                  <button class="btn btn-autotech btn-sm w-100" (click)="agregarServicio()">+ Agregar servicio</button>
                </div>
              </div>
              <table class="table table-sm table-bordered small">
                <thead class="table-light">
                  <tr><th>Descripción</th><th>Cant.</th><th>Precio</th><th>Importe</th><th *ngIf="!esCerrada"></th></tr>
                </thead>
                <tbody>
                  <tr *ngFor="let s of ordenActiva.servicios">
                    <td>{{ s.servicio }}</td>
                    <td>{{ s.cantidad }}</td>
                    <td>{{ money(s.precio_unitario) }}</td>
                    <td>{{ money(s.importe) }}</td>
                    <td *ngIf="!esCerrada" class="text-end">
                      <button class="btn btn-outline-danger btn-sm py-0" (click)="quitarServicio(s.id_detalle_servicio)">
                        <i class="bi bi-trash"></i>
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>

              <h6 class="fw-bold mt-3">Refacciones (descuento automático de inventario)</h6>
              <div *ngIf="!esCerrada" class="row g-2 mb-2">
                <div class="col-md-7">
                  <select [(ngModel)]="refForm.id_refaccion" class="form-select form-select-sm">
                    <option value="">Agregar refacción del almacén...</option>
                    <option *ngFor="let r of catalogoRefacciones" [value]="r.id_refaccion">
                      {{ r.codigo }} - {{ r.nombre_refaccion }} ({{ money(r.precio_venta) }} · Stock: {{ r.existencia }})
                    </option>
                  </select>
                </div>
                <div class="col-md-2">
                  <input [(ngModel)]="refForm.cantidad" type="number" min="1" max="99" class="form-control form-control-sm" />
                </div>
                <div class="col-md-3">
                  <button class="btn btn-autotech btn-sm w-100" (click)="agregarRefaccion()">+ Agregar refacción</button>
                </div>
              </div>
              <table class="table table-sm table-bordered small">
                <thead class="table-light">
                  <tr><th>Refacción</th><th>Cant.</th><th>Precio</th><th>Importe</th><th *ngIf="!esCerrada"></th></tr>
                </thead>
                <tbody>
                  <tr *ngFor="let r of ordenActiva.refacciones">
                    <td>{{ r.codigo }} - {{ r.refaccion }}</td>
                    <td>{{ r.cantidad }}</td>
                    <td>{{ money(r.precio_unitario) }}</td>
                    <td>{{ money(r.importe) }}</td>
                    <td *ngIf="!esCerrada" class="text-end">
                      <button class="btn btn-outline-danger btn-sm py-0" (click)="quitarRefaccion(r.id_detalle_refaccion)">
                        <i class="bi bi-trash"></i>
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div class="modal-footer d-flex flex-wrap justify-content-between gap-2">
              <div class="d-flex flex-wrap gap-1" *ngIf="auth.isRole('Administrador') || auth.isRole('Mecanico')">
                <button
                  *ngFor="let est of ordenActiva.estatus_permitidos"
                  class="btn btn-sm"
                  [ngClass]="est === 'cancelado' ? 'btn-outline-danger' : 'btn-outline-primary'"
                  (click)="cambiarEstatus(est)"
                >
                  Pasar a: {{ est.replace('_', ' ') }}
                </button>
              </div>
              <div class="d-flex gap-2">
                <button
                  *ngIf="!auth.isRole('Mecanico') && (ordenActiva.estatus === 'terminado' || ordenActiva.estatus === 'entregado') && !ordenActiva.id_factura"
                  class="btn btn-success btn-sm"
                  (click)="generarFactura()"
                >
                  <i class="bi bi-receipt me-1"></i> Generar factura
                </button>
                <span *ngIf="ordenActiva.folio_factura" class="badge bg-success align-self-center p-2">
                  Facturada: {{ ordenActiva.folio_factura }}
                </span>
                <button class="btn btn-secondary btn-sm" (click)="ordenActiva = null">Cerrar</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </app-layout>
  `,
})
export class OrdenesComponent implements OnInit {
  ordenes: any[] = [];
  filtroEstatus = '';
  filtroFolio = '';
  vehiculos: any[] = [];
  mecanicos: any[] = [];
  catalogoServicios: any[] = [];
  catalogoRefacciones: any[] = [];

  showNuevaModal = false;
  nuevaForm: any = { id_vehiculo: '', id_empleado: '', kilometraje_ingreso: 0, fecha_estimada_entrega: '', diagnostico: '' };

  ordenActiva: any = null;
  servForm: any = { id_servicio: '', cantidad: 1 };
  refForm: any = { id_refaccion: '', cantidad: 1 };

  constructor(private api: ApiService, public auth: AuthService, private router: Router) {}

  get esCerrada() {
    return this.ordenActiva && ['terminado', 'entregado', 'cancelado'].includes(this.ordenActiva.estatus);
  }

  money(v: any) {
    return Number(v || 0).toLocaleString('es-MX', { style: 'currency', currency: 'MXN' });
  }

  async ngOnInit() {
    await Promise.all([this.cargarOrdenes(), this.cargarCatalogos()]);
  }

  async cargarOrdenes() {
    const qs = new URLSearchParams({ estatus: this.filtroEstatus, folio: this.filtroFolio.trim(), pagina: '1' });
    const res = await this.api.get(`/ordenes?${qs.toString()}`);
    if (res.success && res.data) this.ordenes = res.data.ordenes;
  }

  async cargarCatalogos() {
    const [sRes, rRes, mRes] = await Promise.all([
      this.api.get('/servicios'),
      this.api.get('/refacciones'),
      this.api.get('/mecanicos'),
    ]);
    if (sRes.success && sRes.data) this.catalogoServicios = sRes.data.servicios;
    if (rRes.success && rRes.data) this.catalogoRefacciones = rRes.data.refacciones;
    if (mRes.success && mRes.data) this.mecanicos = mRes.data.mecanicos;
    if (!this.auth.isRole('Mecanico')) {
      const vRes = await this.api.get('/vehiculos');
      if (vRes.success && vRes.data) this.vehiculos = vRes.data.vehiculos;
    }
  }

  alElegirVehiculo() {
    const v = this.vehiculos.find((item) => Number(item.id_vehiculo) === Number(this.nuevaForm.id_vehiculo));
    if (v) this.nuevaForm.kilometraje_ingreso = Number(v.kilometraje);
  }

  async crearOrden() {
    const res = await this.api.post('/ordenes', this.nuevaForm);
    if (res.success) {
      this.showNuevaModal = false;
      this.nuevaForm = { id_vehiculo: '', id_empleado: '', kilometraje_ingreso: 0, fecha_estimada_entrega: '', diagnostico: '' };
      await this.cargarOrdenes();
      await this.abrirDetalle(res.data.id_orden);
      Swal.fire({ icon: 'success', title: `Orden ${res.data.folio} creada`, timer: 1500, showConfirmButton: false });
    } else {
      Swal.fire({ icon: 'error', title: 'Error', text: res.message });
    }
  }

  async abrirDetalle(idOrden: number) {
    const res = await this.api.get(`/ordenes/${idOrden}`);
    if (res.success) this.ordenActiva = res.data;
  }

  async agregarServicio() {
    if (!this.servForm.id_servicio) return;
    const res = await this.api.post(`/ordenes/${this.ordenActiva.id_orden}/servicios`, this.servForm);
    if (res.success) {
      this.servForm = { id_servicio: '', cantidad: 1 };
      await this.abrirDetalle(this.ordenActiva.id_orden);
      await this.cargarOrdenes();
    } else {
      Swal.fire({ icon: 'error', title: 'Error', text: res.message });
    }
  }

  async agregarRefaccion() {
    if (!this.refForm.id_refaccion) return;
    const res = await this.api.post(`/ordenes/${this.ordenActiva.id_orden}/refacciones`, this.refForm);
    if (res.success) {
      this.refForm = { id_refaccion: '', cantidad: 1 };
      await this.abrirDetalle(this.ordenActiva.id_orden);
      await this.cargarCatalogos();
      await this.cargarOrdenes();
      if (res.data.estado_stock === 'bajo' || res.data.estado_stock === 'minimo') {
        Swal.fire({ icon: 'warning', title: 'Alerta de inventario', text: `La refacción quedó en estado "${res.data.estado_stock}".` });
      }
    } else {
      Swal.fire({ icon: 'error', title: 'No se pudo agregar', text: res.message });
    }
  }

  async quitarServicio(idDetalle: number) {
    const res = await this.api.delete(`/ordenes/${this.ordenActiva.id_orden}/servicios/${idDetalle}`);
    if (res.success) {
      await this.abrirDetalle(this.ordenActiva.id_orden);
      await this.cargarOrdenes();
    }
  }

  async quitarRefaccion(idDetalle: number) {
    const res = await this.api.delete(`/ordenes/${this.ordenActiva.id_orden}/refacciones/${idDetalle}`);
    if (res.success) {
      await this.abrirDetalle(this.ordenActiva.id_orden);
      await this.cargarCatalogos();
      await this.cargarOrdenes();
    }
  }

  async cambiarEstatus(nuevoEstatus: string) {
    const res = await this.api.put(`/ordenes/${this.ordenActiva.id_orden}/estatus`, {
      estatus: nuevoEstatus,
      diagnostico: this.ordenActiva.diagnostico,
    });
    if (res.success) {
      await this.abrirDetalle(this.ordenActiva.id_orden);
      await this.cargarOrdenes();
      await this.cargarCatalogos();
      Swal.fire({ icon: 'success', title: `Estatus actualizado a ${nuevoEstatus.replace('_', ' ')}`, timer: 1400, showConfirmButton: false });
    } else {
      Swal.fire({ icon: 'error', title: 'Transición rechazada', text: res.message });
    }
  }

  async generarFactura() {
    const res = await this.api.post('/facturas', { id_orden: this.ordenActiva.id_orden });
    if (res.success) {
      await this.abrirDetalle(this.ordenActiva.id_orden);
      Swal.fire({ icon: 'success', title: `Factura ${res.data.folio_factura} generada`, confirmButtonColor: '#C55A11' })
        .then(() => this.router.navigateByUrl('/facturacion'));
    } else {
      Swal.fire({ icon: 'error', title: 'Error', text: res.message });
    }
  }
}
