<?php

namespace App\Models;

use CodeIgniter\Model;

/**
 * Modelo de Compras a Proveedores (RF-24, RF-25, RN-15).
 */
class CompraModel extends Model
{
    protected $table      = 'compras';
    protected $primaryKey = 'id_compra';
    protected $returnType = 'array';
    protected $allowedFields = [
        'folio_compra',
        'id_proveedor',
        'id_empleado',
        'fecha_compra',
        'total',
        'estatus',
    ];

    public function generarFolio(): string
    {
        $row = $this->db->table($this->table)
            ->selectMax('id_compra', 'max_id')
            ->get()
            ->getRowArray();

        $siguiente = ((int) ($row['max_id'] ?? 0)) + 1;
        return sprintf('C-%04d', $siguiente);
    }

    public function listarConDetalle(): array
    {
        $compras = $this->db->table('compras c')
            ->select("c.*, p.nombre_empresa AS proveedor, CONCAT(e.nombre, ' ', e.apellidos) AS empleado")
            ->join('proveedores p', 'p.id_proveedor = c.id_proveedor')
            ->join('empleados e', 'e.id_empleado = c.id_empleado')
            ->orderBy('c.id_compra', 'DESC')
            ->get()
            ->getResultArray();

        if ($compras !== []) {
            $ids = array_column($compras, 'id_compra');
            $detalles = $this->db->table('detalle_compra dc')
                ->select('dc.*, r.codigo, r.nombre_refaccion')
                ->join('refacciones r', 'r.id_refaccion = dc.id_refaccion')
                ->whereIn('dc.id_compra', $ids)
                ->get()
                ->getResultArray();

            $agrupados = [];
            foreach ($detalles as $d) {
                $agrupados[(int) $d['id_compra']][] = $d;
            }
            foreach ($compras as &$c) {
                $c['partidas'] = $agrupados[(int) $c['id_compra']] ?? [];
            }
            unset($c);
        }

        return $compras;
    }
}
