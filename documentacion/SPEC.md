# AutoTech Servicios — Especificación del Proyecto Final

Sistema de gestión integral para el taller mecánico **AutoTech Servicios**, desarrollado para la materia **Programación Web Avanzada** (Ingeniería en Sistemas Computacionales).

## 1. Stack Tecnológico Obligatorio
- **Frontend (Unidad 1):** Vue 3 + Vite + Vue Router + Bootstrap 5 + Bootstrap Icons + DataTables + SweetAlert2 + Chart.js + jsPDF / SheetJS (XLSX).
- **Comunicación AJAX (Unidad 2):** Fetch API exclusivamente con intercambio JSON.
- **Arquitectura MVC (Unidad 3):** Integrada directamente en CodeIgniter 4 (`app/Models`, `app/Controllers/Api`, `app/Filters`, `app/Config/Routes.php`).
- **Backend (Unidad 4):** CodeIgniter 4 (PHP 8.2+) con MySQL y consultas preparadas.
- **Base de datos:** MySQL (`autotech_servicios`, 21 tablas normalizadas).
- **Despliegue en internet:** Frontend en Vercel/Netlify + Backend CodeIgniter 4 y MySQL en Railway (o hosting PHP 8.2 + MySQL), con `.env` y CORS habilitado.

## 2. Convenciones AJAX y HTTP
- **Éxito:** `{ "success": true, "message": "texto", "data": { ... } }`
- **Error:** `{ "success": false, "message": "texto", "errors": { "campo": "mensaje" } }`
- **Códigos HTTP:** `200`, `201`, `401`, `403`, `404`, `409`, `422`, `500`.
- **Validación doble:** Navegador (Vue 3) + Servidor (CodeIgniter 4).
- **Sesión:** Cookies de sesión PHP con `credentials: 'include'` en Fetch API.

## 3. Base de Datos (21 Tablas)
1. `roles_puestos`
2. `empleados`
3. `usuarios`
4. `bitacora_auditoria`
5. `clientes`
6. `marcas_vehiculo`
7. `modelos_vehiculo`
8. `vehiculos`
9. `citas`
10. `ordenes_servicio`
11. `servicios`
12. `detalle_orden_servicio`
13. `categorias_refaccion`
14. `proveedores`
15. `refacciones`
16. `detalle_orden_refaccion`
17. `compras`
18. `detalle_compra`
19. `facturas`
20. `pagos`
21. `historial_mantenimiento`

## 4. Roles y Permisos (RN-21)
- **Administrador:** Acceso total a todos los módulos.
- **Recepcionista:** Clientes, vehículos, citas, órdenes, inventario (solo consulta), facturación y pagos.
- **Mecánico:** Sus órdenes asignadas, su agenda de citas, historial de mantenimiento e inventario (solo consulta).
- **Solo Administrador:** Reportes, bitácora, empleados/usuarios, proveedores y compras.

## 5. Reglas de Negocio (RN-01 a RN-25)
- **RN-01 a RN-03:** Vehículo con cliente, placas únicas en mayúsculas, cliente con vehículos no se elimina.
- **RN-04 a RN-06:** Citas lunes a sábado 9:00–17:00 (1 hora), solo a futuro, sin traslapes por mecánico.
- **RN-07 a RN-12:** Folio `OS-0001`, km >= último registrado, solo mecánico responsable o admin cambia estatus, flujo estricto (`recibido -> en_diagnostico -> en_proceso <-> esperando_refaccion -> terminado -> entregado`, cancelable solo abierta), precios congelados, descuento/devolución de stock en transacción, orden cerrada no admite cambios.
- **RN-13 a RN-15:** Código único de refacción, `precio_venta >= precio_compra`, estado stock (`bajo`/`minimo`/`disponible`), compra pendiente no suma inventario y recibida suma una sola vez.
- **RN-16 a RN-19:** IVA 16%, 1 factura por orden terminada/entregada (`F-0001`), pagos/abonos sin exceder saldo (`pendiente`/`parcial`/`pagada`), leyenda `"Comprobante de control interno"`.
- **RN-20 a RN-25:** Contraseñas mín. 8 caracteres (letra + número) con `password_hash()`, permisos por rol (403), bajas lógicas (`activo = 0`), bitácora obligatoria, teléfonos 10 dígitos y correos válidos, protección de datos personales.

## 6. Plan de Fases
- **Fase 1:** Base de datos (21 tablas + seeders), configuración CodeIgniter 4 (BD, CORS, filtros, BaseApiController) y base Vue 3 (Vite, Bootstrap 5, Router, librerías).
- **Fase 2:** Login/Logout, Roles, Bitácora automática, Empleados y Dashboard responsivo.
- **Fase 3:** Clientes, Vehículos, Historial de mantenimiento y Agenda de Citas.
- **Fase 4:** Órdenes de Servicio e Inventario con alertas de stock bajo.
- **Fase 5:** Proveedores, Compras, Facturación (PDF) y Pagos/Abonos.
- **Fase 6:** Reportes (Chart.js + PDF/Excel), Bitácora de auditoría y Guía de despliegue en internet.
