import { Injectable } from '@angular/core';
import { ApiService } from '../core/api.service';

@Injectable({ providedIn: 'root' })
export class VehiculosService {
  constructor(private api: ApiService) {}

  listar() {
    return this.api.get<any[]>('/vehiculos');
  }

  crear(payload: Record<string, any>) {
    return this.api.post('/vehiculos', payload);
  }

  historial(idVehiculo: number) {
    return this.api.get<any>(`/vehiculos/${idVehiculo}/historial`);
  }

  marcas() {
    return this.api.get<any[]>('/marcas');
  }

  modelos(idMarca: number) {
    return this.api.get<any[]>(`/modelos?id_marca=${idMarca}`);
  }
}
