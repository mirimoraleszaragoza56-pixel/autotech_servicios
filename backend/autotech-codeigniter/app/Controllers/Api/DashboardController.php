<?php

namespace App\Controllers\Api;

use CodeIgniter\HTTP\ResponseInterface;

/**
 * Dashboard principal operativo:
 * - Órdenes activas
 * - Citas del día
 * - Refacciones con stock bajo / mínimo
 * - Ingresos del mes
 * - Órdenes recientes y alertas de inventario
 */
class DashboardController extends BaseApiController
{
    public function index(): ResponseInterface
    {
        $db = db_connect();
        $rol = mb_strtolower((string) session()->get('rol'));
        $idEmpleado = (int) session()->get('id_empleado');
        $esMecanico = $rol === 'mecanico';

        // Órdenes activas
        $ordenesActivasBuilder = $db->table('ordenes_servicio')
            ->whereIn('estatus', ['recibido', 'en_diagnostico', 'en_proceso', 'esperando_refaccion']);
        if ($esMecanico) {
            $ordenesActivasBuilder->where('id_empleado', $idEmpleado);
        }
        $ordenesActivas = $ordenesActivasBuilder->countAllResults();

        // Citas del día
        $citasHoyBuilder = $db->table('citas')
            ->where('DATE(fecha_hora)', date('Y-m-d'))
            ->where('estatus !=', 'cancelada');
        if ($esMecanico) {
            $citasHoyBuilder->where('id_empleado', $idEmpleado);
        }
        $citasHoy = $citasHoyBuilder->countAllResults();

        // Alertas de stock bajo o en el mínimo
        $alertas = $db->table('refacciones r')
            ->select("r.id_refaccion, r.codigo, r.nombre_refaccion, r.existencia, r.existencia_minima,
                CASE
                    WHEN r.existencia < r.existencia_minima THEN 'bajo'
                    WHEN r.existencia = r.existencia_minima THEN 'minimo'
                    ELSE 'disponible'
                END AS estado_stock", false)
            ->where('r.existencia <= r.existencia_minima', null, false)
            ->orderBy('r.existencia', 'ASC')
            ->limit(8)
            ->get()
            ->getResultArray();

        $stockBajoCount = (int) $db->table('refacciones')
            ->where('existencia <= existencia_minima', null, false)
            ->countAllResults();

        // Ingresos del mes (solo visible para Admin y Recepcionista)
        $ingresosMes = 0.0;
        if (! $esMecanico) {
            $rowIngresos = $db->table('facturas')
                ->selectSum('total')
                ->where('estatus !=', 'cancelada')
                ->where('YEAR(fecha_emision)', date('Y'))
                ->where('MONTH(fecha_emision)', date('m'))
                ->get()
                ->getRowArray();
            $ingresosMes = (float) ($rowIngresos['total'] ?? 0);
        }

        // Órdenes recientes
        $recientesBuilder = $db->table('ordenes_servicio o')
            ->select("o.id_orden, o.folio, o.estatus, o.fecha_ingreso,
                CONCAT(c.nombre, ' ', c.apellidos) AS cliente,
                CONCAT(m.nombre_marca, ' ', mo.nombre_modelo, ' ', v.anio) AS vehiculo,
                v.placas,
                CONCAT(e.nombre, ' ', e.apellidos) AS mecanico")
            ->join('vehiculos v', 'v.id_vehiculo = o.id_vehiculo')
            ->join('clientes c', 'c.id_cliente = v.id_cliente')
            ->join('modelos_vehiculo mo', 'mo.id_modelo = v.id_modelo')
            ->join('marcas_vehiculo m', 'm.id_marca = mo.id_marca')
            ->join('empleados e', 'e.id_empleado = o.id_empleado')
            ->orderBy('o.fecha_ingreso', 'DESC')
            ->limit(6);

        if ($esMecanico) {
            $recientesBuilder->where('o.id_empleado', $idEmpleado);
        }

        return $this->ok([
            'indicadores' => [
                'ordenes_activas' => $ordenesActivas,
                'citas_hoy'       => $citasHoy,
                'stock_bajo'      => $stockBajoCount,
                'ingresos_mes'    => round($ingresosMes, 2),
            ],
            'ordenes_recientes' => $recientesBuilder->get()->getResultArray(),
            'alertas_inventario' => $alertas,
        ]);
    }
}
