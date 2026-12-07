<?php

namespace App\Models;

use CodeIgniter\Model;

/**
 * Modelo de Citas (RF-11, RF-12, RF-13).
 */
class CitaModel extends Model
{
    protected $table      = 'citas';
    protected $primaryKey = 'id_cita';
    protected $returnType = 'array';
    protected $allowedFields = [
        'id_cliente',
        'id_vehiculo',
        'id_empleado',
        'fecha_hora',
        'motivo',
        'estatus',
    ];

    public function existeTraslape(int $idEmpleado, string $fechaHora, ?int $ignorarIdCita = null): bool
    {
        $builder = $this->db->table($this->table)
            ->where('id_empleado', $idEmpleado)
            ->where('fecha_hora', $fechaHora)
            ->whereIn('estatus', ['programada', 'confirmada']);

        if ($ignorarIdCita !== null) {
            $builder->where('id_cita !=', $ignorarIdCita);
        }

        return $builder->countAllResults() > 0;
    }

    public function listarPorFecha(string $fecha, ?int $soloMecanicoId = null): array
    {
        $builder = $this->db->table('citas ci')
            ->select("ci.id_cita, ci.id_cliente, ci.id_vehiculo, ci.id_empleado, ci.fecha_hora,
                DATE_FORMAT(ci.fecha_hora, '%H:%i') AS hora,
                ci.motivo, ci.estatus,
                CONCAT(c.nombre, ' ', c.apellidos) AS cliente,
                c.telefono AS cliente_telefono,
                CONCAT(m.nombre_marca, ' ', mo.nombre_modelo, ' ', v.anio) AS vehiculo,
                v.placas, v.color, v.kilometraje, v.vin,
                CONCAT(e.nombre, ' ', e.apellidos) AS mecanico")
            ->join('clientes c', 'c.id_cliente = ci.id_cliente')
            ->join('vehiculos v', 'v.id_vehiculo = ci.id_vehiculo')
            ->join('modelos_vehiculo mo', 'mo.id_modelo = v.id_modelo')
            ->join('marcas_vehiculo m', 'm.id_marca = mo.id_marca')
            ->join('empleados e', 'e.id_empleado = ci.id_empleado')
            ->where('DATE(ci.fecha_hora)', $fecha)
            ->orderBy('ci.fecha_hora', 'ASC');

        if ($soloMecanicoId !== null) {
            $builder->where('ci.id_empleado', $soloMecanicoId);
        }

        return $builder->get()->getResultArray();
    }
}
