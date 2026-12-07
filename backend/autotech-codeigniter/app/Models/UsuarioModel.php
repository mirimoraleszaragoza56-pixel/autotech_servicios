<?php

namespace App\Models;

use CodeIgniter\Model;

/**
 * Modelo de Usuarios (RF-01, RF-03, RF-04).
 */
class UsuarioModel extends Model
{
    protected $table      = 'usuarios';
    protected $primaryKey = 'id_usuario';
    protected $returnType = 'array';
    protected $allowedFields = [
        'nombre_usuario',
        'contrasena_hash',
        'id_empleado',
        'activo',
        'ultimo_acceso',
    ];

    public function buscarPorNombre(string $nombreUsuario): ?array
    {
        $row = $this->db->table('usuarios u')
            ->select('u.id_usuario, u.nombre_usuario, u.contrasena_hash, u.activo AS usuario_activo, u.id_empleado, e.nombre, e.apellidos, e.activo AS empleado_activo, e.id_rol, r.nombre_rol AS rol')
            ->join('empleados e', 'e.id_empleado = u.id_empleado')
            ->join('roles_puestos r', 'r.id_rol = e.id_rol')
            ->where('u.nombre_usuario', $nombreUsuario)
            ->get()
            ->getRowArray();

        return $row ?: null;
    }

    public function actualizarEstadoPorEmpleado(int $idEmpleado, int $activo): bool
    {
        return (bool) $this->db->table($this->table)
            ->where('id_empleado', $idEmpleado)
            ->update(['activo' => $activo]);
    }
}
