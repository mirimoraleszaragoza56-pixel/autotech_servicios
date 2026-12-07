<?php

namespace App\Models;

use CodeIgniter\Model;

/**
 * Modelo de Clientes (RF-05 a RF-08).
 */
class ClienteModel extends Model
{
    protected $table      = 'clientes';
    protected $primaryKey = 'id_cliente';
    protected $returnType = 'array';
    protected $allowedFields = [
        'nombre',
        'apellidos',
        'telefono',
        'correo',
        'direccion',
        'fecha_registro',
    ];

    public function buscarConVehiculos(string $buscar = '', int $pagina = 1, int $porPagina = 10): array
    {
        $builder = $this->db->table('clientes c')
            ->select('c.id_cliente, c.nombre, c.apellidos, c.telefono, c.correo, c.direccion, c.fecha_registro, COUNT(DISTINCT v.id_vehiculo) AS vehiculos')
            ->join('vehiculos v', 'v.id_cliente = c.id_cliente', 'left')
            ->groupBy('c.id_cliente');

        if ($buscar !== '') {
            $builder->groupStart()
                ->like('c.nombre', $buscar)
                ->orLike('c.apellidos', $buscar)
                ->orLike("CONCAT(c.nombre, ' ', c.apellidos)", $buscar)
                ->orLike('c.telefono', $buscar)
                ->orLike('v.placas', $buscar)
                ->groupEnd();
        }

        // Contar clientes distintos que coinciden
        $countBuilder = $this->db->table('clientes c')
            ->select('COUNT(DISTINCT c.id_cliente) AS total')
            ->join('vehiculos v', 'v.id_cliente = c.id_cliente', 'left');

        if ($buscar !== '') {
            $countBuilder->groupStart()
                ->like('c.nombre', $buscar)
                ->orLike('c.apellidos', $buscar)
                ->orLike("CONCAT(c.nombre, ' ', c.apellidos)", $buscar)
                ->orLike('c.telefono', $buscar)
                ->orLike('v.placas', $buscar)
                ->groupEnd();
        }

        $total = (int) ($countBuilder->get()->getRowArray()['total'] ?? 0);
        $offset = max(0, ($pagina - 1) * $porPagina);

        $clientes = $builder
            ->orderBy('c.id_cliente', 'DESC')
            ->limit($porPagina, $offset)
            ->get()
            ->getResultArray();

        // Adjuntar lista resumida de vehículos por cliente
        if ($clientes !== []) {
            $ids = array_column($clientes, 'id_cliente');
            $vehiculosRows = $this->db->table('vehiculos v')
                ->select('v.id_vehiculo, v.id_cliente, v.placas, v.vin, v.anio, v.color, v.kilometraje, m.nombre_marca AS marca, mo.nombre_modelo AS modelo')
                ->join('modelos_vehiculo mo', 'mo.id_modelo = v.id_modelo')
                ->join('marcas_vehiculo m', 'm.id_marca = mo.id_marca')
                ->whereIn('v.id_cliente', $ids)
                ->orderBy('v.id_vehiculo', 'DESC')
                ->get()
                ->getResultArray();

            $porCliente = [];
            foreach ($vehiculosRows as $veh) {
                $porCliente[(int) $veh['id_cliente']][] = $veh;
            }

            foreach ($clientes as &$cli) {
                $cli['lista_vehiculos'] = $porCliente[(int) $cli['id_cliente']] ?? [];
            }
            unset($cli);
        }

        return [
            'clientes'   => $clientes,
            'total'      => $total,
            'pagina'     => $pagina,
            'por_pagina' => $porPagina,
        ];
    }
}
