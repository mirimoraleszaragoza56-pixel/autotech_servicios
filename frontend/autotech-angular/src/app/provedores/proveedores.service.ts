import { Injectable } from '@angular/core';
import { ApiService } from '../core/api.service';

@Injectable({ providedIn: 'root' })
export class ProveedoresService {
  constructor(private api: ApiService) {}

  listar() {
    return this.api.get<any[]>('/proveedores');
  }

  crear(payload: { nombre_empresa: string; nombre_contacto?: string; telefono: string; correo?: string; direccion?: string }) {
    return this.api.post('/proveedores', payload);
  }
}
