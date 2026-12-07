import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import Swal from 'sweetalert2';
import { AppLayoutComponent } from '../shared/app-layout.component';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-citas',
  standalone: true,
  imports: [CommonModule, FormsModule, AppLayoutComponent],
  template: `
    <app-layout>
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h3 class="fw-bold mb-0">Agenda de citas</h3>
          <small class="text-muted">Lunes a sábado de 9:00 a 17:00 h · Sin traslapes por mecánico</small>
        </div>
        <div class="d-flex align-items-center gap-2">
          <button class="btn btn-outline-secondary btn-sm" (click)="cambiarDia(-1)">‹ Anterior</button>
          <input [(ngModel)]="fecha" (change)="cargarCitas()" type="date" class="form-control form-control-sm" style="width: auto;" />
          <button class="btn btn-outline-secondary btn-sm" (click)="cambiarDia(1)">Siguiente ›</button>
          <button *ngIf="!auth.isRole('Mecanico')" class="btn btn-autotech btn-sm" (click)="abrirModalNuevaCita()">
            <i class="bi bi-calendar-plus me-1"></i> Nueva cita
          </button>
        </div>
      </div>

      <div class="card border-0 shadow-sm">
        <div class="table-responsive">
          <table class="table table-bordered align-middle mb-0 small">
            <thead class="table-light">
              <tr>
                <th style="width: 90px;">Hora</th>
                <th *ngFor="let m of mecanicos">{{ m.nombre_completo }}</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let h of horas">
                <td class="fw-bold text-center">{{ h }}</td>
                <td *ngFor="let m of mecanicos" style="min-width: 240px;">
                  <ng-container *ngIf="citaEnCelda(m.id_empleado, h) as cita; else libre">
                    <div class="p-2 rounded" [ngClass]="colorEstatus(cita.estatus)">
                      <div class="fw-bold">
                        {{ cita.cliente }}
                        <span *ngIf="cita.cliente_telefono" class="fw-normal opacity-75">· {{ cita.cliente_telefono }}</span>
                      </div>
                      <div class="fw-semibold">{{ cita.vehiculo }} ({{ cita.placas }})</div>
                      <div style="font-size: 0.76rem;" class="opacity-75">
                        Color: {{ cita.color || 'N/D' }} · Km: {{ formatKm(cita.kilometraje) }}
                      </div>
                      <div class="small mt-1">{{ cita.motivo }}</div>
                      <div class="mt-2 d-flex gap-1" *ngIf="!auth.isRole('Mecanico') && (cita.estatus === 'programada' || cita.estatus === 'confirmada')">
                        <button *ngIf="cita.estatus === 'programada'" class="btn btn-light btn-sm py-0 px-2" (click)="actualizarEstatusCita(cita, 'confirmada')">
                          Confirmar
                        </button>
                        <button class="btn btn-dark btn-sm py-0 px-2" (click)="actualizarEstatusCita(cita, 'cancelada')">
                          Cancelar
                        </button>
                      </div>
                    </div>
                  </ng-container>
                  <ng-template #libre><span class="text-muted small">Disponible</span></ng-template>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Modal Nueva Cita -->
      <div *ngIf="showModal" class="modal d-block" style="background: rgba(0,0,0,0.45);">
        <div class="modal-dialog modal-lg">
          <div class="modal-content">
            <div class="modal-header bg-navy text-white">
              <h5 class="modal-title">Agendar nueva cita con mecánico</h5>
              <button type="button" class="btn-close btn-close-white" (click)="showModal = false"></button>
            </div>
            <form (ngSubmit)="agendarCita()">
              <div class="modal-body row g-3">
                <div class="col-md-6">
                  <label class="form-label small fw-semibold">Cliente *</label>
                  <select [(ngModel)]="form.id_cliente" name="id_cliente" (change)="alCambiarCliente()" class="form-select" [class.is-invalid]="formErrors['id_cliente']" required>
                    <option value="">Seleccione un cliente...</option>
                    <option *ngFor="let c of clientesConAutos" [value]="c.id_cliente">{{ c.nombre }} ({{ c.telefono }})</option>
                  </select>
                  <div class="invalid-feedback">{{ formErrors['id_cliente'] }}</div>
                </div>

                <div class="col-md-6">
                  <label class="form-label small fw-semibold">Auto del cliente *</label>
                  <select [(ngModel)]="form.id_vehiculo" name="id_vehiculo" class="form-select" [class.is-invalid]="formErrors['id_vehiculo']" [disabled]="!form.id_cliente" required>
                    <option value="">{{ form.id_cliente ? 'Seleccione el auto del cliente...' : 'Primero elija un cliente' }}</option>
                    <option *ngFor="let v of vehiculosDelCliente" [value]="v.id_vehiculo">
                      {{ v.placas }} — {{ v.marca }} {{ v.modelo }} {{ v.anio }} ({{ v.color || 'Sin color' }})
                    </option>
                  </select>
                  <div class="invalid-feedback">{{ formErrors['id_vehiculo'] }}</div>
                </div>

                <div *ngIf="selectedVehiculo as sv" class="col-12">
                  <div class="alert alert-light border mb-0 py-2 px-3 small">
                    <div class="fw-bold text-autotech mb-1">
                      <i class="bi bi-car-front-fill me-1"></i>Datos del auto y cliente seleccionados
                    </div>
                    <div class="row g-2">
                      <div class="col-md-4"><strong>Cliente:</strong> {{ sv.cliente }}</div>
                      <div class="col-md-4"><strong>Teléfono:</strong> {{ sv.cliente_telefono || 'N/D' }}</div>
                      <div class="col-md-4"><strong>Correo:</strong> {{ sv.cliente_correo || 'N/D' }}</div>
                      <div class="col-md-4"><strong>Vehículo:</strong> {{ sv.marca }} {{ sv.modelo }} {{ sv.anio }}</div>
                      <div class="col-md-4"><strong>Placas:</strong> <span class="badge bg-navy">{{ sv.placas }}</span></div>
                      <div class="col-md-4"><strong>Color:</strong> {{ sv.color || 'No especificado' }}</div>
                      <div class="col-md-4"><strong>Kilometraje:</strong> {{ formatKm(sv.kilometraje) }} km</div>
                      <div class="col-md-8" *ngIf="sv.vin"><strong>VIN:</strong> <code>{{ sv.vin }}</code></div>
                    </div>
                  </div>
                </div>

                <div class="col-md-4">
                  <label class="form-label small fw-semibold">Mecánico *</label>
                  <select [(ngModel)]="form.id_empleado" name="id_empleado" class="form-select" [class.is-invalid]="formErrors['id_empleado']" required>
                    <option value="">Seleccione mecánico...</option>
                    <option *ngFor="let m of mecanicos" [value]="m.id_empleado">{{ m.nombre_completo }}</option>
                  </select>
                  <div class="invalid-feedback">{{ formErrors['id_empleado'] }}</div>
                </div>
                <div class="col-md-4">
                  <label class="form-label small fw-semibold">Fecha *</label>
                  <input [(ngModel)]="form.fecha" name="fecha" type="date" class="form-control" [class.is-invalid]="formErrors['fecha_hora']" required />
                </div>
                <div class="col-md-4">
                  <label class="form-label small fw-semibold">Hora *</label>
                  <select [(ngModel)]="form.hora" name="hora" class="form-select" [class.is-invalid]="formErrors['fecha_hora']">
                    <option *ngFor="let h of horas" [value]="h">{{ h }}</option>
                  </select>
                  <div class="invalid-feedback">{{ formErrors['fecha_hora'] }}</div>
                </div>
                <div class="col-12">
                  <label class="form-label small fw-semibold">Motivo de la visita *</label>
                  <textarea [(ngModel)]="form.motivo" name="motivo" rows="2" class="form-control" [class.is-invalid]="formErrors['motivo']" required></textarea>
                  <div class="invalid-feedback">{{ formErrors['motivo'] }}</div>
                </div>
              </div>
              <div class="modal-footer">
                <button type="button" class="btn btn-secondary btn-sm" (click)="showModal = false">Cancelar</button>
                <button type="submit" class="btn btn-autotech btn-sm">Guardar cita</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </app-layout>
  `,
})
export class CitasComponent implements OnInit {
  fecha = new Date().toISOString().slice(0, 10);
  mecanicos: any[] = [];
  citas: any[] = [];
  vehiculos: any[] = [];
  horas = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'];

  showModal = false;
  formErrors: Record<string, string> = {};
  form: any = {
    id_cliente: '', id_vehiculo: '', id_empleado: '',
    fecha: new Date().toISOString().slice(0, 10), hora: '09:00', motivo: '',
  };

  constructor(
    private api: ApiService,
    public auth: AuthService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  get clientesConAutos() {
    const map = new Map<number, any>();
    for (const v of this.vehiculos) {
      const id = Number(v.id_cliente);
      if (!map.has(id)) {
        map.set(id, { id_cliente: id, nombre: v.cliente, telefono: v.cliente_telefono || '' });
      }
    }
    return Array.from(map.values());
  }

  get vehiculosDelCliente() {
    if (!this.form.id_cliente) return [];
    return this.vehiculos.filter((v) => Number(v.id_cliente) === Number(this.form.id_cliente));
  }

  get selectedVehiculo() {
    return this.vehiculos.find((v) => Number(v.id_vehiculo) === Number(this.form.id_vehiculo));
  }

  async ngOnInit() {
    await Promise.all([this.cargarCitas(), this.cargarVehiculos()]);
    const q = this.route.snapshot.queryParams;
    if (!this.auth.isRole('Mecanico') && (q['id_cliente'] || q['id_vehiculo'])) {
      await this.abrirModalNuevaCita(q['id_cliente'], q['id_vehiculo']);
    }
  }

  formatKm(km: any) {
    return Number(km || 0).toLocaleString('es-MX');
  }

  async cargarCitas() {
    const res = await this.api.get(`/citas?fecha=${this.fecha}`);
    if (res.success && res.data) {
      this.mecanicos = res.data.mecanicos;
      this.citas = res.data.citas;
    }
  }

  async cargarVehiculos() {
    if (this.auth.isRole('Mecanico')) return;
    const res = await this.api.get('/vehiculos');
    if (res.success && res.data) this.vehiculos = res.data.vehiculos;
  }

  async abrirModalNuevaCita(idClientePre = '', idVehiculoPre = '') {
    this.formErrors = {};
    await this.cargarVehiculos();
    this.form = {
      id_cliente: idClientePre ? Number(idClientePre) : '',
      id_vehiculo: idVehiculoPre ? Number(idVehiculoPre) : '',
      id_empleado: '',
      fecha: this.fecha,
      hora: '09:00',
      motivo: '',
    };
    if (this.form.id_cliente && !this.form.id_vehiculo && this.vehiculosDelCliente.length === 1) {
      this.form.id_vehiculo = Number(this.vehiculosDelCliente[0].id_vehiculo);
    }
    this.showModal = true;
  }

  alCambiarCliente() {
    this.form.id_vehiculo = '';
    if (this.vehiculosDelCliente.length === 1) {
      this.form.id_vehiculo = Number(this.vehiculosDelCliente[0].id_vehiculo);
    }
  }

  cambiarDia(delta: number) {
    const d = new Date(`${this.fecha}T12:00:00`);
    d.setDate(d.getDate() + delta);
    this.fecha = d.toISOString().slice(0, 10);
    this.cargarCitas();
  }

  citaEnCelda(idMecanico: number, hora: string) {
    return this.citas.find((c) => Number(c.id_empleado) === Number(idMecanico) && c.hora === hora);
  }

  colorEstatus(estatus: string) {
    if (estatus === 'confirmada') return 'bg-success text-white';
    if (estatus === 'cancelada') return 'bg-danger text-white';
    if (estatus === 'cumplida') return 'bg-secondary text-white';
    return 'bg-warning text-dark';
  }

  async agendarCita() {
    this.formErrors = {};
    if (!this.selectedVehiculo) {
      this.formErrors['id_vehiculo'] = 'Seleccione un vehículo del cliente.';
      return;
    }
    const res = await this.api.post('/citas', {
      id_cliente: this.selectedVehiculo.id_cliente,
      id_vehiculo: this.selectedVehiculo.id_vehiculo,
      id_empleado: this.form.id_empleado,
      fecha_hora: `${this.form.fecha} ${this.form.hora}`,
      motivo: this.form.motivo,
    });
    if (res.success) {
      this.showModal = false;
      this.fecha = this.form.fecha;
      this.router.navigate([], { queryParams: {} });
      await this.cargarCitas();
      Swal.fire({ icon: 'success', title: 'Cita agendada', timer: 1500, showConfirmButton: false });
    } else {
      this.formErrors = res.errors || {};
      Swal.fire({ icon: 'error', title: 'No se pudo agendar', text: res.message });
    }
  }

  async actualizarEstatusCita(cita: any, nuevoEstatus: string) {
    const res = await this.api.put(`/citas/${cita.id_cita}`, { estatus: nuevoEstatus });
    if (res.success) {
      await this.cargarCitas();
      Swal.fire({ icon: 'success', title: 'Cita actualizada', timer: 1300, showConfirmButton: false });
    } else {
      Swal.fire({ icon: 'error', title: 'Error', text: res.message });
    }
  }
}
