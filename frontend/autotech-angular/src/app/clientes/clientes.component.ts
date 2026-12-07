import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';
import { AppLayoutComponent } from '../shared/app-layout.component';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-clientes',
  standalone: true,
  imports: [CommonModule, FormsModule, AppLayoutComponent],
  template: `
    <app-layout>
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h3 class="fw-bold mb-0">Clientes y vehículos</h3>
          <small class="text-muted">Búsqueda por nombre, teléfono o placas con historial cronológico</small>
        </div>
        <button class="btn btn-autotech btn-sm" (click)="abrirNuevoCliente()">
          <i class="bi bi-person-plus me-1"></i> Nuevo cliente
        </button>
      </div>

      <div class="card border-0 shadow-sm mb-3">
        <div class="card-body py-2">
          <div class="input-group input-group-sm">
            <input
              [(ngModel)]="buscar"
              (keyup.enter)="cargarClientes()"
              type="text"
              class="form-control"
              placeholder="Buscar por nombre, apellidos, teléfono o placas..."
            />
            <button class="btn btn-autotech" (click)="cargarClientes()">
              <i class="bi bi-search me-1"></i> Buscar
            </button>
          </div>
        </div>
      </div>

      <div class="card border-0 shadow-sm">
        <div class="card-body table-responsive">
          <table class="table table-hover align-middle small w-100">
            <thead class="table-light">
              <tr>
                <th>Cliente</th>
                <th>Teléfono</th>
                <th>Vehículos registrados</th>
                <th class="text-end">Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let c of clientes">
                <td>
                  <div class="fw-semibold">{{ c.nombre }} {{ c.apellidos }}</div>
                  <small class="text-muted">{{ c.correo || 'Sin correo' }}</small>
                </td>
                <td>{{ c.telefono }}</td>
                <td>
                  <div *ngIf="c.lista_vehiculos?.length; else sinAutos" class="d-flex flex-column gap-2">
                    <div *ngFor="let v of c.lista_vehiculos" class="border rounded p-2 bg-light">
                      <div class="d-flex flex-wrap align-items-center justify-content-between gap-2">
                        <div>
                          <span class="badge bg-navy me-1">{{ v.placas }}</span>
                          <strong>{{ v.marca }} {{ v.modelo }} {{ v.anio }}</strong>
                        </div>
                        <div class="d-flex gap-2">
                          <button class="btn btn-autotech btn-sm py-0 px-2" (click)="irAAgendarCita(c.id_cliente, v.id_vehiculo)">
                            <i class="bi bi-calendar-plus me-1"></i>Agendar cita
                          </button>
                          <button class="btn btn-outline-secondary btn-sm py-0 px-2" (click)="verHistorial(v.id_vehiculo)">
                            Historial
                          </button>
                        </div>
                      </div>
                      <div class="text-muted mt-1" style="font-size: 0.78rem;">
                        <span>Color: <strong>{{ v.color || 'No especificado' }}</strong></span>
                        <span class="mx-1">·</span>
                        <span>Km: <strong>{{ formatKm(v.kilometraje) }} km</strong></span>
                        <span *ngIf="v.vin" class="ms-1">· VIN: <code>{{ v.vin }}</code></span>
                      </div>
                    </div>
                  </div>
                  <ng-template #sinAutos><span class="text-muted">Sin vehículos</span></ng-template>
                </td>
                <td class="text-end text-nowrap">
                  <button class="btn btn-outline-primary btn-sm me-1" (click)="abrirNuevoVehiculo(c)">+ Auto</button>
                  <button class="btn btn-outline-secondary btn-sm me-1" (click)="abrirEditarCliente(c)">Editar</button>
                  <button *ngIf="auth.isRole('Administrador')" class="btn btn-outline-danger btn-sm" (click)="eliminarCliente(c)">Eliminar</button>
                </td>
              </tr>
              <tr *ngIf="clientes.length === 0">
                <td colspan="4" class="text-center text-muted py-4">No se encontraron clientes.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Modal Cliente -->
      <div *ngIf="showClienteModal" class="modal d-block" style="background: rgba(0,0,0,0.45);">
        <div class="modal-dialog">
          <div class="modal-content">
            <div class="modal-header bg-navy text-white">
              <h5 class="modal-title">{{ editandoId ? 'Editar cliente' : 'Nuevo cliente' }}</h5>
              <button type="button" class="btn-close btn-close-white" (click)="showClienteModal = false"></button>
            </div>
            <form (ngSubmit)="guardarCliente()">
              <div class="modal-body row g-3">
                <div class="col-6">
                  <label class="form-label small">Nombre *</label>
                  <input [(ngModel)]="clienteForm.nombre" name="nombre" class="form-control" [class.is-invalid]="clienteErrors['nombre']" required />
                  <div class="invalid-feedback">{{ clienteErrors['nombre'] }}</div>
                </div>
                <div class="col-6">
                  <label class="form-label small">Apellidos *</label>
                  <input [(ngModel)]="clienteForm.apellidos" name="apellidos" class="form-control" [class.is-invalid]="clienteErrors['apellidos']" required />
                  <div class="invalid-feedback">{{ clienteErrors['apellidos'] }}</div>
                </div>
                <div class="col-6">
                  <label class="form-label small">Teléfono (10 dígitos) *</label>
                  <input [(ngModel)]="clienteForm.telefono" name="telefono" maxlength="10" class="form-control" [class.is-invalid]="clienteErrors['telefono']" required />
                  <div class="invalid-feedback">{{ clienteErrors['telefono'] }}</div>
                </div>
                <div class="col-6">
                  <label class="form-label small">Correo</label>
                  <input [(ngModel)]="clienteForm.correo" name="correo" type="email" class="form-control" [class.is-invalid]="clienteErrors['correo']" />
                  <div class="invalid-feedback">{{ clienteErrors['correo'] }}</div>
                </div>
                <div class="col-12">
                  <label class="form-label small">Dirección</label>
                  <input [(ngModel)]="clienteForm.direccion" name="direccion" class="form-control" [class.is-invalid]="clienteErrors['direccion']" />
                  <div class="invalid-feedback">{{ clienteErrors['direccion'] }}</div>
                </div>
              </div>
              <div class="modal-footer">
                <button type="button" class="btn btn-secondary btn-sm" (click)="showClienteModal = false">Cancelar</button>
                <button type="submit" class="btn btn-autotech btn-sm">Guardar</button>
              </div>
            </form>
          </div>
        </div>
      </div>

      <!-- Modal Vehículo -->
      <div *ngIf="showVehiculoModal" class="modal d-block" style="background: rgba(0,0,0,0.45);">
        <div class="modal-dialog">
          <div class="modal-content">
            <div class="modal-header bg-navy text-white">
              <h5 class="modal-title">Registrar vehículo</h5>
              <button type="button" class="btn-close btn-close-white" (click)="showVehiculoModal = false"></button>
            </div>
            <form (ngSubmit)="guardarVehiculo()">
              <div class="modal-body row g-3">
                <div class="col-6">
                  <label class="form-label small">Marca *</label>
                  <select [(ngModel)]="vehiculoForm.id_marca" name="id_marca" (change)="cargarModelos()" class="form-select" required>
                    <option value="">Seleccione marca...</option>
                    <option *ngFor="let m of marcas" [value]="m.id_marca">{{ m.nombre_marca }}</option>
                  </select>
                </div>
                <div class="col-6">
                  <label class="form-label small">Modelo *</label>
                  <select [(ngModel)]="vehiculoForm.id_modelo" name="id_modelo" class="form-select" [class.is-invalid]="vehiculoErrors['id_modelo']" required>
                    <option value="">Seleccione modelo...</option>
                    <option *ngFor="let mo of modelos" [value]="mo.id_modelo">{{ mo.nombre_modelo }}</option>
                  </select>
                  <div class="invalid-feedback">{{ vehiculoErrors['id_modelo'] }}</div>
                </div>
                <div class="col-6">
                  <label class="form-label small">Placas *</label>
                  <input [(ngModel)]="vehiculoForm.placas" name="placas" class="form-control text-uppercase" [class.is-invalid]="vehiculoErrors['placas']" placeholder="ABC-123-A" required />
                  <div class="invalid-feedback">{{ vehiculoErrors['placas'] }}</div>
                </div>
                <div class="col-6">
                  <label class="form-label small">Año *</label>
                  <input [(ngModel)]="vehiculoForm.anio" name="anio" type="number" class="form-control" [class.is-invalid]="vehiculoErrors['anio']" required />
                  <div class="invalid-feedback">{{ vehiculoErrors['anio'] }}</div>
                </div>
                <div class="col-6">
                  <label class="form-label small">Color</label>
                  <input [(ngModel)]="vehiculoForm.color" name="color" class="form-control" />
                </div>
                <div class="col-6">
                  <label class="form-label small">Kilometraje *</label>
                  <input [(ngModel)]="vehiculoForm.kilometraje" name="kilometraje" type="number" min="0" class="form-control" [class.is-invalid]="vehiculoErrors['kilometraje']" required />
                  <div class="invalid-feedback">{{ vehiculoErrors['kilometraje'] }}</div>
                </div>
                <div class="col-12">
                  <label class="form-label small">VIN (opcional, 17 caracteres)</label>
                  <input [(ngModel)]="vehiculoForm.vin" name="vin" maxlength="17" class="form-control text-uppercase" [class.is-invalid]="vehiculoErrors['vin']" />
                  <div class="invalid-feedback">{{ vehiculoErrors['vin'] }}</div>
                </div>
              </div>
              <div class="modal-footer">
                <button type="button" class="btn btn-secondary btn-sm" (click)="showVehiculoModal = false">Cancelar</button>
                <button type="submit" class="btn btn-autotech btn-sm">Guardar vehículo</button>
              </div>
            </form>
          </div>
        </div>
      </div>

      <!-- Modal Historial -->
      <div *ngIf="historialData" class="modal d-block" style="background: rgba(0,0,0,0.45);">
        <div class="modal-dialog modal-lg">
          <div class="modal-content">
            <div class="modal-header bg-navy text-white">
              <h5 class="modal-title">
                Historial — {{ historialData.vehiculo.placas }} ({{ historialData.vehiculo.marca }} {{ historialData.vehiculo.modelo }})
              </h5>
              <button type="button" class="btn-close btn-close-white" (click)="historialData = null"></button>
            </div>
            <div class="modal-body">
              <div *ngIf="historialData.historial.length === 0" class="alert alert-info mb-0">
                Este vehículo aún no tiene servicios registrados.
              </div>
              <div *ngIf="historialData.historial.length > 0" class="list-group">
                <div *ngFor="let h of historialData.historial" class="list-group-item">
                  <div class="d-flex justify-content-between">
                    <strong>{{ h.folio }} · {{ h.kilometraje }} km</strong>
                    <small class="text-muted">{{ h.fecha }}</small>
                  </div>
                  <p class="mb-1 small">{{ h.resumen }}</p>
                  <small class="text-muted">Atendido por: {{ h.mecanico }}</small>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </app-layout>
  `,
})
export class ClientesComponent implements OnInit {
  clientes: any[] = [];
  buscar = '';
  marcas: any[] = [];
  modelos: any[] = [];

  showClienteModal = false;
  editandoId: number | null = null;
  clienteErrors: Record<string, string> = {};
  clienteForm: any = { nombre: '', apellidos: '', telefono: '', correo: '', direccion: '' };

  showVehiculoModal = false;
  vehiculoErrors: Record<string, string> = {};
  vehiculoForm: any = {
    id_cliente: '', id_marca: '', id_modelo: '', placas: '', vin: '', anio: new Date().getFullYear(), color: '', kilometraje: 0,
  };

  historialData: any = null;

  constructor(private api: ApiService, public auth: AuthService, private router: Router) {}

  async ngOnInit() {
    await Promise.all([this.cargarClientes(), this.cargarMarcas()]);
  }

  formatKm(km: any) {
    return Number(km || 0).toLocaleString('es-MX');
  }

  async cargarClientes() {
    const q = encodeURIComponent(this.buscar.trim());
    const res = await this.api.get(`/clientes?buscar=${q}&pagina=1`);
    if (res.success && res.data) this.clientes = res.data.clientes;
  }

  async cargarMarcas() {
    const res = await this.api.get('/marcas');
    if (res.success && res.data) this.marcas = res.data.marcas;
  }

  async cargarModelos() {
    this.modelos = [];
    this.vehiculoForm.id_modelo = '';
    if (!this.vehiculoForm.id_marca) return;
    const res = await this.api.get(`/modelos?id_marca=${this.vehiculoForm.id_marca}`);
    if (res.success && res.data) this.modelos = res.data.modelos;
  }

  abrirNuevoCliente() {
    this.editandoId = null;
    this.clienteErrors = {};
    this.clienteForm = { nombre: '', apellidos: '', telefono: '', correo: '', direccion: '' };
    this.showClienteModal = true;
  }

  abrirEditarCliente(cli: any) {
    this.editandoId = cli.id_cliente;
    this.clienteErrors = {};
    this.clienteForm = {
      nombre: cli.nombre, apellidos: cli.apellidos, telefono: cli.telefono,
      correo: cli.correo || '', direccion: cli.direccion || '',
    };
    this.showClienteModal = true;
  }

  async guardarCliente() {
    this.clienteErrors = {};
    const res = this.editandoId
      ? await this.api.put(`/clientes/${this.editandoId}`, this.clienteForm)
      : await this.api.post('/clientes', this.clienteForm);

    if (res.success) {
      this.showClienteModal = false;
      await this.cargarClientes();
      Swal.fire({ icon: 'success', title: res.message, timer: 1500, showConfirmButton: false });
    } else {
      this.clienteErrors = res.errors || {};
      Swal.fire({ icon: 'error', title: 'Error', text: res.message });
    }
  }

  async eliminarCliente(cli: any) {
    const confirm = await Swal.fire({
      title: `¿Eliminar a ${cli.nombre} ${cli.apellidos}?`,
      text: 'Solo se puede eliminar si no tiene vehículos registrados.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#dc3545',
      confirmButtonText: 'Eliminar',
      cancelButtonText: 'Cancelar',
    });
    if (!confirm.isConfirmed) return;

    const res = await this.api.delete(`/clientes/${cli.id_cliente}`);
    if (res.success) {
      await this.cargarClientes();
      Swal.fire({ icon: 'success', title: res.message, timer: 1400, showConfirmButton: false });
    } else {
      Swal.fire({ icon: 'error', title: 'No permitido', text: res.message });
    }
  }

  abrirNuevoVehiculo(cli: any) {
    this.vehiculoErrors = {};
    this.modelos = [];
    this.vehiculoForm = {
      id_cliente: cli.id_cliente, id_marca: '', id_modelo: '', placas: '', vin: '',
      anio: new Date().getFullYear(), color: '', kilometraje: 0,
    };
    this.showVehiculoModal = true;
  }

  irAAgendarCita(idCliente: number, idVehiculo: number) {
    this.router.navigate(['/citas'], {
      queryParams: { id_cliente: idCliente, id_vehiculo: idVehiculo },
    });
  }

  async guardarVehiculo() {
    this.vehiculoErrors = {};
    const res = await this.api.post('/vehiculos', this.vehiculoForm);
    if (res.success) {
      this.showVehiculoModal = false;
      await this.cargarClientes();
      const pregunta = await Swal.fire({
        icon: 'success',
        title: 'Vehículo registrado',
        text: '¿Deseas agendar una cita con un mecánico para este vehículo ahora?',
        showCancelButton: true,
        confirmButtonColor: '#C55A11',
        confirmButtonText: 'Sí, agendar cita',
        cancelButtonText: 'Después',
      });
      if (pregunta.isConfirmed) {
        this.irAAgendarCita(res.data.id_cliente, res.data.id_vehiculo);
      }
    } else {
      this.vehiculoErrors = res.errors || {};
      Swal.fire({ icon: 'error', title: 'Error', text: res.message });
    }
  }

  async verHistorial(idVehiculo: number) {
    const res = await this.api.get(`/vehiculos/${idVehiculo}/historial`);
    if (res.success) {
      this.historialData = res.data;
    } else {
      Swal.fire({ icon: 'error', title: 'Error', text: res.message });
    }
  }
}
