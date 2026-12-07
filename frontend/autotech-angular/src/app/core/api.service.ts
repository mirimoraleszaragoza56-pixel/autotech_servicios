import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';

export interface ApiResponse<T = any> {
  status: number;
  ok: boolean;
  success: boolean;
  message?: string;
  data?: T;
  errors?: Record<string, string>;
}

/**
 * Cliente AJAX con Fetch API + JSON para comunicarse con CodeIgniter 4.
 */
@Injectable({ providedIn: 'root' })
export class ApiService {
  readonly baseUrl = environment.apiUrl.replace(/\/+$/, '');

  async request<T = any>(endpoint: string, method = 'GET', body?: any): Promise<ApiResponse<T>> {
    const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    const url = `${this.baseUrl}${path}`;

    const headers: Record<string, string> = {
      Accept: 'application/json',
    };
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }

    const response = await fetch(url, {
      method,
      credentials: 'include',
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    let payload: any = null;
    try {
      payload = await response.json();
    } catch {
      payload = { success: false, message: 'Respuesta inválida del servidor.' };
    }

    return {
      status: response.status,
      ok: response.ok,
      ...payload,
    };
  }

  get<T = any>(endpoint: string) {
    return this.request<T>(endpoint, 'GET');
  }

  post<T = any>(endpoint: string, body?: any) {
    return this.request<T>(endpoint, 'POST', body);
  }

  put<T = any>(endpoint: string, body?: any) {
    return this.request<T>(endpoint, 'PUT', body);
  }

  delete<T = any>(endpoint: string) {
    return this.request<T>(endpoint, 'DELETE');
  }
}
