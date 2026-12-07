<?php

namespace App\Models;

use CodeIgniter\Model;

/**
 * Modelo de Vehículos, Marcas, Modelos e Historial de Mantenimiento (RF-09, RF-10).
 */
class VehiculoModel extends Model
{
    protected $table      = 'vehiculos';
    protected $primaryKey = 'id_vehiculo';
    protected $returnType = 'array';
    protected $allowedFields = [
        'id_cliente',
        'id_modelo',
        'placas',
        'vin',
        'anio',
        'color',
        'kilometraje',
    ];

    public function contarPorCliente(int $idCliente): int
    {
        return (int) $this->where('id_cliente', $idCliente)->countAllResults();
    }

    public function listarTodos(): array
    {
        return $this->db->table('vehiculos v')
            ->select("v.id_vehiculo, v.id_cliente, v.placas, v.vin, v.anio, v.color, v.kilometraje,
                m.nombre_marca AS marca, mo.nombre_modelo AS modelo,
                CONCAT(c.nombre, ' ', c.apellidos) AS cliente,
                c.telefono AS cliente_telefono, c.correo AS cliente_correo")
            ->join('modelos_vehiculo mo', 'mo.id_modelo = v.id_modelo')
            ->join('marcas_vehiculo m', 'm.id_marca = mo.id_marca')
            ->join('clientes c', 'c.id_cliente = v.id_cliente')
            ->orderBy('v.id_vehiculo', 'DESC')
            ->get()
            ->getResultArray();
    }

    public function obtenerDetalle(int $idVehiculo): ?array
    {
        $row = $this->db->table('vehiculos v')
            ->select("v.*, m.nombre_marca AS marca, mo.nombre_modelo AS modelo, CONCAT(c.nombre, ' ', c.apellidos) AS cliente")
            ->join('modelos_vehiculo mo', 'mo.id_modelo = v.id_modelo')
            ->join('marcas_vehiculo m', 'm.id_marca = mo.id_marca')
            ->join('clientes c', 'c.id_cliente = v.id_cliente')
            ->where('v.id_vehiculo', $idVehiculo)
            ->get()
            ->getRowArray();

        return $row ?: null;
    }

    public function listarMarcas(): array
    {
        return $this->db->table('marcas_vehiculo')
            ->orderBy('nombre_marca', 'ASC')
            ->get()
            ->getResultArray();
    }

    public function listarModelosPorMarca(int $idMarca): array
    {
        return $this->db->table('modelos_vehiculo')
            ->where('id_marca', $idMarca)
            ->orderBy('nombre_modelo', 'ASC')
            ->get()
            ->getResultArray();
    }

    public function historialPorVehiculo(int $idVehiculo): array
    {
        return $this->db->table('historial_mantenimiento h')
            ->select("h.id_historial, o.folio, h.fecha, h.kilometraje, h.resumen,
                CONCAT(e.nombre, ' ', e.apellidos) AS mecanico")
            ->join('ordenes_servicio o', 'o.id_orden = h.id_orden')
            ->join('empleados e', 'e.id_empleado = o.id_empleado')
            ->where('h.id_vehiculo', $idVehiculo)
            ->orderBy('h.fecha', 'DESC')
            ->get()
            ->getResultArray();
    }
}
