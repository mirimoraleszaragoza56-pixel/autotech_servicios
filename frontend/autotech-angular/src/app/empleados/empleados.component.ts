import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';
import { AppLayoutComponent } from '../shared/app-layout.component';
import { ApiService } from '../core/api.service';

@Component({
  selector: 'app-empleados',
  standalone: true,
  imports: [CommonModule, FormsModule, AppLayoutComponent],
  template: `
    <app-layout>
      <div class="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h3 class="fw-bold mb-0">Personal y cuentas de acceso</h3>
          <small class="text-muted">Administración de personal, cuentas activas y control de roles</small>
        </div>
        <button class="btn btn-autotech btn-sm" (click)="showModal = true">
          <i class="bi bi-person-plus me-1"></i> Nuevo empleado
        </button>
      </div>

      <div class="card border-0 shadow-sm">
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0 small">
            <thead class="table-light">
              <tr>
                <th>Nombre</th>
                <th>Usuario</th>
                <th>Rol</th>
                <th>Teléfono</th>
                <th>Ingreso</th>
                <th>Estado</th>
                <th class="text-end">Acción</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let e of empleados">
                <td class="fw-semibold">{{ e.nombre }} {{ e.apellidos }}</td>
                <td><code>{{ e.nombre_usuario }}</code></td>
                <td>{{ e.rol }}</td>
                <td>{{ e.telefono }}</td>
                <td>{{ e.fecha_ingreso }}</td>
                <td>
                  <span class="badge" [ngClass]="+e.activo === 1 ? 'bg-success' : 'bg-secondary'">
                    {{ +e.activo === 1 ? 'Activo' : 'Inactivo' }}
                  </span>
                </td>
                <td class="text-end">
                  <button class="btn btn-sm" [ngClass]="+e.activo === 1 ? 'btn-outline-danger' : 'btn-outline-success'" (click)="toggleEstado(e)">
                    {{ +e.activo === 1 ? 'Desactivar' : 'Reactivar' }}
                  </button>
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
              <h5 class="modal-title">Nuevo empleado y usuario</h5>
              <button type="button" class="btn-close btn-close-white" (click)="showModal = false"></button>
            </div>
            <form (ngSubmit)="guardarEmpleado()">
              <div class="modal-body row g-3">
                <div class="col-md-6">
                  <label class="form-label small">Nombre *</label>
                  <input [(ngModel)]="form.nombre" name="nombre" class="form-control" [class.is-invalid]="errors['nombre']" required />
                  <div class="invalid-feedback">{{ errors['nombre'] }}</div>
                </div>
                <div class="col-md-6">
                  <label class="form-label small">Apellidos *</label>
                  <input [(ngModel)]="form.apellidos" name="apellidos" class="form-control" [class.is-invalid]="errors['apellidos']" required />
                  <div class="invalid-feedback">{{ errors['apellidos'] }}</div>
                </div>
                <div class="col-md-4">
                  <label class="form-label small">Teléfono (10 dígitos) *</label>
                  <input [(ngModel)]="form.telefono" name="telefono" maxlength="10" class="form-control" [class.is-invalid]="errors['telefono']" required />
                  <div class="invalid-feedback">{{ errors['telefono'] }}</div>
                </div>
                <div class="col-md-4">
                  <label class="form-label small">Correo</label>
                  <input [(ngModel)]="form.correo" name="correo" type="email" class="form-control" [class.is-invalid]="errors['correo']" />
                  <div class="invalid-feedback">{{ errors['correo'] }}</div>
                </div>
                <div class="col-md-4">
                  <label class="form-label small">Fecha de ingreso *</label>
                  <input [(ngModel)]="form.fecha_ingreso" name="fecha_ingreso" type="date" class="form-control" [class.is-invalid]="errors['fecha_ingreso']" required />
                  <div class="invalid-feedback">{{ errors['fecha_ingreso'] }}</div>
                </div>
                <div class="col-md-4">
                  <label class="form-label small">Rol *</label>
                  <select [(ngModel)]="form.id_rol" name="id_rol" class="form-select" [class.is-invalid]="errors['id_rol']" required>
                    <option value="">Seleccione...</option>
                    <option *ngFor="let r of roles" [value]="r.id_rol">{{ r.nombre_rol }}</option>
                  </select>
                  <div class="invalid-feedback">{{ errors['id_rol'] }}</div>
                </div>
                <div class="col-md-4">
                  <label class="form-label small">Nombre de usuario *</label>
                  <input [(ngModel)]="form.nombre_usuario" name="nombre_usuario" class="form-control" [class.is-invalid]="errors['nombre_usuario']" required />
                  <div class="invalid-feedback">{{ errors['nombre_usuario'] }}</div>
                </div>
                <div class="col-md-4">
                  <label class="form-label small">Contraseña (mín. 8, letra y número) *</label>
                  <input [(ngModel)]="form.contrasena" name="contrasena" type="password" class="form-control" [class.is-invalid]="errors['contrasena']" required />
                  <div class="invalid-feedback">{{ errors['contrasena'] }}</div>
                </div>
              </div>
              <div class="modal-footer">
                <button type="button" class="btn btn-secondary btn-sm" (click)="showModal = false">Cancelar</button>
                <button type="submit" class="btn btn-autotech btn-sm">Guardar empleado</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </app-layout>
  `,
})
export class EmpleadosComponent implements OnInit {
  empleados: any[] = [];
  roles: any[] = [];
  showModal = false;
  errors: Record<string, string> = {};
  form: any = this.emptyForm();

  constructor(private api: ApiService) {}

  emptyForm() {
    return {
      nombre: '', apellidos: '', telefono: '', correo: '',
      fecha_ingreso: new Date().toISOString().slice(0, 10),
      id_rol: '', nombre_usuario: '', contrasena: '',
    };
  }

  async ngOnInit() {
    await this.cargar();
  }

  async cargar() {
    const res = await this.api.get('/empleados');
    if (res.success && res.data) {
      this.empleados = res.data.empleados;
      this.roles = res.data.roles;
    }
  }

  async guardarEmpleado() {
    this.errors = {};
    const res = await this.api.post('/empleados', this.form);
    if (res.success) {
      this.showModal = false;
      this.form = this.emptyForm();
      await this.cargar();
      Swal.fire({ icon: 'success', title: 'Empleado registrado', timer: 1600, showConfirmButton: false });
    } else {
      this.errors = res.errors || {};
      Swal.fire({ icon: 'error', title: 'Error', text: res.message });
    }
  }

  async toggleEstado(emp: any) {
    const nuevo = Number(emp.activo) === 1 ? 0 : 1;
    const res = await this.api.put(`/empleados/${emp.id_empleado}/estado`, { activo: nuevo });
    if (res.success) {
      emp.activo = nuevo;
      Swal.fire({ icon: 'success', title: res.message, timer: 1400, showConfirmButton: false });
    } else {
      Swal.fire({ icon: 'warning', title: 'No permitido', text: res.message });
    }
  }
}
