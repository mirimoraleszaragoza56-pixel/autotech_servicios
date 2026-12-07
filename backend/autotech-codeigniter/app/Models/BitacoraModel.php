<?php

namespace App\Models;

use CodeIgniter\Model;

/**
 * Modelo de Bitácora de Auditoría (RN-23 y RF-30).
 * Registra automáticamente cada LOGIN, LOGOUT, INSERT, UPDATE y DELETE.
 */
class BitacoraModel extends Model
{
    protected $table      = 'bitacora_auditoria';
    protected $primaryKey = 'id_bitacora';
    protected $returnType = 'array';
    protected $allowedFields = [
        'fecha_hora',
        'id_usuario',
        'accion',
        'tabla_afectada',
        'id_registro',
        'detalle',
    ];

    public static function registrar(
        int $idUsuario,
        string $accion,
        string $tablaAfectada,
        ?int $idRegistro = null,
        ?string $detalle = null
    ): void {
        $model = new self();
        $model->insert([
            'fecha_hora'     => date('Y-m-d H:i:s'),
            'id_usuario'     => $idUsuario,
            'accion'         => $accion,
            'tabla_afectada' => $tablaAfectada,
            'id_registro'    => $idRegistro,
            'detalle'        => $detalle !== null ? mb_substr($detalle, 0, 255) : null,
        ]);
    }

    public function buscar(array $filtros = [], int $pagina = 1, int $porPagina = 20): array
    {
        $builder = $this->db->table('bitacora_auditoria b')
            ->select('b.id_bitacora, b.fecha_hora, u.nombre_usuario AS usuario, b.accion, b.tabla_afectada, b.id_registro, b.detalle')
            ->join('usuarios u', 'u.id_usuario = b.id_usuario');

        if (! empty($filtros['desde'])) {
            $builder->where('DATE(b.fecha_hora) >=', $filtros['desde']);
        }
        if (! empty($filtros['hasta'])) {
            $builder->where('DATE(b.fecha_hora) <=', $filtros['hasta']);
        }
        if (! empty($filtros['id_usuario'])) {
            $builder->where('b.id_usuario', (int) $filtros['id_usuario']);
        }
        if (! empty($filtros['accion'])) {
            $builder->where('b.accion', $filtros['accion']);
        }

        $total = $builder->countAllResults(false);
        $offset = max(0, ($pagina - 1) * $porPagina);

        $registros = $builder
            ->orderBy('b.fecha_hora', 'DESC')
            ->orderBy('b.id_bitacora', 'DESC')
            ->limit($porPagina, $offset)
            ->get()
            ->getResultArray();

        return [
            'registros'  => $registros,
            'total'      => $total,
            'pagina'     => $pagina,
            'por_pagina' => $porPagina,
        ];
    }
}
