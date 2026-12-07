<?php

use CodeIgniter\Router\RouteCollection;

/** @var RouteCollection $routes */
$routes->get('/', 'Home::index');

// Preflight CORS para cualquier ruta /api/*
$routes->options('api/(:any)', static fn () => service('response')->setStatusCode(204));

// API REST JSON de AutoTech Servicios (RF-01 a RF-30)
$routes->group('api', ['namespace' => 'App\Controllers\Api'], static function (RouteCollection $routes) {
    // Públicas
    $routes->get('health', 'HealthController::index');
    $routes->post('auth/login', 'AuthController::login');   // RF-01
    $routes->get('auth/me', 'AuthController::me');

    // Requieren sesión activa
    $routes->group('', ['filter' => 'auth'], static function (RouteCollection $routes) {
        $routes->post('auth/logout', 'AuthController::logout'); // RF-02
        $routes->get('dashboard', 'DashboardController::index');

        // Catálogos auxiliares compartidos
        $routes->get('mecanicos', 'EmpleadoController::mecanicos');
        $routes->get('marcas', 'VehiculoController::marcas');
        $routes->get('modelos', 'VehiculoController::modelos'); // RF-09 auxiliar
        $routes->get('servicios', 'OrdenController::servicios');
        $routes->get('categorias', 'RefaccionController::categorias');

        // 4.1 Seguridad y personal (solo Administrador)
        $routes->get('empleados', 'EmpleadoController::listar', ['filter' => 'role:Administrador']);                // RF-04
        $routes->post('empleados', 'EmpleadoController::crear', ['filter' => 'role:Administrador']);                // RF-03
        $routes->put('empleados/(:num)/estado', 'EmpleadoController::cambiarEstado/$1', ['filter' => 'role:Administrador']); // RF-04

        // 4.2 Clientes y vehículos
        $routes->get('clientes', 'ClienteController::buscar', ['filter' => 'role:Administrador,Recepcionista']);    // RF-06
        $routes->post('clientes', 'ClienteController::crear', ['filter' => 'role:Administrador,Recepcionista']);    // RF-05
        $routes->put('clientes/(:num)', 'ClienteController::actualizar/$1', ['filter' => 'role:Administrador,Recepcionista']); // RF-07
        $routes->delete('clientes/(:num)', 'ClienteController::eliminar/$1', ['filter' => 'role:Administrador']);   // RF-08

        $routes->get('vehiculos', 'VehiculoController::listar', ['filter' => 'role:Administrador,Recepcionista']);
        $routes->post('vehiculos', 'VehiculoController::crear', ['filter' => 'role:Administrador,Recepcionista']);  // RF-09
        $routes->get('vehiculos/(:num)/historial', 'VehiculoController::historial/$1');                             // RF-10 (todos los roles)

        // 4.3 Citas
        $routes->get('citas', 'CitaController::listarPorFecha');                                                    // RF-12 (mecánico solo ve las suyas)
        $routes->post('citas', 'CitaController::crear', ['filter' => 'role:Administrador,Recepcionista']);          // RF-11
        $routes->put('citas/(:num)', 'CitaController::actualizar/$1', ['filter' => 'role:Administrador,Recepcionista']); // RF-13

        // 4.4 Órdenes de servicio
        $routes->get('ordenes', 'OrdenController::listar');                                                         // RF-19
        $routes->get('ordenes/(:num)', 'OrdenController::detalle/$1');
        $routes->post('ordenes', 'OrdenController::crear', ['filter' => 'role:Administrador,Recepcionista']);       // RF-14
        $routes->post('ordenes/(:num)/servicios', 'OrdenController::agregarServicio/$1');                           // RF-15
        $routes->post('ordenes/(:num)/refacciones', 'OrdenController::agregarRefaccion/$1');                        // RF-16
        $routes->delete('ordenes/(:num)/servicios/(:num)', 'OrdenController::quitarServicio/$1/$2');                // RF-17
        $routes->delete('ordenes/(:num)/refacciones/(:num)', 'OrdenController::quitarRefaccion/$1/$2');             // RF-17
        $routes->put('ordenes/(:num)/estatus', 'OrdenController::cambiarEstatus/$1', ['filter' => 'role:Administrador,Mecanico']); // RF-18

        // 4.5 Inventario
        $routes->get('refacciones', 'RefaccionController::listar');                                                 // RF-21 (todos los roles; mecánico solo lectura)
        $routes->post('refacciones', 'RefaccionController::crear', ['filter' => 'role:Administrador']);             // RF-20
        $routes->put('refacciones/(:num)', 'RefaccionController::actualizar/$1', ['filter' => 'role:Administrador']); // RF-22

        // 4.6 Proveedores y compras (solo Administrador)
        $routes->get('proveedores', 'ProveedorController::listar', ['filter' => 'role:Administrador']);
        $routes->post('proveedores', 'ProveedorController::crear', ['filter' => 'role:Administrador']);             // RF-23
        $routes->get('compras', 'CompraController::listar', ['filter' => 'role:Administrador']);
        $routes->post('compras', 'CompraController::crear', ['filter' => 'role:Administrador']);                    // RF-24
        $routes->put('compras/(:num)/recibir', 'CompraController::recibir/$1', ['filter' => 'role:Administrador']); // RF-25

        // 4.7 Facturación y pagos (Administrador, Recepcionista)
        $routes->get('facturas', 'FacturaController::listar', ['filter' => 'role:Administrador,Recepcionista']);    // RF-28
        $routes->get('facturas/(:num)', 'FacturaController::comprobante/$1', ['filter' => 'role:Administrador,Recepcionista']);
        $routes->post('facturas', 'FacturaController::generar', ['filter' => 'role:Administrador,Recepcionista']);  // RF-26
        $routes->post('facturas/(:num)/pagos', 'FacturaController::registrarPago/$1', ['filter' => 'role:Administrador,Recepcionista']); // RF-27

        // 4.8 Reportes y auditoría (solo Administrador)
        $routes->get('reportes/(:alpha)', 'ReporteController::generar/$1', ['filter' => 'role:Administrador']);     // RF-29
        $routes->get('bitacora', 'BitacoraController::listar', ['filter' => 'role:Administrador']);                 // RF-30
    });
});
