# Diagramas del Sistema — AutoTech Servicios

## 1. Arquitectura General

```mermaid
flowchart LR
    Usuario["Navegador Web"] -->|"HTTP :8080 /proyecto-finalu4/"| Apache["XAMPP Apache"]
    Apache -->|"SPA Angular 19"| Frontend["frontend/autotech-angular"]
    Frontend -->|"Fetch API + JSON (Cookies)"| API["backend/autotech-codeigniter/public/api"]
    API -->|"MySQLi :3307"| DB[("MySQL autotech_servicios (21 tablas)")]
```

## 2. Diagrama Entidad-Relación (Resumen de Módulos)

```mermaid
erDiagram
    ROLES_PUESTOS ||--o{ EMPLEADOS : asigna
    EMPLEADOS ||--o| USUARIOS : tiene
    USUARIOS ||--o{ BITACORA_AUDITORIA : registra

    CLIENTES ||--o{ VEHICULOS : posee
    MARCAS_VEHICULO ||--o{ MODELOS_VEHICULO : agrupa
    MODELOS_VEHICULO ||--o{ VEHICULOS : clasifica

    CLIENTES ||--o{ CITAS : solicita
    VEHICULOS ||--o{ CITAS : atiende
    EMPLEADOS ||--o{ CITAS : realiza

    VEHICULOS ||--o{ ORDENES_SERVICIO : ingresa
    EMPLEADOS ||--o{ ORDENES_SERVICIO : atiende
    ORDENES_SERVICIO ||--o{ DETALLE_ORDEN_SERVICIO : incluye
    SERVICIOS ||--o{ DETALLE_ORDEN_SERVICIO : aplica
    ORDENES_SERVICIO ||--o{ DETALLE_ORDEN_REFACCION : consume
    REFACCIONES ||--o{ DETALLE_ORDEN_REFACCION : descuenta
    CATEGORIAS_REFACCION ||--o{ REFACCIONES : agrupa

    PROVEEDORES ||--o{ COMPRAS : abastece
    COMPRAS ||--o{ DETALLE_COMPRA : detalla
    REFACCIONES ||--o{ DETALLE_COMPRA : surte

    ORDENES_SERVICIO ||--o| FACTURAS : genera
    FACTURAS ||--o{ PAGOS : recibe
    VEHICULOS ||--o{ HISTORIAL_MANTENIMIENTO : registra
```
