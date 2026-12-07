import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { AppLayoutComponent } from '../shared/app-layout.component';
import { ApiService } from '../core/api.service';

@Component({
  selector: 'app-facturacion',
  standalone: true,
  imports: [CommonModule, FormsModule, AppLayoutComponent],
  template: `
    <app-layout>
      <div class="mb-4">
        <h3 class="fw-bold mb-0">Facturación y pagos</h3>
        <small class="text-muted">Control de comprobantes internos, abonos y saldos pendientes</small>
      </div>

      <div class="card border-0 shadow-sm mb-3">
        <div class="card-body py-2 row g-2 align-items-center">
          <div class="col-md-3">
            <select [(ngModel)]="estatusFiltro" (change)="cargar()" class="form-select form-select-sm">
              <option value="">Todos los estatus</option>
              <option value="pendiente">Pendiente</option>
              <option value="parcial">Parcial</option>
              <option value="pagada">Pagada</option>
            </select>
          </div>
          <div class="col-md-3">
            <input [(ngModel)]="desde" type="date" class="form-control form-control-sm" />
          </div>
          <div class="col-md-3">
            <input [(ngModel)]="hasta" type="date" class="form-control form-control-sm" />
          </div>
          <div class="col-md-3">
            <button class="btn btn-autotech btn-sm w-100" (click)="cargar()">Filtrar</button>
          </div>
        </div>
      </div>

      <div class="card border-0 shadow-sm">
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0 small">
            <thead class="table-light">
              <tr>
                <th>Folio</th>
                <th>Orden</th>
                <th>Cliente / Vehículo</th>
                <th>Total</th>
                <th>Pagado</th>
                <th>Saldo</th>
                <th>Estatus</th>
                <th class="text-end">Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let f of facturas">
                <td class="fw-bold">{{ f.folio_factura }}</td>
                <td>{{ f.folio_orden }}</td>
                <td>{{ f.cliente }} <small class="text-muted">({{ f.placas }})</small></td>
                <td class="fw-semibold">{{ money(f.total) }}</td>
                <td class="text-success">{{ money(f.pagado) }}</td>
                <td class="fw-bold" [ngClass]="f.saldo > 0 ? 'text-danger' : 'text-success'">{{ money(f.saldo) }}</td>
                <td>
                  <span class="badge" [ngClass]="f.estatus === 'pagada' ? 'bg-success' : f.estatus === 'parcial' ? 'bg-warning text-dark' : 'bg-danger'">
                    {{ f.estatus }}
                  </span>
                </td>
                <td class="text-end text-nowrap">
                  <button *ngIf="f.saldo > 0" class="btn btn-autotech btn-sm py-0 me-1" (click)="abrirPago(f)">Registrar pago</button>
                  <button class="btn btn-outline-dark btn-sm py-0" (click)="descargarPDF(f.id_factura)">
                    <i class="bi bi-file-earmark-pdf me-1"></i>PDF
                  </button>
                </td>
              </tr>
              <tr *ngIf="facturas.length === 0">
                <td colspan="8" class="text-center text-muted py-4">No hay facturas registradas.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Modal Pago -->
      <div *ngIf="facturaPago" class="modal d-block" style="background: rgba(0,0,0,0.45);">
        <div class="modal-dialog">
          <div class="modal-content">
            <div class="modal-header bg-navy text-white">
              <h5 class="modal-title">Registrar pago — {{ facturaPago.folio_factura }}</h5>
              <button type="button" class="btn-close btn-close-white" (click)="facturaPago = null"></button>
            </div>
            <form (ngSubmit)="registrarPago()">
              <div class="modal-body row g-3">
                <div class="col-12">
                  <div class="alert alert-light border small mb-0">
                    Saldo pendiente actual: <strong class="text-danger">{{ money(facturaPago.saldo) }}</strong>
                  </div>
                </div>
                <div class="col-6">
                  <label class="form-label small">Monto *</label>
                  <input [(ngModel)]="pagoForm.monto" name="monto" type="number" step="0.01" min="0.01" [max]="facturaPago.saldo" class="form-control" required />
                </div>
                <div class="col-6">
                  <label class="form-label small">Método de pago *</label>
                  <select [(ngModel)]="pagoForm.metodo_pago" name="metodo_pago" class="form-select" required>
                    <option value="efectivo">Efectivo</option>
                    <option value="tarjeta">Tarjeta</option>
                    <option value="transferencia">Transferencia</option>
                  </select>
                </div>
                <div class="col-12" *ngIf="pagoForm.metodo_pago === 'transferencia'">
                  <label class="form-label small">Referencia de transferencia *</label>
                  <input [(ngModel)]="pagoForm.referencia" name="referencia" class="form-control" placeholder="Ej. SPEI-123456" required />
                </div>
              </div>
              <div class="modal-footer">
                <button type="button" class="btn btn-secondary btn-sm" (click)="facturaPago = null">Cancelar</button>
                <button type="submit" class="btn btn-autotech btn-sm">Guardar pago</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </app-layout>
  `,
})
export class FacturacionComponent implements OnInit {
  facturas: any[] = [];
  estatusFiltro = '';
  desde = '';
  hasta = '';
  facturaPago: any = null;
  pagoForm: any = { monto: 0, metodo_pago: 'efectivo', referencia: '' };

  constructor(private api: ApiService) {}

  money(v: any) {
    return Number(v || 0).toLocaleString('es-MX', { style: 'currency', currency: 'MXN' });
  }

  async ngOnInit() {
    await this.cargar();
  }

  async cargar() {
    const qs = new URLSearchParams();
    if (this.estatusFiltro) qs.set('estatus', this.estatusFiltro);
    if (this.desde) qs.set('desde', this.desde);
    if (this.hasta) qs.set('hasta', this.hasta);
    const res = await this.api.get(`/facturas?${qs.toString()}`);
    if (res.success && res.data) this.facturas = res.data.facturas;
  }

  abrirPago(f: any) {
    this.facturaPago = f;
    this.pagoForm = { monto: f.saldo, metodo_pago: 'efectivo', referencia: '' };
  }

  async registrarPago() {
    const res = await this.api.post(`/facturas/${this.facturaPago.id_factura}/pagos`, this.pagoForm);
    if (res.success) {
      this.facturaPago = null;
      await this.cargar();
      Swal.fire({ icon: 'success', title: 'Pago registrado', timer: 1400, showConfirmButton: false });
    } else {
      Swal.fire({ icon: 'error', title: 'Error', text: res.message });
    }
  }

  async descargarPDF(idFactura: number) {
    const res = await this.api.get(`/facturas/${idFactura}`);
    if (!res.success || !res.data) {
      Swal.fire({ icon: 'error', title: 'Error', text: res.message });
      return;
    }
    const f = res.data;
    const doc = new jsPDF();

    doc.setFontSize(16);
    doc.text('AutoTech Servicios', 14, 18);
    doc.setFontSize(10);
    doc.text(`Folio Factura: ${f.folio_factura}   |   Orden: ${f.folio_orden}`, 14, 26);
    doc.text(`Fecha de emisión: ${f.fecha_emision}`, 14, 32);
    doc.text(`Cliente: ${f.cliente}   |   Vehículo: ${f.vehiculo} (${f.placas})`, 14, 38);

    const filas = [
      ...f.servicios.map((s: any) => ['Servicio', s.descripcion, s.cantidad, this.money(s.precio_unitario), this.money(s.importe)]),
      ...f.refacciones.map((r: any) => ['Refacción', r.descripcion, r.cantidad, this.money(r.precio_unitario), this.money(r.importe)]),
    ];

    autoTable(doc, {
      startY: 45,
      head: [['Tipo', 'Descripción', 'Cant.', 'P. Unitario', 'Importe']],
      body: filas,
    });

    const y = (doc as any).lastAutoTable.finalY + 10;
    doc.text(`Subtotal: ${this.money(f.subtotal)}`, 140, y);
    doc.text(`IVA (16%): ${this.money(f.iva)}`, 140, y + 6);
    doc.setFontSize(12);
    doc.text(`Total: ${this.money(f.total)}`, 140, y + 13);
    doc.setFontSize(10);
    doc.text(`Pagado: ${this.money(f.pagado)}  |  Saldo pendiente: ${this.money(f.saldo)}`, 14, y + 13);

    doc.setFontSize(9);
    doc.text('Comprobante de control interno — No sustituye al CFDI ante el SAT.', 14, y + 26);
    doc.save(`${f.folio_factura}_AutoTech.pdf`);
  }
}
