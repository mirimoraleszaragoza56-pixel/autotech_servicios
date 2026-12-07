<?php

namespace App\Models;

use CodeIgniter\Model;

/**
 * Modelo de Facturas y Pagos (RF-26, RF-27, RF-28, RN-16 a RN-19).
 */
class FacturaModel extends Model
{
    protected $table      = 'facturas';
    protected $primaryKey = 'id_factura';
    protected $returnType = 'array';
    protected $allowedFields = [
        'folio_factura',
        'id_orden',
        'fecha_emision',
        'subtotal',
        'iva',
        'total',
        'estatus',
    ];

    public function generarFolio(): string
    {
        $row = $this->db->table($this->table)
            ->selectMax('id_factura', 'max_id')
            ->get()
            ->getRowArray();

        $siguiente = ((int) ($row['max_id'] ?? 0)) + 1;
        return sprintf('F-%04d', $siguiente);
    }

    public function sumaPagos(int $idFactura): float
    {
        $row = $this->db->table('pagos')
            ->select('COALESCE(SUM(monto), 0) AS pagado', false)
            ->where('id_factura', $idFactura)
            ->get()
            ->getRowArray();

        return round((float) ($row['pagado'] ?? 0), 2);
    }

    public function listarConSaldos(array $filtros = []): array
    {
        $builder = $this->db->table('facturas f')
            ->select("f.id_factura, f.folio_factura, f.id_orden, o.folio AS folio_orden, f.fecha_emision,
                f.subtotal, f.iva, f.total, f.estatus,
                CONCAT(c.nombre, ' ', c.apellidos) AS cliente,
                CONCAT(m.nombre_marca, ' ', mo.nombre_modelo, ' ', v.anio) AS vehiculo,
                v.placas,
                COALESCE(SUM(p.monto), 0) AS pagado", false)
            ->join('ordenes_servicio o', 'o.id_orden = f.id_orden')
            ->join('vehiculos v', 'v.id_vehiculo = o.id_vehiculo')
            ->join('clientes c', 'c.id_cliente = v.id_cliente')
            ->join('modelos_vehiculo mo', 'mo.id_modelo = v.id_modelo')
            ->join('marcas_vehiculo m', 'm.id_marca = mo.id_marca')
            ->join('pagos p', 'p.id_factura = f.id_factura', 'left')
            ->groupBy('f.id_factura');

        if (! empty($filtros['estatus'])) {
            $builder->where('f.estatus', $filtros['estatus']);
        }
        if (! empty($filtros['desde'])) {
            $builder->where('DATE(f.fecha_emision) >=', $filtros['desde']);
        }
        if (! empty($filtros['hasta'])) {
            $builder->where('DATE(f.fecha_emision) <=', $filtros['hasta']);
        }

        $facturas = $builder->orderBy('f.id_factura', 'DESC')->get()->getResultArray();

        foreach ($facturas as &$fac) {
            $fac['subtotal'] = round((float) $fac['subtotal'], 2);
            $fac['iva']      = round((float) $fac['iva'], 2);
            $fac['total']    = round((float) $fac['total'], 2);
            $fac['pagado']   = round((float) $fac['pagado'], 2);
            $fac['saldo']    = round($fac['total'] - $fac['pagado'], 2);
        }
        unset($fac);

        return $facturas;
    }

    public function obtenerComprobante(int $idFactura): ?array
    {
        $fac = $this->db->table('facturas f')
            ->select("f.*, o.folio AS folio_orden, o.diagnostico,
                CONCAT(c.nombre, ' ', c.apellidos) AS cliente, c.telefono AS cliente_telefono, c.correo AS cliente_correo,
                CONCAT(m.nombre_marca, ' ', mo.nombre_modelo, ' ', v.anio) AS vehiculo, v.placas")
            ->join('ordenes_servicio o', 'o.id_orden = f.id_orden')
            ->join('vehiculos v', 'v.id_vehiculo = o.id_vehiculo')
            ->join('clientes c', 'c.id_cliente = v.id_cliente')
            ->join('modelos_vehiculo mo', 'mo.id_modelo = v.id_modelo')
            ->join('marcas_vehiculo m', 'm.id_marca = mo.id_marca')
            ->where('f.id_factura', $idFactura)
            ->get()
            ->getRowArray();

        if ($fac === null) {
            return null;
        }

        $servicios = $this->db->table('detalle_orden_servicio ds')
            ->select('s.nombre_servicio AS descripcion, ds.cantidad, ds.precio_unitario, (ds.cantidad * ds.precio_unitario) AS importe')
            ->join('servicios s', 's.id_servicio = ds.id_servicio')
            ->where('ds.id_orden', (int) $fac['id_orden'])
            ->get()
            ->getResultArray();

        $refacciones = $this->db->table('detalle_orden_refaccion dr')
            ->select('r.nombre_refaccion AS descripcion, dr.cantidad, dr.precio_unitario, (dr.cantidad * dr.precio_unitario) AS importe')
            ->join('refacciones r', 'r.id_refaccion = dr.id_refaccion')
            ->where('dr.id_orden', (int) $fac['id_orden'])
            ->get()
            ->getResultArray();

        $pagos = $this->db->table('pagos')
            ->where('id_factura', $idFactura)
            ->orderBy('fecha_pago', 'ASC')
            ->get()
            ->getResultArray();

        $pagado = $this->sumaPagos($idFactura);
        $fac['pagado']      = $pagado;
        $fac['saldo']       = round((float) $fac['total'] - $pagado, 2);
        $fac['servicios']   = $servicios;
        $fac['refacciones'] = $refacciones;
        $fac['pagos']       = $pagos;
        $fac['leyenda']     = 'Comprobante de control interno';

        return $fac;
    }
}
