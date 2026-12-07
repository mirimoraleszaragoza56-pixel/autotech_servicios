<?php

namespace App\Models;

use CodeIgniter\Model;

/**
 * Modelo de Refacciones e Inventario (RF-20, RF-21, RF-22, RN-11, RN-13, RN-14).
 */
class RefaccionModel extends Model
{
    protected $table      = 'refacciones';
    protected $primaryKey = 'id_refaccion';
    protected $returnType = 'array';
    protected $allowedFields = [
        'codigo',
        'nombre_refaccion',
        'existencia',
        'existencia_minima',
        'precio_compra',
        'precio_venta',
        'id_categoria',
        'id_proveedor',
    ];

    public static function calcularEstadoStock(int $existencia, int $minimo): string
    {
        if ($existencia < $minimo) {
            return 'bajo';
        }
        if ($existencia === $minimo) {
            return 'minimo';
        }
        return 'disponible';
    }

    public function listarConFiltros(string $buscar = '', ?int $idCategoria = null, bool $soloStockBajo = false): array
    {
        $builder = $this->db->table('refacciones r')
            ->select("r.id_refaccion, r.codigo, r.nombre_refaccion, r.existencia, r.existencia_minima,
                r.precio_compra, r.precio_venta, r.id_categoria, r.id_proveedor,
                c.nombre_categoria AS categoria, p.nombre_empresa AS proveedor,
                CASE
                    WHEN r.existencia < r.existencia_minima THEN 'bajo'
                    WHEN r.existencia = r.existencia_minima THEN 'minimo'
                    ELSE 'disponible'
                END AS estado_stock", false)
            ->join('categorias_refaccion c', 'c.id_categoria = r.id_categoria')
            ->join('proveedores p', 'p.id_proveedor = r.id_proveedor');

        if ($buscar !== '') {
            $builder->groupStart()
                ->like('r.codigo', $buscar)
                ->orLike('r.nombre_refaccion', $buscar)
                ->groupEnd();
        }
        if ($idCategoria !== null) {
            $builder->where('r.id_categoria', $idCategoria);
        }
        if ($soloStockBajo) {
            $builder->where('r.existencia <= r.existencia_minima', null, false);
        }

        return $builder->orderBy('r.codigo', 'ASC')->get()->getResultArray();
    }

    public function listarCategorias(): array
    {
        return $this->db->table('categorias_refaccion')
            ->orderBy('nombre_categoria', 'ASC')
            ->get()
            ->getResultArray();
    }
}
