<?php

namespace App\Models;

use CodeIgniter\Model;

/**
 * Modelo de Empleados (RF-03, RF-04, RN-22).
 */
class EmpleadoModel extends Model
{
    protected $table      = 'empleados';
    protected $primaryKey = 'id_empleado';
    protected $returnType = 'array';
    protected $allowedFields = [
        'nombre',
        'apellidos',
        'telefono',
        'correo',
        'fecha_ingreso',
        'id_rol',
        'activo',
    ];

    public function listarConRolYUsuario(): array
    {
        return $this->db->table('empleados e')
            ->select('e.id_empleado, e.nombre, e.apellidos, e.telefono, e.correo, e.fecha_ingreso, e.id_rol, e.activo, r.nombre_rol AS rol, u.id_usuario, u.nombre_usuario')
            ->join('roles_puestos r', 'r.id_rol = e.id_rol')
            ->join('usuarios u', 'u.id_empleado = e.id_empleado', 'left')
            ->orderBy('e.id_empleado', 'DESC')
            ->get()
            ->getResultArray();
    }

    public function listarMecanicosActivos(): array
    {
        return $this->db->table('empleados e')
            ->select("e.id_empleado, CONCAT(e.nombre, ' ', e.apellidos) AS nombre_completo, e.nombre, e.apellidos")
            ->join('roles_puestos r', 'r.id_rol = e.id_rol')
            ->where('r.nombre_rol', 'Mecanico')
            ->where('e.activo', 1)
            ->orderBy('e.nombre', 'ASC')
            ->get()
            ->getResultArray();
    }

    public function esMecanicoActivo(int $idEmpleado): bool
    {
        $row = $this->db->table('empleados e')
            ->select('e.id_empleado')
            ->join('roles_puestos r', 'r.id_rol = e.id_rol')
            ->where('e.id_empleado', $idEmpleado)
            ->where('r.nombre_rol', 'Mecanico')
            ->where('e.activo', 1)
            ->get()
            ->getRowArray();

        return $row !== null;
    }

    public function listarRoles(): array
    {
        return $this->db->table('roles_puestos')
            ->orderBy('id_rol', 'ASC')
            ->get()
            ->getResultArray();
    }
}
