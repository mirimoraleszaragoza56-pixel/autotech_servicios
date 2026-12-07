-- ============================================================================
-- AutoTech Servicios - Script de Base de Datos (21 Tablas Normalizadas)
-- Motor: MySQL 8.0+ / MariaDB 10.4+ (XAMPP)
-- Codificación: utf8mb4_unicode_ci
-- ============================================================================

CREATE DATABASE IF NOT EXISTS autotech_servicios
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE autotech_servicios;

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS historial_mantenimiento;
DROP TABLE IF EXISTS pagos;
DROP TABLE IF EXISTS facturas;
DROP TABLE IF EXISTS detalle_compra;
DROP TABLE IF EXISTS compras;
DROP TABLE IF EXISTS detalle_orden_refaccion;
DROP TABLE IF EXISTS detalle_orden_servicio;
DROP TABLE IF EXISTS refacciones;
DROP TABLE IF EXISTS proveedores;
DROP TABLE IF EXISTS categorias_refaccion;
DROP TABLE IF EXISTS servicios;
DROP TABLE IF EXISTS ordenes_servicio;
DROP TABLE IF EXISTS citas;
DROP TABLE IF EXISTS vehiculos;
DROP TABLE IF EXISTS modelos_vehiculo;
DROP TABLE IF EXISTS marcas_vehiculo;
DROP TABLE IF EXISTS clientes;
DROP TABLE IF EXISTS bitacora_auditoria;
DROP TABLE IF EXISTS usuarios;
DROP TABLE IF EXISTS empleados;
DROP TABLE IF EXISTS roles_puestos;

SET FOREIGN_KEY_CHECKS = 1;

-- 1. roles_puestos
CREATE TABLE roles_puestos (
    id_rol INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre_rol VARCHAR(40) NOT NULL UNIQUE,
    descripcion VARCHAR(200) NULL
) ENGINE=InnoDB;

-- 2. empleados
CREATE TABLE empleados (
    id_empleado INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(60) NOT NULL,
    apellidos VARCHAR(80) NOT NULL,
    telefono CHAR(10) NOT NULL UNIQUE,
    correo VARCHAR(120) NULL UNIQUE,
    fecha_ingreso DATE NOT NULL,
    id_rol INT UNSIGNED NOT NULL,
    activo TINYINT(1) NOT NULL DEFAULT 1,
    CONSTRAINT fk_empleados_rol FOREIGN KEY (id_rol) REFERENCES roles_puestos(id_rol)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 3. usuarios
CREATE TABLE usuarios (
    id_usuario INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre_usuario VARCHAR(30) NOT NULL UNIQUE,
    contrasena_hash VARCHAR(255) NOT NULL,
    id_empleado INT UNSIGNED NOT NULL UNIQUE,
    activo TINYINT(1) NOT NULL DEFAULT 1,
    ultimo_acceso DATETIME NULL,
    CONSTRAINT fk_usuarios_empleado FOREIGN KEY (id_empleado) REFERENCES empleados(id_empleado)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 4. bitacora_auditoria
CREATE TABLE bitacora_auditoria (
    id_bitacora BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    fecha_hora DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    id_usuario INT UNSIGNED NOT NULL,
    accion ENUM('INSERT', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT') NOT NULL,
    tabla_afectada VARCHAR(60) NOT NULL,
    id_registro INT UNSIGNED NULL,
    detalle VARCHAR(255) NULL,
    INDEX idx_bitacora_fecha (fecha_hora),
    INDEX idx_bitacora_accion (accion),
    CONSTRAINT fk_bitacora_usuario FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 5. clientes
CREATE TABLE clientes (
    id_cliente INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(60) NOT NULL,
    apellidos VARCHAR(80) NOT NULL,
    telefono CHAR(10) NOT NULL UNIQUE,
    correo VARCHAR(120) NULL UNIQUE,
    direccion VARCHAR(200) NULL,
    fecha_registro DATE NOT NULL DEFAULT (CURRENT_DATE),
    INDEX idx_clientes_nombre (nombre, apellidos)
) ENGINE=InnoDB;

-- 6. marcas_vehiculo
CREATE TABLE marcas_vehiculo (
    id_marca INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre_marca VARCHAR(50) NOT NULL UNIQUE
) ENGINE=InnoDB;

-- 7. modelos_vehiculo
CREATE TABLE modelos_vehiculo (
    id_modelo INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    id_marca INT UNSIGNED NOT NULL,
    nombre_modelo VARCHAR(60) NOT NULL,
    UNIQUE KEY uk_marca_modelo (id_marca, nombre_modelo),
    CONSTRAINT fk_modelos_marca FOREIGN KEY (id_marca) REFERENCES marcas_vehiculo(id_marca)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 8. vehiculos
CREATE TABLE vehiculos (
    id_vehiculo INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    id_cliente INT UNSIGNED NOT NULL,
    id_modelo INT UNSIGNED NOT NULL,
    placas VARCHAR(10) NOT NULL UNIQUE,
    vin VARCHAR(17) NULL UNIQUE,
    anio SMALLINT UNSIGNED NOT NULL,
    color VARCHAR(30) NULL,
    kilometraje INT UNSIGNED NOT NULL DEFAULT 0,
    CONSTRAINT fk_vehiculos_cliente FOREIGN KEY (id_cliente) REFERENCES clientes(id_cliente)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_vehiculos_modelo FOREIGN KEY (id_modelo) REFERENCES modelos_vehiculo(id_modelo)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 9. citas
CREATE TABLE citas (
    id_cita INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    id_cliente INT UNSIGNED NOT NULL,
    id_vehiculo INT UNSIGNED NOT NULL,
    id_empleado INT UNSIGNED NOT NULL,
    fecha_hora DATETIME NOT NULL,
    motivo VARCHAR(250) NOT NULL,
    estatus ENUM('programada', 'confirmada', 'cumplida', 'cancelada') NOT NULL DEFAULT 'programada',
    INDEX idx_citas_fecha (fecha_hora),
    INDEX idx_citas_mecanico_fecha (id_empleado, fecha_hora),
    CONSTRAINT fk_citas_cliente FOREIGN KEY (id_cliente) REFERENCES clientes(id_cliente)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_citas_vehiculo FOREIGN KEY (id_vehiculo) REFERENCES vehiculos(id_vehiculo)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_citas_empleado FOREIGN KEY (id_empleado) REFERENCES empleados(id_empleado)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 10. ordenes_servicio
CREATE TABLE ordenes_servicio (
    id_orden INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    folio VARCHAR(15) NOT NULL UNIQUE,
    id_vehiculo INT UNSIGNED NOT NULL,
    id_empleado INT UNSIGNED NOT NULL,
    id_cita INT UNSIGNED NULL UNIQUE,
    fecha_ingreso DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_estimada_entrega DATE NULL,
    fecha_entrega DATETIME NULL,
    kilometraje_ingreso INT UNSIGNED NOT NULL,
    diagnostico TEXT NULL,
    estatus ENUM('recibido', 'en_diagnostico', 'en_proceso', 'esperando_refaccion', 'terminado', 'entregado', 'cancelado')
        NOT NULL DEFAULT 'recibido',
    INDEX idx_ordenes_estatus (estatus),
    INDEX idx_ordenes_fecha (fecha_ingreso),
    CONSTRAINT fk_ordenes_vehiculo FOREIGN KEY (id_vehiculo) REFERENCES vehiculos(id_vehiculo)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_ordenes_empleado FOREIGN KEY (id_empleado) REFERENCES empleados(id_empleado)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_ordenes_cita FOREIGN KEY (id_cita) REFERENCES citas(id_cita)
        ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

-- 11. servicios
CREATE TABLE servicios (
    id_servicio INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre_servicio VARCHAR(100) NOT NULL UNIQUE,
    descripcion VARCHAR(250) NULL,
    precio_base DECIMAL(10,2) NOT NULL,
    tiempo_estimado_min SMALLINT UNSIGNED NOT NULL DEFAULT 60,
    activo TINYINT(1) NOT NULL DEFAULT 1,
    CONSTRAINT chk_servicio_precio CHECK (precio_base >= 0)
) ENGINE=InnoDB;

-- 12. detalle_orden_servicio
CREATE TABLE detalle_orden_servicio (
    id_detalle_servicio INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    id_orden INT UNSIGNED NOT NULL,
    id_servicio INT UNSIGNED NOT NULL,
    cantidad SMALLINT UNSIGNED NOT NULL DEFAULT 1,
    precio_unitario DECIMAL(10,2) NOT NULL,
    UNIQUE KEY uk_orden_servicio (id_orden, id_servicio),
    CONSTRAINT chk_det_serv_cant CHECK (cantidad >= 1),
    CONSTRAINT chk_det_serv_precio CHECK (precio_unitario >= 0),
    CONSTRAINT fk_det_serv_orden FOREIGN KEY (id_orden) REFERENCES ordenes_servicio(id_orden)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_det_serv_servicio FOREIGN KEY (id_servicio) REFERENCES servicios(id_servicio)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 13. categorias_refaccion
CREATE TABLE categorias_refaccion (
    id_categoria INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre_categoria VARCHAR(60) NOT NULL UNIQUE
) ENGINE=InnoDB;

-- 14. proveedores
CREATE TABLE proveedores (
    id_proveedor INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre_empresa VARCHAR(100) NOT NULL UNIQUE,
    nombre_contacto VARCHAR(100) NULL,
    telefono CHAR(10) NOT NULL UNIQUE,
    correo VARCHAR(120) NULL UNIQUE,
    direccion VARCHAR(200) NULL,
    activo TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB;

-- 15. refacciones
CREATE TABLE refacciones (
    id_refaccion INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    codigo VARCHAR(30) NOT NULL UNIQUE,
    nombre_refaccion VARCHAR(100) NOT NULL,
    existencia INT UNSIGNED NOT NULL DEFAULT 0,
    existencia_minima INT UNSIGNED NOT NULL DEFAULT 5,
    precio_compra DECIMAL(10,2) NOT NULL,
    precio_venta DECIMAL(10,2) NOT NULL,
    id_categoria INT UNSIGNED NOT NULL,
    id_proveedor INT UNSIGNED NOT NULL,
    CONSTRAINT chk_refaccion_precios CHECK (precio_compra >= 0 AND precio_venta >= precio_compra),
    CONSTRAINT fk_refacciones_categoria FOREIGN KEY (id_categoria) REFERENCES categorias_refaccion(id_categoria)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_refacciones_proveedor FOREIGN KEY (id_proveedor) REFERENCES proveedores(id_proveedor)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 16. detalle_orden_refaccion
CREATE TABLE detalle_orden_refaccion (
    id_detalle_refaccion INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    id_orden INT UNSIGNED NOT NULL,
    id_refaccion INT UNSIGNED NOT NULL,
    cantidad SMALLINT UNSIGNED NOT NULL DEFAULT 1,
    precio_unitario DECIMAL(10,2) NOT NULL,
    CONSTRAINT chk_det_ref_cant CHECK (cantidad >= 1),
    CONSTRAINT chk_det_ref_precio CHECK (precio_unitario >= 0),
    CONSTRAINT fk_det_ref_orden FOREIGN KEY (id_orden) REFERENCES ordenes_servicio(id_orden)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_det_ref_refaccion FOREIGN KEY (id_refaccion) REFERENCES refacciones(id_refaccion)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 17. compras
CREATE TABLE compras (
    id_compra INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    folio_compra VARCHAR(15) NOT NULL UNIQUE,
    id_proveedor INT UNSIGNED NOT NULL,
    id_empleado INT UNSIGNED NOT NULL,
    fecha_compra DATE NOT NULL DEFAULT (CURRENT_DATE),
    total DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    estatus ENUM('pendiente', 'recibida', 'cancelada') NOT NULL DEFAULT 'pendiente',
    CONSTRAINT chk_compra_total CHECK (total >= 0),
    CONSTRAINT fk_compras_proveedor FOREIGN KEY (id_proveedor) REFERENCES proveedores(id_proveedor)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_compras_empleado FOREIGN KEY (id_empleado) REFERENCES empleados(id_empleado)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 18. detalle_compra
CREATE TABLE detalle_compra (
    id_detalle_compra INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    id_compra INT UNSIGNED NOT NULL,
    id_refaccion INT UNSIGNED NOT NULL,
    cantidad INT UNSIGNED NOT NULL,
    costo_unitario DECIMAL(10,2) NOT NULL,
    CONSTRAINT chk_det_comp_cant CHECK (cantidad >= 1),
    CONSTRAINT chk_det_comp_costo CHECK (costo_unitario > 0),
    CONSTRAINT fk_det_comp_compra FOREIGN KEY (id_compra) REFERENCES compras(id_compra)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_det_comp_refaccion FOREIGN KEY (id_refaccion) REFERENCES refacciones(id_refaccion)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 19. facturas
CREATE TABLE facturas (
    id_factura INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    folio_factura VARCHAR(15) NOT NULL UNIQUE,
    id_orden INT UNSIGNED NOT NULL UNIQUE,
    fecha_emision DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    subtotal DECIMAL(12,2) NOT NULL,
    iva DECIMAL(12,2) NOT NULL,
    total DECIMAL(12,2) NOT NULL,
    estatus ENUM('pendiente', 'parcial', 'pagada', 'cancelada') NOT NULL DEFAULT 'pendiente',
    CONSTRAINT chk_factura_totales CHECK (subtotal > 0 AND iva >= 0 AND total = ROUND(subtotal + iva, 2)),
    CONSTRAINT fk_facturas_orden FOREIGN KEY (id_orden) REFERENCES ordenes_servicio(id_orden)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 20. pagos
CREATE TABLE pagos (
    id_pago INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    id_factura INT UNSIGNED NOT NULL,
    fecha_pago DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    monto DECIMAL(12,2) NOT NULL,
    metodo_pago ENUM('efectivo', 'tarjeta', 'transferencia') NOT NULL,
    referencia VARCHAR(50) NULL,
    CONSTRAINT chk_pago_monto CHECK (monto > 0),
    CONSTRAINT fk_pagos_factura FOREIGN KEY (id_factura) REFERENCES facturas(id_factura)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 21. historial_mantenimiento
CREATE TABLE historial_mantenimiento (
    id_historial INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    id_vehiculo INT UNSIGNED NOT NULL,
    id_orden INT UNSIGNED NOT NULL UNIQUE,
    fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    kilometraje INT UNSIGNED NOT NULL,
    resumen TEXT NOT NULL,
    CONSTRAINT fk_historial_vehiculo FOREIGN KEY (id_vehiculo) REFERENCES vehiculos(id_vehiculo)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_historial_orden FOREIGN KEY (id_orden) REFERENCES ordenes_servicio(id_orden)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ============================================================================
-- DATOS INICIALES (SEEDERS DE PRUEBA)
-- Contraseñas reales cifradas con password_hash() (RN-20):
--   admin    -> Admin2026
--   recep    -> Recep2026
--   carlos   -> Mecanico2026
--   ana      -> Mecanico2026
-- ============================================================================

INSERT INTO roles_puestos (id_rol, nombre_rol, descripcion) VALUES
(1, 'Administrador', 'Acceso completo a todos los módulos, reportes y bitácora'),
(2, 'Recepcionista', 'Gestión de clientes, vehículos, citas, órdenes, facturación y consulta de inventario'),
(3, 'Mecanico', 'Atención de órdenes asignadas, agenda propia, historial e inventario en solo lectura');

INSERT INTO empleados (id_empleado, nombre, apellidos, telefono, correo, fecha_ingreso, id_rol, activo) VALUES
(1, 'Miriam', 'Morales Zaragoza', '4831001001', 'admin@autotech.mx', '2024-01-15', 1, 1),
(2, 'Laura', 'Gómez Castillo', '4831001002', 'recepcion@autotech.mx', '2024-03-10', 2, 1),
(3, 'Carlos', 'Ruiz Mendoza', '4831001003', 'carlos.ruiz@autotech.mx', '2024-02-01', 3, 1),
(4, 'Ana', 'López Herrera', '4831001004', 'ana.lopez@autotech.mx', '2024-05-20', 3, 1);

INSERT INTO usuarios (id_usuario, nombre_usuario, contrasena_hash, id_empleado, activo) VALUES
(1, 'admin', '$2y$10$lw1rJkXzigHLGkzhcUrOguKo4t7Rl0Q1qStfyQNG72uzb3dk1VOZy', 1, 1),
(2, 'recep', '$2y$10$LVfljNy.EJ2Dxy8IY9LQCeoTtbKFuGMyNQ7ApZ7e/rK2DojojtPza', 2, 1),
(3, 'carlos', '$2y$10$NRt1OCFa49fhgbnff2uoZOseFi8k.VbxmxGDoyr.2y052.GHuLk5G', 3, 1),
(4, 'ana', '$2y$10$NRt1OCFa49fhgbnff2uoZOseFi8k.VbxmxGDoyr.2y052.GHuLk5G', 4, 1);

INSERT INTO marcas_vehiculo (id_marca, nombre_marca) VALUES
(1, 'Nissan'),
(2, 'Chevrolet'),
(3, 'Ford'),
(4, 'Toyota'),
(5, 'Volkswagen');

INSERT INTO modelos_vehiculo (id_modelo, id_marca, nombre_modelo) VALUES
(1, 1, 'Versa'),
(2, 1, 'Sentra'),
(3, 1, 'NP300'),
(4, 2, 'Aveo'),
(5, 2, 'Onix'),
(6, 3, 'Ranger'),
(7, 3, 'Figo'),
(8, 4, 'Corolla'),
(9, 4, 'Hilux'),
(10, 5, 'Jetta'),
(11, 5, 'Vento');

INSERT INTO categorias_refaccion (id_categoria, nombre_categoria) VALUES
(1, 'Motor'),
(2, 'Frenos'),
(3, 'Suspensión'),
(4, 'Eléctrico'),
(5, 'Lubricantes y Fluidos');

INSERT INTO proveedores (id_proveedor, nombre_empresa, nombre_contacto, telefono, correo, direccion) VALUES
(1, 'Refaccionaria del Norte SA', 'Roberto Díaz', '5511223344', 'ventas@refnorte.mx', 'Av. Industrial 240'),
(2, 'AutoPartes Huasteca', 'Elena Vargas', '4831122334', 'pedidos@aphuasteca.mx', 'Blvd. México-Laredo 115'),
(3, 'Lubricantes y Filtros MX', 'Jorge Medina', '5544332211', 'contacto@lubrimx.com', 'Calle Central 88'),
(4, 'Frenos y Suspensión Total', 'Patricia Cruz', '5566778899', 'ventas@frenostotal.mx', 'Av. Reforma 512');

INSERT INTO servicios (id_servicio, nombre_servicio, descripcion, precio_base, tiempo_estimado_min) VALUES
(1, 'Cambio de aceite y filtro', 'Cambio de aceite sintético y revisión de niveles', 500.00, 45),
(2, 'Afinación mayor', 'Cambio de bujías, filtros de aire/gasolina y limpieza de inyectores', 1450.00, 120),
(3, 'Revisión y cambio de frenos', 'Inspección de discos, tambores y reemplazo de balatas', 850.00, 90),
(4, 'Diagnóstico computarizado', 'Escaneo OBD-II completo y reporte de códigos de falla', 450.00, 40),
(5, 'Alineación y balanceo', 'Alineación computarizada y balanceo de 4 ruedas', 650.00, 60),
(6, 'Mantenimiento de suspensión', 'Revisión de amortiguadores, rótulas y terminales', 950.00, 120);

INSERT INTO refacciones (id_refaccion, codigo, nombre_refaccion, existencia, existencia_minima, precio_compra, precio_venta, id_categoria, id_proveedor) VALUES
(1, 'REF-001', 'Filtro de aceite sintético', 12, 5, 110.00, 200.00, 5, 3),
(2, 'REF-002', 'Juego de balatas delanteras', 5, 5, 390.00, 650.00, 2, 4),
(3, 'REF-003', 'Bujías de iridio (pieza)', 2, 5, 75.00, 120.00, 1, 1),
(4, 'REF-004', 'Filtro de aire estándar', 4, 5, 95.00, 180.00, 1, 2),
(5, 'REF-005', 'Aceite sintético 5W-30 (Litro)', 24, 8, 130.00, 220.00, 5, 3),
(6, 'REF-006', 'Amortiguador delantero', 6, 4, 680.00, 1050.00, 3, 4),
(7, 'REF-007', 'Batería 12V 600CCA', 3, 2, 1650.00, 2350.00, 4, 2);

INSERT INTO clientes (id_cliente, nombre, apellidos, telefono, correo, direccion, fecha_registro) VALUES
(1, 'Luis', 'Hernández Pérez', '5512345678', 'luis.hernandez@correo.com', 'Calle Hidalgo 45', '2026-09-12'),
(2, 'María', 'Torres Méndez', '5523456789', 'maria.torres@correo.com', 'Av. Juárez 120', '2026-09-20'),
(3, 'Jorge', 'Ramírez Soto', '5534567890', 'jorge.ramirez@correo.com', 'Col. Centro #18', '2026-10-05');

INSERT INTO vehiculos (id_vehiculo, id_cliente, id_modelo, placas, vin, anio, color, kilometraje) VALUES
(1, 1, 1, 'ABC-123-A', '3N1CN7AD5LL812345', 2020, 'Gris', 65000),
(2, 2, 4, 'XYZ-456-B', 'LSGHD52H0KD123456', 2019, 'Rojo', 82400),
(3, 3, 6, 'JKL-789-C', '8AFAR23N2MJ654321', 2021, 'Blanco', 48900);

INSERT INTO ordenes_servicio (id_orden, folio, id_vehiculo, id_empleado, fecha_ingreso, fecha_estimada_entrega, kilometraje_ingreso, diagnostico, estatus) VALUES
(1, 'OS-0001', 1, 3, '2026-11-28 09:30:00', '2026-12-02', 65000, 'Servicio preventivo de 65,000 km y revisión general', 'en_proceso'),
(2, 'OS-0002', 2, 4, '2026-11-29 11:00:00', '2026-12-03', 82400, 'Ruido al frenar en eje delantero', 'en_diagnostico'),
(3, 'OS-0003', 3, 3, '2026-11-25 10:00:00', '2026-11-26', 48900, 'Afinación completa y cambio de aceite', 'terminado');

INSERT INTO detalle_orden_servicio (id_orden, id_servicio, cantidad, precio_unitario) VALUES
(1, 1, 1, 500.00),
(2, 3, 1, 850.00),
(3, 2, 1, 1450.00),
(3, 1, 1, 500.00);

INSERT INTO detalle_orden_refaccion (id_orden, id_refaccion, cantidad, precio_unitario) VALUES
(1, 1, 1, 200.00),
(3, 1, 1, 200.00),
(3, 5, 4, 220.00);

INSERT INTO historial_mantenimiento (id_vehiculo, id_orden, fecha, kilometraje, resumen) VALUES
(3, 3, '2026-11-26 16:30:00', 48900, 'Afinación mayor, cambio de aceite y filtro.');

INSERT INTO facturas (id_factura, folio_factura, id_orden, fecha_emision, subtotal, iva, total, estatus) VALUES
(1, 'F-0001', 3, '2026-11-26 17:00:00', 3030.00, 484.80, 3514.80, 'parcial');

INSERT INTO pagos (id_factura, fecha_pago, monto, metodo_pago, referencia) VALUES
(1, '2026-11-26 17:15:00', 2000.00, 'transferencia', 'SPEI-99887766');
