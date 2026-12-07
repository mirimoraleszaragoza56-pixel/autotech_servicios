import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth.guard';
import { LoginComponent } from './login/login.component';
import { DashboardComponent } from './dashboard/dashboard.component';
import { EmpleadosComponent } from './empleados/empleados.component';
import { ClientesComponent } from './clientes/clientes.component';
import { VehiculosComponent } from './vehiculos/vehiculos.component';
import { CitasComponent } from './citas/citas.component';
import { OrdenesComponent } from './ordenes/ordenes.component';
import { InventarioComponent } from './inventario/inventario.component';
import { ComprasComponent } from './compras/compras.component';
import { ProveedoresComponent } from './provedores/proveedores.component';
import { FacturacionComponent } from './facturacion/facturacion.component';
import { ReportesComponent } from './reportes/reportes.component';
import { BitacoraComponent } from './bitacora/bitacora.component';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'login', component: LoginComponent, canActivate: [guestGuard], title: 'Iniciar sesión | AutoTech' },
  { path: 'dashboard', component: DashboardComponent, canActivate: [authGuard], data: { module: 'dashboard' }, title: 'Dashboard | AutoTech' },
  { path: 'clientes', component: ClientesComponent, canActivate: [authGuard], data: { module: 'clientes' }, title: 'Clientes y vehículos | AutoTech' },
  { path: 'vehiculos', component: VehiculosComponent, canActivate: [authGuard], data: { module: 'clientes' }, title: 'Vehículos | AutoTech' },
  { path: 'citas', component: CitasComponent, canActivate: [authGuard], data: { module: 'citas' }, title: 'Agenda de citas | AutoTech' },
  { path: 'ordenes', component: OrdenesComponent, canActivate: [authGuard], data: { module: 'ordenes' }, title: 'Órdenes de servicio | AutoTech' },
  { path: 'inventario', component: InventarioComponent, canActivate: [authGuard], data: { module: 'inventario' }, title: 'Inventario | AutoTech' },
  { path: 'compras', component: ComprasComponent, canActivate: [authGuard], data: { module: 'compras' }, title: 'Proveedores y compras | AutoTech' },
  { path: 'proveedores', component: ProveedoresComponent, canActivate: [authGuard], data: { module: 'compras' }, title: 'Proveedores | AutoTech' },
  { path: 'facturacion', component: FacturacionComponent, canActivate: [authGuard], data: { module: 'facturacion' }, title: 'Facturación y pagos | AutoTech' },
  { path: 'reportes', component: ReportesComponent, canActivate: [authGuard], data: { module: 'reportes' }, title: 'Reportes | AutoTech' },
  { path: 'empleados', component: EmpleadosComponent, canActivate: [authGuard], data: { module: 'empleados' }, title: 'Personal | AutoTech' },
  { path: 'bitacora', component: BitacoraComponent, canActivate: [authGuard], data: { module: 'bitacora' }, title: 'Bitácora | AutoTech' },
  { path: '**', redirectTo: 'dashboard' },
];
