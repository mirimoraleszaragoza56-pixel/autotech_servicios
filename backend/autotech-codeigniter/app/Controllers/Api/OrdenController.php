<?php

namespace App\Controllers\Api;

use App\Models\BitacoraModel;
use App\Models\CitaModel;
use App\Models\EmpleadoModel;
use App\Models\OrdenModel;
use App\Models\RefaccionModel;
use App\Models\VehiculoModel;
use CodeIgniter\HTTP\ResponseInterface;
use Throwable;

/**
 * RF-14 a RF-19: Órdenes de Servicio completas.
 */
class OrdenController extends BaseApiController
{
    public function servicios(): ResponseInterface
    {
        return $this->ok(['servicios' => (new OrdenModel())->listarCatalogoServicios()]);
    }

    public function listar(): ResponseInterface
    {
        $estatus = trim((string) ($this->request->getGet('estatus') ?? ''));
        $folio   = trim((string) ($this->request->getGet('folio') ?? ''));
        $paginaRaw = $this->request->getGet('pagina') ?? 1;
        $pagina = filter_var($paginaRaw, FILTER_VALIDATE_INT);

        $validos = ['recibido', 'en_diagnostico', 'en_proceso', 'esperando_refaccion', 'terminado', 'entregado', 'cancelado'];
        $errors = [];

        if ($estatus !== '' && ! in_array($estatus, $validos, true)) {
            $errors['estatus'] = 'Estatus no válido.';
        }
        if ($folio !== '' && ! preg_match('/^[A-Za-z0-9-]{1,15}$/', $folio)) {
            $errors['folio'] = 'Folio no válido.';
        }
        if ($pagina === false || $pagina < 1) {
            $errors['pagina'] = 'Página no válida.';
        }
        if ($errors !== []) {
            return $this->failValidation($errors);
        }

        $rol = mb_strtolower((string) session()->get('rol'));
        $soloMecanico = $rol === 'mecanico' ? (int) session()->get('id_empleado') : null;

        return $this->ok((new OrdenModel())->listarFiltradas([
            'estatus' => $estatus,
            'folio'   => $folio,
        ], $soloMecanico, (int) $pagina));
    }

    public function detalle(int $id): ResponseInterface
    {
        $ordenModel = new OrdenModel();
        $orden = $ordenModel->obtenerDetalleCompleto($id);
        if ($orden === null) {
            return $this->failNotFound('La orden no existe.');
        }

        $rol = mb_strtolower((string) session()->get('rol'));
        if ($rol === 'mecanico' && (int) $orden['id_empleado'] !== (int) session()->get('id_empleado')) {
            return $this->failForbidden('Solo puede consultar las órdenes que tiene asignadas.');
        }

        return $this->ok($orden);
    }

    public function crear(): ResponseInterface
    {
        $input = $this->getJsonInput();

        $idVehiculo    = (int) ($input['id_vehiculo'] ?? 0);
        $idEmpleado    = (int) ($input['id_empleado'] ?? 0);
        $kmRaw         = $input['kilometraje_ingreso'] ?? null;
        $km            = filter_var($kmRaw, FILTER_VALIDATE_INT);
        $fechaEstimada = trim((string) ($input['fecha_estimada_entrega'] ?? ''));
        $diagnostico   = trim((string) ($input['diagnostico'] ?? ''));
        $idCita        = ! empty($input['id_cita']) ? (int) $input['id_cita'] : null;

        $errors = [];
        $vehiculo = (new VehiculoModel())->find($idVehiculo);
        if ($vehiculo === null) {
            $errors['id_vehiculo'] = 'Seleccione un vehículo registrado.';
        }

        if (! (new EmpleadoModel())->esMecanicoActivo($idEmpleado)) {
            $errors['id_empleado'] = 'Seleccione el mecánico responsable.';
        }

        if ($km === false || $km < 0) {
            $errors['kilometraje_ingreso'] = 'Ingrese un kilometraje válido.';
        } elseif ($vehiculo !== null && $km < (int) $vehiculo['kilometraje']) {
            $errors['kilometraje_ingreso'] = "El kilometraje no puede ser menor al registrado ({$vehiculo['kilometraje']} km).";
        }

        if ($fechaEstimada !== '' && (! preg_match('/^\d{4}-\d{2}-\d{2}$/', $fechaEstimada) || $fechaEstimada < date('Y-m-d'))) {
            $errors['fecha_estimada_entrega'] = 'La fecha de entrega no puede ser pasada.';
        }

        if (mb_strlen($diagnostico) > 1000) {
            $errors['diagnostico'] = 'El diagnóstico es demasiado largo.';
        }

        if ($errors !== []) {
            return $this->failValidation($errors);
        }

        $citaModel = new CitaModel();
        $ordenModel = new OrdenModel();
        if ($idCita !== null) {
            $cita = $citaModel->find($idCita);
            $yaTieneOrden = $ordenModel->where('id_cita', $idCita)->first() !== null;
            if ($cita === null || (int) $cita['id_vehiculo'] !== $idVehiculo || $cita['estatus'] === 'cancelada' || $yaTieneOrden) {
                return $this->failConflict('La cita no es válida para esta orden.');
            }
        }

        $db = db_connect();
        $db->transBegin();
        try {
            $folio = $ordenModel->generarFolio();
            $idOrden = (int) $ordenModel->insert([
                'folio'                  => $folio,
                'id_vehiculo'            => $idVehiculo,
                'id_empleado'            => $idEmpleado,
                'id_cita'                => $idCita,
                'fecha_ingreso'          => date('Y-m-d H:i:s'),
                'fecha_estimada_entrega' => $fechaEstimada !== '' ? $fechaEstimada : null,
                'kilometraje_ingreso'    => (int) $km,
                'diagnostico'            => $diagnostico !== '' ? $diagnostico : null,
                'estatus'                => 'recibido',
            ]);

            if ($idCita !== null) {
                $citaModel->update($idCita, ['estatus' => 'cumplida']);
            }

            if ($db->transStatus() === false) {
                $db->transRollback();
                return $this->failServer();
            }

            $db->transCommit();

            BitacoraModel::registrar(
                (int) session()->get('id_usuario'),
                'INSERT',
                'ordenes_servicio',
                $idOrden,
                "Creación de orden {$folio}"
            );

            return $this->created([
                'id_orden' => $idOrden,
                'folio'    => $folio,
                'estatus'  => 'recibido',
            ], 'Orden creada');
        } catch (Throwable $e) {
            $db->transRollback();
            return $this->failServer();
        }
    }

    private function verificarPermisoEdicionOrden(array $orden): ?ResponseInterface
    {
        $rol = mb_strtolower((string) session()->get('rol'));
        if ($rol === 'mecanico' && (int) $orden['id_empleado'] !== (int) session()->get('id_empleado')) {
            return $this->failForbidden('Solo el mecánico responsable puede modificar esta orden.');
        }
        if (OrdenModel::esOrdenCerrada($orden['estatus'])) {
            return $this->failConflict('La orden ya no admite cambios.');
        }
        return null;
    }

    public function agregarServicio(int $id): ResponseInterface
    {
        $ordenModel = new OrdenModel();
        $orden = $ordenModel->find($id);
        if ($orden === null) {
            return $this->failNotFound('La orden no existe.');
        }

        if ($resp = $this->verificarPermisoEdicionOrden($orden)) {
            return $resp;
        }

        $input = $this->getJsonInput();
        $idServicio = (int) ($input['id_servicio'] ?? 0);
        $cantidad   = filter_var($input['cantidad'] ?? 1, FILTER_VALIDATE_INT);

        $db = db_connect();
        $servicio = $db->table('servicios')
            ->where('id_servicio', $idServicio)
            ->where('activo', 1)
            ->get()
            ->getRowArray();

        $errors = [];
        if ($servicio === null) {
            $errors['id_servicio'] = 'Seleccione un servicio válido.';
        }
        if ($cantidad === false || $cantidad < 1 || $cantidad > 99) {
            $errors['cantidad'] = 'La cantidad debe ser de 1 a 99.';
        }
        if ($errors !== []) {
            return $this->failValidation($errors);
        }

        $existente = $db->table('detalle_orden_servicio')
            ->where('id_orden', $id)
            ->where('id_servicio', $idServicio)
            ->get()
            ->getRowArray();

        if ($existente !== null) {
            $nuevaCantidad = (int) $existente['cantidad'] + (int) $cantidad;
            $db->table('detalle_orden_servicio')
                ->where('id_detalle_servicio', $existente['id_detalle_servicio'])
                ->update(['cantidad' => $nuevaCantidad]);
            $idDetalle = (int) $existente['id_detalle_servicio'];
            $precioUnitario = (float) $existente['precio_unitario'];
            $cantFinal = $nuevaCantidad;
        } else {
            // RN-10: precio congelado al momento de agregar
            $precioUnitario = (float) $servicio['precio_base'];
            $db->table('detalle_orden_servicio')->insert([
                'id_orden'        => $id,
                'id_servicio'     => $idServicio,
                'cantidad'        => (int) $cantidad,
                'precio_unitario' => $precioUnitario,
            ]);
            $idDetalle = (int) $db->insertID();
            $cantFinal = (int) $cantidad;
        }

        BitacoraModel::registrar(
            (int) session()->get('id_usuario'),
            'INSERT',
            'detalle_orden_servicio',
            $idDetalle,
            "Servicio {$servicio['nombre_servicio']} x{$cantidad} en orden {$orden['folio']}"
        );

        return $this->created([
            'partida' => [
                'id_detalle_servicio' => $idDetalle,
                'servicio'            => $servicio['nombre_servicio'],
                'cantidad'            => $cantFinal,
                'precio_unitario'     => $precioUnitario,
            ],
            'totales' => $ordenModel->calcularTotales($id),
        ], 'Servicio agregado');
    }

    public function agregarRefaccion(int $id): ResponseInterface
    {
        $ordenModel = new OrdenModel();
        $orden = $ordenModel->find($id);
        if ($orden === null) {
            return $this->failNotFound('La orden no existe.');
        }

        if ($resp = $this->verificarPermisoEdicionOrden($orden)) {
            return $resp;
        }

        $input = $this->getJsonInput();
        $idRefaccion = (int) ($input['id_refaccion'] ?? 0);
        $cantidad    = filter_var($input['cantidad'] ?? 1, FILTER_VALIDATE_INT);

        $refModel = new RefaccionModel();
        $ref = $refModel->find($idRefaccion);

        $errors = [];
        if ($ref === null) {
            $errors['id_refaccion'] = 'Seleccione una refacción válida.';
        }
        if ($cantidad === false || $cantidad < 1 || $cantidad > 99) {
            $errors['cantidad'] = 'La cantidad debe ser de 1 a 99.';
        }
        if ($errors !== []) {
            return $this->failValidation($errors);
        }

        if ((int) $ref['existencia'] < (int) $cantidad) {
            return $this->failConflict("Existencia insuficiente: solo hay {$ref['existencia']} piezas.");
        }

        $db = db_connect();
        $db->transBegin();
        try {
            $nuevaExistencia = (int) $ref['existencia'] - (int) $cantidad;
            $refModel->update($idRefaccion, ['existencia' => $nuevaExistencia]);

            // RN-10: precio congelado
            $precioUnitario = (float) $ref['precio_venta'];
            $db->table('detalle_orden_refaccion')->insert([
                'id_orden'        => $id,
                'id_refaccion'    => $idRefaccion,
                'cantidad'        => (int) $cantidad,
                'precio_unitario' => $precioUnitario,
            ]);
            $idDetalle = (int) $db->insertID();

            if ($db->transStatus() === false) {
                $db->transRollback();
                return $this->failServer();
            }

            $db->transCommit();

            BitacoraModel::registrar(
                (int) session()->get('id_usuario'),
                'INSERT',
                'detalle_orden_refaccion',
                $idDetalle,
                "Refacción {$ref['nombre_refaccion']} x{$cantidad} en orden {$orden['folio']}"
            );

            $estadoStock = RefaccionModel::calcularEstadoStock($nuevaExistencia, (int) $ref['existencia_minima']);

            return $this->created([
                'partida' => [
                    'id_detalle_refaccion' => $idDetalle,
                    'refaccion'            => $ref['nombre_refaccion'],
                    'cantidad'             => (int) $cantidad,
                    'precio_unitario'      => $precioUnitario,
                ],
                'existencia_restante' => $nuevaExistencia,
                'estado_stock'        => $estadoStock,
                'totales'             => $ordenModel->calcularTotales($id),
            ], 'Refacción agregada');
        } catch (Throwable $e) {
            $db->transRollback();
            return $this->failServer();
        }
    }

    public function quitarServicio(int $id, int $idDetalle): ResponseInterface
    {
        $ordenModel = new OrdenModel();
        $orden = $ordenModel->find($id);
        if ($orden === null) {
            return $this->failNotFound('La orden no existe.');
        }

        if ($resp = $this->verificarPermisoEdicionOrden($orden)) {
            return $resp;
        }

        $db = db_connect();
        $detalle = $db->table('detalle_orden_servicio')
            ->where('id_detalle_servicio', $idDetalle)
            ->where('id_orden', $id)
            ->get()
            ->getRowArray();

        if ($detalle === null) {
            return $this->failNotFound('La partida no existe en esta orden.');
        }

        $db->table('detalle_orden_servicio')->where('id_detalle_servicio', $idDetalle)->delete();

        BitacoraModel::registrar(
            (int) session()->get('id_usuario'),
            'DELETE',
            'detalle_orden_servicio',
            $idDetalle,
            "Servicio retirado de orden {$orden['folio']}"
        );

        return $this->ok([
            'totales' => $ordenModel->calcularTotales($id),
        ], 'Servicio eliminado de la orden');
    }

    public function quitarRefaccion(int $id, int $idDetalle): ResponseInterface
    {
        $ordenModel = new OrdenModel();
        $orden = $ordenModel->find($id);
        if ($orden === null) {
            return $this->failNotFound('La orden no existe.');
        }

        if ($resp = $this->verificarPermisoEdicionOrden($orden)) {
            return $resp;
        }

        $db = db_connect();
        $detalle = $db->table('detalle_orden_refaccion')
            ->where('id_detalle_refaccion', $idDetalle)
            ->where('id_orden', $id)
            ->get()
            ->getRowArray();

        if ($detalle === null) {
            return $this->failNotFound('La partida no existe en esta orden.');
        }

        $db->transBegin();
        try {
            $db->table('detalle_orden_refaccion')->where('id_detalle_refaccion', $idDetalle)->delete();
            $db->table('refacciones')
                ->set('existencia', 'existencia + ' . (int) $detalle['cantidad'], false)
                ->where('id_refaccion', (int) $detalle['id_refaccion'])
                ->update();

            if ($db->transStatus() === false) {
                $db->transRollback();
                return $this->failServer();
            }

            $db->transCommit();

            $ref = (new RefaccionModel())->find((int) $detalle['id_refaccion']);

            BitacoraModel::registrar(
                (int) session()->get('id_usuario'),
                'DELETE',
                'detalle_orden_refaccion',
                $idDetalle,
                "Refacción retirada y devuelta al inventario (orden {$orden['folio']})"
            );

            return $this->ok([
                'totales'             => $ordenModel->calcularTotales($id),
                'existencia_restante' => (int) ($ref['existencia'] ?? 0),
            ], 'Refacción eliminada y devuelta al inventario');
        } catch (Throwable $e) {
            $db->transRollback();
            return $this->failServer();
        }
    }

    public function cambiarEstatus(int $id): ResponseInterface
    {
        $ordenModel = new OrdenModel();
        $orden = $ordenModel->find($id);
        if ($orden === null) {
            return $this->failNotFound('La orden no existe.');
        }

        // RN-08: solo mecánico responsable o administrador
        $rol = mb_strtolower((string) session()->get('rol'));
        if ($rol !== 'administrador' && ! ($rol === 'mecanico' && (int) $orden['id_empleado'] === (int) session()->get('id_empleado'))) {
            return $this->failForbidden('Solo el mecánico responsable puede cambiar el estatus.');
        }

        $input = $this->getJsonInput();
        $nuevoEstatus = trim((string) ($input['estatus'] ?? ''));
        $diagnostico  = isset($input['diagnostico']) ? trim((string) $input['diagnostico']) : null;

        $todos = ['recibido', 'en_diagnostico', 'en_proceso', 'esperando_refaccion', 'terminado', 'entregado', 'cancelado'];
        if (! in_array($nuevoEstatus, $todos, true)) {
            return $this->failValidation(['estatus' => 'Estatus no válido.']);
        }

        $permitidos = OrdenModel::transicionesPermitidas($orden['estatus']);
        if (! in_array($nuevoEstatus, $permitidos, true)) {
            return $this->failConflict("No se puede pasar de {$orden['estatus']} a {$nuevoEstatus}.");
        }

        $db = db_connect();
        $db->transBegin();
        try {
            $updates = ['estatus' => $nuevoEstatus];
            if ($diagnostico !== null) {
                $updates['diagnostico'] = $diagnostico;
            }
            if ($nuevoEstatus === 'entregado') {
                $updates['fecha_entrega'] = date('Y-m-d H:i:s');
            }

            $ordenModel->update($id, $updates);

            if ($nuevoEstatus === 'terminado') {
                // Actualizar kilometraje del vehículo y generar registro en historial_mantenimiento
                $db->table('vehiculos')
                    ->where('id_vehiculo', (int) $orden['id_vehiculo'])
                    ->update(['kilometraje' => (int) $orden['kilometraje_ingreso']]);

                $servRows = $db->table('detalle_orden_servicio ds')
                    ->select('s.nombre_servicio')
                    ->join('servicios s', 's.id_servicio = ds.id_servicio')
                    ->where('ds.id_orden', $id)
                    ->get()
                    ->getResultArray();

                $resumenServicios = implode(', ', array_column($servRows, 'nombre_servicio'));
                $resumen = $resumenServicios !== '' ? $resumenServicios : ($orden['diagnostico'] ?: 'Servicio completado en taller.');

                $existeHist = $db->table('historial_mantenimiento')->where('id_orden', $id)->countAllResults() > 0;
                if (! $existeHist) {
                    $db->table('historial_mantenimiento')->insert([
                        'id_vehiculo' => (int) $orden['id_vehiculo'],
                        'id_orden'    => $id,
                        'fecha'       => date('Y-m-d H:i:s'),
                        'kilometraje' => (int) $orden['kilometraje_ingreso'],
                        'resumen'     => $resumen,
                    ]);
                }
            }

            if ($nuevoEstatus === 'cancelado') {
                // RN-11: devolver todas las refacciones de la orden al inventario
                $refs = $db->table('detalle_orden_refaccion')
                    ->where('id_orden', $id)
                    ->get()
                    ->getResultArray();

                foreach ($refs as $r) {
                    $db->table('refacciones')
                        ->set('existencia', 'existencia + ' . (int) $r['cantidad'], false)
                        ->where('id_refaccion', (int) $r['id_refaccion'])
                        ->update();
                }
            }

            if ($db->transStatus() === false) {
                $db->transRollback();
                return $this->failServer();
            }

            $db->transCommit();

            BitacoraModel::registrar(
                (int) session()->get('id_usuario'),
                'UPDATE',
                'ordenes_servicio',
                $id,
                "Cambio de estatus de {$orden['folio']}: {$orden['estatus']} -> {$nuevoEstatus}"
            );

            return $this->ok([
                'id_orden'           => $id,
                'estatus'            => $nuevoEstatus,
                'estatus_permitidos' => OrdenModel::transicionesPermitidas($nuevoEstatus),
            ], 'Estatus actualizado');
        } catch (Throwable $e) {
            $db->transRollback();
            return $this->failServer();
        }
    }
}
