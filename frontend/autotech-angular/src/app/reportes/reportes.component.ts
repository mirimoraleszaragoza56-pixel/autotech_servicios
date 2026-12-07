import { Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';
import { Chart, registerables } from 'chart.js';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { AppLayoutComponent } from '../shared/app-layout.component';
import { ApiService } from '../core/api.service';

Chart.register(...registerables);

@Component({
  selector: 'app-reportes',
  standalone: true,
  imports: [CommonModule, FormsModule, AppLayoutComponent],
  template: `
    <app-layout>
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h3 class="fw-bold mb-0">Reportes gerenciales</h3>
          <small class="text-muted">Gráficas interactivas y exportación a PDF y Excel</small>
        </div>
        <div class="d-flex gap-2">
          <button class="btn btn-outline-danger btn-sm" (click)="exportarPDF()">
            <i class="bi bi-file-earmark-pdf me-1"></i> Exportar PDF
          </button>
          <button class="btn btn-outline-success btn-sm" (click)="exportarExcel()">
            <i class="bi bi-file-earmark-excel me-1"></i> Exportar Excel
          </button>
        </div>
      </div>

      <div class="card border-0 shadow-sm mb-4">
        <div class="card-body row g-2 align-items-end">
          <div class="col-md-4">
            <label class="form-label small">Tipo de reporte</label>
            <select [(ngModel)]="tipo" class="form-select form-select-sm">
              <option value="ingresos">Ingresos por mes</option>
              <option value="servicios">Servicios más solicitados</option>
              <option value="mecanicos">Desempeño por mecánico</option>
            </select>
          </div>
          <div class="col-md-3">
            <label class="form-label small">Desde</label>
            <input [(ngModel)]="desde" type="date" class="form-control form-control-sm" />
          </div>
          <div class="col-md-3">
            <label class="form-label small">Hasta</label>
            <input [(ngModel)]="hasta" type="date" class="form-control form-control-sm" />
          </div>
          <div class="col-md-2">
            <button class="btn btn-autotech btn-sm w-100" (click)="generarReporte()">Generar</button>
          </div>
        </div>
      </div>

      <div class="row g-4">
        <div class="col-lg-7">
          <div class="card border-0 shadow-sm h-100">
            <div class="card-header bg-white fw-bold">Gráfica del periodo</div>
            <div class="card-body" style="height: 320px;">
              <canvas #chartCanvas></canvas>
            </div>
          </div>
        </div>
        <div class="col-lg-5">
          <div class="card border-0 shadow-sm h-100">
            <div class="card-header bg-white fw-bold">Tabla de resultados</div>
            <div class="table-responsive">
              <table class="table table-sm align-middle mb-0 small">
                <thead class="table-light">
                  <tr><th>Concepto</th><th>Detalle</th><th class="text-end">Valor</th></tr>
                </thead>
                <tbody>
                  <tr *ngFor="let f of reporte.filas">
                    <td class="fw-semibold">{{ f.etiqueta }}</td>
                    <td class="text-muted">{{ f.extra }}</td>
                    <td class="text-end fw-bold">{{ tipo === 'ingresos' ? ('$' + (+f.valor).toFixed(2)) : f.valor }}</td>
                  </tr>
                  <tr *ngIf="reporte.filas.length === 0">
                    <td colspan="3" class="text-center text-muted py-4">Sin datos en el periodo seleccionado.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </app-layout>
  `,
})
export class ReportesComponent implements OnInit, OnDestroy {
  @ViewChild('chartCanvas') chartCanvas?: ElementRef<HTMLCanvasElement>;

  tipo = 'ingresos';
  desde = '';
  hasta = '';
  reporte: any = { etiquetas: [], valores: [], filas: [] };
  private chartInstance: Chart | null = null;

  constructor(private api: ApiService) {
    const hoy = new Date();
    const hace6 = new Date(hoy.getFullYear(), hoy.getMonth() - 5, 1);
    this.desde = hace6.toISOString().slice(0, 10);
    this.hasta = hoy.toISOString().slice(0, 10);
  }

  async ngOnInit() {
    await this.generarReporte();
  }

  ngOnDestroy() {
    if (this.chartInstance) this.chartInstance.destroy();
  }

  async generarReporte() {
    const res = await this.api.get(`/reportes/${this.tipo}?desde=${this.desde}&hasta=${this.hasta}`);
    if (!res.success) {
      Swal.fire({ icon: 'error', title: 'Error', text: res.message });
      return;
    }
    this.reporte = res.data;
    setTimeout(() => this.dibujarGrafica(), 0);
  }

  dibujarGrafica() {
    if (this.chartInstance) {
      this.chartInstance.destroy();
      this.chartInstance = null;
    }
    if (!this.chartCanvas?.nativeElement) return;

    const label = this.tipo === 'ingresos'
      ? 'Ingresos (MXN)'
      : this.tipo === 'servicios'
        ? 'Veces solicitado'
        : 'Órdenes atendidas';

    this.chartInstance = new Chart(this.chartCanvas.nativeElement, {
      type: 'bar',
      data: {
        labels: this.reporte.etiquetas,
        datasets: [{ label, data: this.reporte.valores, backgroundColor: '#C55A11', borderRadius: 6 }],
      },
      options: { responsive: true, maintainAspectRatio: false },
    });
  }

  exportarPDF() {
    const doc = new jsPDF();
    doc.setFontSize(14);
    doc.text(`AutoTech Servicios — Reporte de ${this.tipo.toUpperCase()}`, 14, 18);
    doc.setFontSize(10);
    doc.text(`Periodo: ${this.desde} al ${this.hasta}`, 14, 25);

    autoTable(doc, {
      startY: 32,
      head: [['Concepto', 'Detalle', 'Valor']],
      body: this.reporte.filas.map((f: any) => [f.etiqueta, f.extra, f.valor]),
    });

    doc.save(`reporte_${this.tipo}_${this.desde}.pdf`);
  }

  exportarExcel() {
    const ws = XLSX.utils.json_to_sheet(this.reporte.filas.map((f: any) => ({
      Concepto: f.etiqueta,
      Detalle: f.extra,
      Valor: f.valor,
    })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Reporte');
    XLSX.writeFile(wb, `reporte_${this.tipo}_${this.desde}.xlsx`);
  }
}
