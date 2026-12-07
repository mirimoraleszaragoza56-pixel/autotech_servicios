<?php

namespace App\Controllers\Api;

use App\Models\BitacoraModel;
use App\Models\ProveedorModel;
use CodeIgniter\HTTP\ResponseInterface;

/**
 * RF-23 Registrar y listar proveedores.
 */
class ProveedorController extends BaseApiController
{
    public function listar(): ResponseInterface
    {
        $model = new ProveedorModel();
        return $this->ok([
            'proveedores' => $model->orderBy('nombre_empresa', 'ASC')->findAll(),
        ]);
    }

    public function crear(): ResponseInterface
    {
        $input = $this->getJsonInput();

        $empresa   = trim((string) ($input['nombre_empresa'] ?? ''));
        $contacto  = trim((string) ($input['nombre_contacto'] ?? ''));
        $telefono  = trim((string) ($input['telefono'] ?? ''));
        $correo    = trim((string) ($input['correo'] ?? ''));
        $direccion = trim((string) ($input['direccion'] ?? ''));

        $errors = [];
        if (mb_strlen($empresa) < 2 || mb_strlen($empresa) > 100) {
            $errors['nombre_empresa'] = 'Ingrese el nombre de la empresa.';
        }
        if (! preg_match('/^\d{10}$/', $telefono)) {
            $errors['telefono'] = 'El teléfono debe tener 10 dígitos.';
        }
        if ($correo !== '' && ! filter_var($correo, FILTER_VALIDATE_EMAIL)) {
            $errors['correo'] = 'Ingrese un correo válido.';
        }
        if ($errors !== []) {
            return $this->failValidation($errors);
        }

        $model = new ProveedorModel();
        if ($model->existePorNombre($empresa)) {
            return $this->failConflict('Ya existe un proveedor con ese nombre.', ['nombre_empresa' => 'Ya existe un proveedor con ese nombre.']);
        }

        $db = db_connect();
        if ($db->table('proveedores')->where('telefono', $telefono)->countAllResults() > 0) {
            return $this->failConflict('Ya existe otro proveedor registrado con ese teléfono.', ['telefono' => 'Ya existe otro proveedor registrado con ese teléfono.']);
        }

        if ($correo !== '' && $db->table('proveedores')->where('LOWER(correo)', mb_strtolower($correo))->countAllResults() > 0) {
            return $this->failConflict('Ya existe otro proveedor registrado con ese correo electrónico.', ['correo' => 'Ya existe otro proveedor registrado con ese correo electrónico.']);
        }

        $id = (int) $model->insert([
            'nombre_empresa'  => $empresa,
            'nombre_contacto' => $contacto !== '' ? $contacto : null,
            'telefono'        => $telefono,
            'correo'          => $correo !== '' ? $correo : null,
            'direccion'       => $direccion !== '' ? $direccion : null,
            'activo'          => 1,
        ]);

        BitacoraModel::registrar(
            (int) session()->get('id_usuario'),
            'INSERT',
            'proveedores',
            $id,
            "Alta de proveedor {$empresa}"
        );

        return $this->created([
            'id_proveedor'    => $id,
            'nombre_empresa'  => $empresa,
            'nombre_contacto' => $contacto,
            'telefono'        => $telefono,
        ], 'Proveedor registrado');
    }
}
