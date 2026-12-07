<?php

namespace App\Models;

use CodeIgniter\Model;

/**
 * Modelo de Órdenes de Servicio (RF-14 a RF-19).
 */
class OrdenModel extends Model
{
    protected $table      = 'ordenes_servicio';
    protected $primaryKey = 'id_orden';
    protected $returnType = 'array';
    protected $allowedFields = [
        'folio',
        'id_vehiculo',
        'id_empleado',
        'id_cita',
        'fecha_ingreso',
        'fecha_estimada_entrega',
        'fecha_entrega',
        'kilometraje_ingreso',
        'diagnostico',
        'estatus',
    ];

    /**
     * Transiciones válidas de estatus según RN-09.
     */
    public static function transicionesPermitidas(string $estatusActual): array
    {
        return match ($estatusActual) {
            'recibido'            => ['en_diagnostico', 'cancelado'],
            'en_diagnostico'      => ['en_proceso', 'cancelado'],
            'en_proceso'          => ['esperando_refaccion', 'terminado', 'cancelado'],
            'esperando_refaccion' => ['en_proceso', 'cancelado'],
            'terminado'           => ['entregado'],
            default               => [],
        };
    }

    public static function esOrdenCerrada(string $estatus): bool
    {
        return in_array($estatus, ['terminado', 'entregado', 'cancelado'], true);
    }

    public function generarFolio(): string
    {
        $row = $this->db->table($this->table)
            ->selectMax('id_orden', 'max_id')
            ->get()
            ->getRowArray();

        $siguiente = ((int) ($row['max_id'] ?? 0)) + 1;
        return sprintf('OS-%04d', $siguiente);
    }

    public function calcularTotales(int $idOrden): array
    {
        $serv = $this->db->table('detalle_orden_servicio')
            ->select('COALESCE(SUM(cantidad * precio_unitario), 0) AS total', false)
            ->where('id_orden', $idOrden)
            ->get()
            ->getRowArray();

        $ref = $this->db->table('detalle_orden_refaccion')
            ->select('COALESCE(SUM(cantidad * precio_unitario), 0) AS total', false)
            ->where('id_orden', $idOrden)
            ->get()
            ->getRowArray();

        $subtotal = round((float) ($serv['total'] ?? 0) + (float) ($ref['total'] ?? 0), 2);
        $iva      = round($subtotal * 0.16, 2);
        $total    = round($subtotal + $iva, 2);

        return [
            'subtotal' => $subtotal,
            'iva'      => $iva,
            'total'    => $total,
        ];
    }

    public function listarFiltradas(array $filtros = [], ?int $soloMecanicoId = null, int $pagina = 1, int $porPagina = 15): array
    {
        $builder = $this->db->table('ordenes_servicio o')
            ->select("o.id_orden, o.folio, o.estatus, o.fecha_ingreso, o.fecha_estimada_entrega, o.kilometraje_ingreso, o.id_empleado,
                CONCAT(c.nombre, ' ', c.apellidos) AS cliente,
                CONCAT(m.nombre_marca, ' ', mo.nombre_modelo, ' ', v.anio) AS vehiculo,
                v.placas,
                CONCAT(e.nombre, ' ', e.apellidos) AS mecanico,
                f.id_factura, f.folio_factura")
            ->join('vehiculos v', 'v.id_vehiculo = o.id_vehiculo')
            ->join('clientes c', 'c.id_cliente = v.id_cliente')
            ->join('modelos_vehiculo mo', 'mo.id_modelo = v.id_modelo')
            ->join('marcas_vehiculo m', 'm.id_marca = mo.id_marca')
            ->join('empleados e', 'e.id_empleado = o.id_empleado')
            ->join('facturas f', 'f.id_orden = o.id_orden', 'left');

        if (! empty($filtros['estatus'])) {
            $builder->where('o.estatus', $filtros['estatus']);
        }
        if (! empty($filtros['folio'])) {
            $builder->like('o.folio', $filtros['folio']);
        }
        if ($soloMecanicoId !== null) {
            $builder->where('o.id_empleado', $soloMecanicoId);
        }

        $total = $builder->countAllResults(false);
        $offset = max(0, ($pagina - 1) * $porPagina);

        $ordenes = $builder
            ->orderBy('o.id_orden', 'DESC')
            ->limit($porPagina, $offset)
            ->get()
            ->getResultArray();

        foreach ($ordenes as &$ord) {
            $ord['totales'] = $this->calcularTotales((int) $ord['id_orden']);
        }
        unset($ord);

        return [
            'ordenes'    => $ordenes,
            'total'      => $total,
            'pagina'     => $pagina,
            'por_pagina' => $porPagina,
        ];
    }

    public function obtenerDetalleCompleto(int $idOrden): ?array
    {
        $orden = $this->db->table('ordenes_servicio o')
            ->select("o.*,
                CONCAT(c.nombre, ' ', c.apellidos) AS cliente, c.telefono AS cliente_telefono,
                CONCAT(m.nombre_marca, ' ', mo.nombre_modelo, ' ', v.anio) AS vehiculo,
                v.placas, v.id_vehiculo,
                CONCAT(e.nombre, ' ', e.apellidos) AS mecanico,
                f.id_factura, f.folio_factura, f.estatus AS factura_estatus")
            ->join('vehiculos v', 'v.id_vehiculo = o.id_vehiculo')
            ->join('clientes c', 'c.id_cliente = v.id_cliente')
            ->join('modelos_vehiculo mo', 'mo.id_modelo = v.id_modelo')
            ->join('marcas_vehiculo m', 'm.id_marca = mo.id_marca')
            ->join('empleados e', 'e.id_empleado = o.id_empleado')
            ->join('facturas f', 'f.id_orden = o.id_orden', 'left')
            ->where('o.id_orden', $idOrden)
            ->get()
            ->getRowArray();

        if ($orden === null) {
            return null;
        }

        $servicios = $this->db->table('detalle_orden_servicio ds')
            ->select('ds.id_detalle_servicio, ds.id_servicio, s.nombre_servicio AS servicio, ds.cantidad, ds.precio_unitario, (ds.cantidad * ds.precio_unitario) AS importe')
            ->join('servicios s', 's.id_servicio = ds.id_servicio')
            ->where('ds.id_orden', $idOrden)
            ->get()
            ->getResultArray();

        $refacciones = $this->db->table('detalle_orden_refaccion dr')
            ->select('dr.id_detalle_refaccion, dr.id_refaccion, r.codigo, r.nombre_refaccion AS refaccion, dr.cantidad, dr.precio_unitario, (dr.cantidad * dr.precio_unitario) AS importe')
            ->join('refacciones r', 'r.id_refaccion = dr.id_refaccion')
            ->where('dr.id_orden', $idOrden)
            ->get()
            ->getResultArray();

        $orden['servicios']          = $servicios;
        $orden['refacciones']        = $refacciones;
        $orden['totales']            = $this->calcularTotales($idOrden);
        $orden['estatus_permitidos'] = self::transicionesPermitidas($orden['estatus']);

        return $orden;
    }

    public function listarCatalogoServicios(): array
    {
        return $this->db->table('servicios')
            ->where('activo', 1)
            ->orderBy('nombre_servicio', 'ASC')
            ->get()
            ->getResultArray();
    }
}
