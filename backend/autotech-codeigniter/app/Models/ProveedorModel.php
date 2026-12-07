<?php

namespace App\Models;

use CodeIgniter\Model;

/**
 * Modelo de Proveedores (RF-23).
 */
class ProveedorModel extends Model
{
    protected $table      = 'proveedores';
    protected $primaryKey = 'id_proveedor';
    protected $returnType = 'array';
    protected $allowedFields = [
        'nombre_empresa',
        'nombre_contacto',
        'telefono',
        'correo',
        'direccion',
        'activo',
    ];

    public function existePorNombre(string $nombre): bool
    {
        return $this->where('LOWER(nombre_empresa)', mb_strtolower($nombre))->countAllResults() > 0;
    }
}
