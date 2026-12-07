<?php

namespace App\Controllers\Api;

use CodeIgniter\HTTP\ResponseInterface;
use DateTimeImmutable;

/**
 * RF-29 Consultar reportes por periodo (ingresos, servicios, mecanicos).
 * Solo Administrador (RN-21).
 */
class ReporteController extends BaseApiController
{
    public function generar(string $tipo): ResponseInterface
    {
        $desde = trim((string) ($this->request->getGet('desde') ?? ''));
        $hasta = trim((string) ($this->request->getGet('hasta') ?? ''));

        $errors = [];
        if (! in_array($tipo, ['ingresos', 'servicios', 'mecanicos'], true)) {
            $errors['tipo'] = 'Tipo de reporte no válido.';
        }
        if (! preg_match('/^\d{4}-\d{2}-\d{2}$/', $desde) || ! preg_match('/^\d{4}-\d{2}-\d{2}$/', $hasta)) {
            $errors['desde'] = 'Seleccione el periodo.';
        } elseif ($desde > $hasta) {
            $errors['desde'] = 'La fecha inicial no puede ser posterior a la final.';
        } else {
            $d1 = new DateTimeImmutable($desde);
            $d2 = new DateTimeImmutable($hasta);
            $dias = (int) $d1->diff($d2)->days;
            if ($dias > 366) {
                $errors['desde'] = 'El periodo no puede superar un año.';
            }
        }

        if ($errors !== []) {
            return $this->failValidation($errors);
        }

        $db = db_connect();
        $etiquetas = [];
        $valores   = [];
        $filas     = [];

        if ($tipo === 'ingresos') {
            $rows = $db->table('facturas')
                ->select("DATE_FORMAT(fecha_emision, '%Y-%m') AS periodo, COUNT(id_factura) AS facturas, ROUND(SUM(total), 2) AS total", false)
                ->where('estatus !=', 'cancelada')
                ->where('DATE(fecha_emision) >=', $desde)
                ->where('DATE(fecha_emision) <=', $hasta)
                ->groupBy('periodo')
                ->orderBy('periodo', 'ASC')
                ->get()
                ->getResultArray();

            foreach ($rows as $r) {
                $etiquetas[] = $r['periodo'];
                $valores[]   = (float) $r['total'];
                $filas[]     = [
                    'etiqueta' => $r['periodo'],
                    'extra'    => (int) $r['facturas'] . ' factura(s)',
                    'valor'    => (float) $r['total'],
                ];
            }
        } elseif ($tipo === 'servicios') {
            $rows = $db->table('detalle_orden_servicio ds')
                ->select('s.nombre_servicio AS servicio, SUM(ds.cantidad) AS veces, ROUND(SUM(ds.cantidad * ds.precio_unitario), 2) AS importe', false)
                ->join('servicios s', 's.id_servicio = ds.id_servicio')
                ->join('ordenes_servicio o', 'o.id_orden = ds.id_orden')
                ->where('o.estatus !=', 'cancelado')
                ->where('DATE(o.fecha_ingreso) >=', $desde)
                ->where('DATE(o.fecha_ingreso) <=', $hasta)
                ->groupBy('ds.id_servicio')
                ->orderBy('veces', 'DESC')
                ->get()
                ->getResultArray();

            foreach ($rows as $r) {
                $etiquetas[] = $r['servicio'];
                $valores[]   = (int) $r['veces'];
                $filas[]     = [
                    'etiqueta' => $r['servicio'],
                    'extra'    => '$' . number_format((float) $r['importe'], 2),
                    'valor'    => (int) $r['veces'],
                ];
            }
        } else {
            $rows = $db->table('ordenes_servicio o')
                ->select("CONCAT(e.nombre, ' ', e.apellidos) AS mecanico, COUNT(o.id_orden) AS ordenes,
                    SUM(CASE WHEN o.estatus IN ('terminado', 'entregado') THEN 1 ELSE 0 END) AS concluidas", false)
                ->join('empleados e', 'e.id_empleado = o.id_empleado')
                ->where('o.estatus !=', 'cancelado')
                ->where('DATE(o.fecha_ingreso) >=', $desde)
                ->where('DATE(o.fecha_ingreso) <=', $hasta)
                ->groupBy('o.id_empleado')
                ->orderBy('ordenes', 'DESC')
                ->get()
                ->getResultArray();

            foreach ($rows as $r) {
                $etiquetas[] = $r['mecanico'];
                $valores[]   = (int) $r['ordenes'];
                $filas[]     = [
                    'etiqueta' => $r['mecanico'],
                    'extra'    => (int) $r['concluidas'] . ' concluida(s)',
                    'valor'    => (int) $r['ordenes'],
                ];
            }
        }

        return $this->ok([
            'tipo'      => $tipo,
            'desde'     => $desde,
            'hasta'     => $hasta,
            'etiquetas' => $etiquetas,
            'valores'   => $valores,
            'filas'     => $filas,
        ]);
    }
}
