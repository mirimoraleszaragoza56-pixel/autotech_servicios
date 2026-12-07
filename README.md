# AutoTech Servicios — Sistema de Gestión para Taller Mecánico

Aplicación web full-stack desarrollada con **CodeIgniter 4** (API REST JSON), **Angular 19** (SPA modular) y **MySQL / MariaDB** (21 tablas normalizadas).

## Estructura del Proyecto

```text
proyecto-finalu4/
├── backend/
│   └── autotech-codeigniter/       # Backend API REST en CodeIgniter 4
│       ├── app/
│       │   ├── Config/
│       │   ├── Controllers/
│       │   ├── Database/
│       │   │   ├── Migrations/
│       │   │   └── Seeds/
│       │   ├── Filters/
│       │   ├── Models/
│       │   └── Views/
│       ├── public/
│       ├── test/
│       └── composer.json
├── database/
│   └── autotech_taller.sql         # Script SQL completo (21 tablas + datos semilla)
├── documentacion/
│   ├── diagramas/
│   │   └── arquitectura-y-er.md    # Diagramas de arquitectura y entidad-relación
│   ├── DESPLIEGUE.md
│   └── SPEC.md
├── frontend/
│   └── autotech-angular/           # Frontend SPA en Angular 19
│       ├── angular.json
│       ├── package.json
│       └── src/
│           ├── app/
│           │   ├── bitacora/
│           │   ├── citas/
│           │   ├── clientes/
│           │   ├── compras/
│           │   ├── core/
│           │   ├── dashboard/
│           │   ├── empleados/
│           │   ├── facturacion/
│           │   ├── inventario/
│           │   ├── login/
│           │   ├── ordenes/
│           │   ├── provedores/
│           │   ├── reportes/
│           │   ├── shared/
│           │   └── vehiculos/
│           └── environments/
└── README.md
```

## Ejecución en XAMPP (Local)

- **Sistema Web:** `http://localhost:8080/proyecto-finalu4/`
- **API Healthcheck:** `http://localhost:8080/proyecto-finalu4/backend/autotech-codeigniter/public/api/health`
- **Base de datos:** `autotech_servicios` (MySQL de XAMPP en puerto `3307`, script en `database/autotech_taller.sql`)

### Credenciales de demostración
| Rol | Usuario | Contraseña |
| :--- | :--- | :--- |
| Administrador | `admin` | `Admin2026` |
| Recepcionista | `recep` | `Recep2026` |
| Mecánico | `carlos` | `Mecanico2026` |
| Mecánico | `ana` | `Mecanico2026` |

## Compilar Frontend para XAMPP

```powershell
cd frontend/autotech-angular
npx ng build --configuration xampp
```
Los archivos compilados en `dist/autotech-angular/browser/` se publican en la raíz del proyecto para servirse desde Apache en XAMPP.
