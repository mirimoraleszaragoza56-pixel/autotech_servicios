<?php

namespace App\Controllers\Api;

use App\Models\BitacoraModel;
use App\Models\EmpleadoModel;
use App\Models\UsuarioModel;
use CodeIgniter\HTTP\ResponseInterface;
use Throwable;

/**
 * RF-03 Registrar empleado y su usuario
 * RF-04 Consultar y activar/desactivar empleados (baja lógica RN-22)
 */
class EmpleadoController extends BaseApiController
{
    public function listar(): ResponseInterface
    {
        $model = new EmpleadoModel();
        return $this->ok([
            'empleados' => $model->listarConRolYUsuario(),
            'roles'     => $model->listarRoles(),
        ]);
    }

    public function mecanicos(): ResponseInterface
    {
        $model = new EmpleadoModel();
        return $this->ok([
            'mecanicos' => $model->listarMecanicosActivos(),
        ]);
    }

    public function crear(): ResponseInterface
    {
        $input = $this->getJsonInput();

        $nombre        = trim((string) ($input['nombre'] ?? ''));
        $apellidos     = trim((string) ($input['apellidos'] ?? ''));
        $telefono      = trim((string) ($input['telefono'] ?? ''));
        $correo        = trim((string) ($input['correo'] ?? ''));
        $fechaIngreso  = trim((string) ($input['fecha_ingreso'] ?? ''));
        $idRol         = (int) ($input['id_rol'] ?? 0);
        $nombreUsuario = trim((string) ($input['nombre_usuario'] ?? ''));
        $contrasena    = (string) ($input['contrasena'] ?? '');

        $errors = [];
        if (! preg_match('/^[\p{L}\s]{2,60}$/u', $nombre)) {
            $errors['nombre'] = 'Ingrese el nombre (2 a 60 letras).';
        }
        if (! preg_match('/^[\p{L}\s]{2,80}$/u', $apellidos)) {
            $errors['apellidos'] = 'Ingrese los apellidos (2 a 80 letras).';
        }
        if (! preg_match('/^\d{10}$/', $telefono)) {
            $errors['telefono'] = 'El teléfono debe tener 10 dígitos.';
        }
        if ($correo !== '' && ! filter_var($correo, FILTER_VALIDATE_EMAIL)) {
            $errors['correo'] = 'Ingrese un correo válido.';
        }
        if (! preg_match('/^\d{4}-\d{2}-\d{2}$/', $fechaIngreso) || $fechaIngreso > date('Y-m-d')) {
            $errors['fecha_ingreso'] = 'La fecha de ingreso no puede ser futura.';
        }

        $db = db_connect();
        $rol = $db->table('roles_puestos')->where('id_rol', $idRol)->get()->getRowArray();
        if ($rol === null) {
            $errors['id_rol'] = 'Seleccione un rol válido.';
        }

        if (! preg_match('/^[a-zA-Z0-9_.-]{4,30}$/', $nombreUsuario)) {
            $errors['nombre_usuario'] = 'El usuario debe tener 4 a 30 caracteres alfanuméricos.';
        }
        if (strlen($contrasena) < 8 || ! preg_match('/[A-Za-z]/', $contrasena) || ! preg_match('/\d/', $contrasena)) {
            $errors['contrasena'] = 'La contraseña debe tener al menos 8 caracteres, con letras y números.';
        }

        if ($errors !== []) {
            return $this->failValidation($errors);
        }

        $usuarioModel = new UsuarioModel();
        if ($usuarioModel->where('nombre_usuario', $nombreUsuario)->first() !== null) {
            return $this->failConflict('Ese nombre de usuario ya existe.', ['nombre_usuario' => 'Ese nombre de usuario ya existe.']);
        }

        if ($db->table('empleados')->where('telefono', $telefono)->countAllResults() > 0) {
            return $this->failConflict('Ya existe otro empleado registrado con ese teléfono.', ['telefono' => 'Ya existe otro empleado registrado con ese teléfono.']);
        }

        if ($correo !== '' && $db->table('empleados')->where('LOWER(correo)', mb_strtolower($correo))->countAllResults() > 0) {
            return $this->failConflict('Ya existe otro empleado registrado con ese correo electrónico.', ['correo' => 'Ya existe otro empleado registrado con ese correo electrónico.']);
        }

        $empleadoModel = new EmpleadoModel();
        $db->transBegin();
        try {
            $idEmpleado = (int) $empleadoModel->insert([
                'nombre'        => $nombre,
                'apellidos'     => $apellidos,
                'telefono'      => $telefono,
                'correo'        => $correo !== '' ? $correo : null,
                'fecha_ingreso' => $fechaIngreso,
                'id_rol'        => $idRol,
                'activo'        => 1,
            ]);

            $usuarioModel->insert([
                'nombre_usuario'  => $nombreUsuario,
                'contrasena_hash' => password_hash($contrasena, PASSWORD_BCRYPT),
                'id_empleado'     => $idEmpleado,
                'activo'          => 1,
            ]);

            if ($db->transStatus() === false) {
                $db->transRollback();
                return $this->failServer();
            }

            $db->transCommit();

            BitacoraModel::registrar(
                (int) session()->get('id_usuario'),
                'INSERT',
                'empleados',
                $idEmpleado,
                "Alta de empleado {$nombre} {$apellidos} ({$nombreUsuario})"
            );

            return $this->created([
                'id_empleado'    => $idEmpleado,
                'nombre'         => $nombre,
                'apellidos'      => $apellidos,
                'rol'            => $rol['nombre_rol'],
                'nombre_usuario' => $nombreUsuario,
                'activo'         => 1,
            ], 'Empleado registrado');
        } catch (Throwable $e) {
            $db->transRollback();
            return $this->failServer();
        }
    }

    public function cambiarEstado(int $id): ResponseInterface
    {
        $input = $this->getJsonInput();
        if (! array_key_exists('activo', $input) || ! in_array((int) $input['activo'], [0, 1], true)) {
            return $this->failValidation(['activo' => 'Estado no válido.']);
        }

        $activo = (int) $input['activo'];
        $empleadoModel = new EmpleadoModel();
        $empleado = $empleadoModel->find($id);

        if ($empleado === null) {
            return $this->failNotFound('El empleado no existe.');
        }

        if ($id === (int) session()->get('id_empleado') && $activo === 0) {
            return $this->failConflict('No puede desactivar su propia cuenta.');
        }

        $db = db_connect();
        $db->transBegin();
        try {
            $empleadoModel->update($id, ['activo' => $activo]);
            (new UsuarioModel())->actualizarEstadoPorEmpleado($id, $activo);

            if ($db->transStatus() === false) {
                $db->transRollback();
                return $this->failServer();
            }

            $db->transCommit();

            BitacoraModel::registrar(
                (int) session()->get('id_usuario'),
                'UPDATE',
                'empleados',
                $id,
                $activo === 1 ? 'Reactivación de empleado y usuario' : 'Baja lógica de empleado y usuario'
            );

            return $this->ok([
                'id_empleado' => $id,
                'activo'      => $activo,
            ], $activo === 1 ? 'Empleado activado' : 'Empleado desactivado');
        } catch (Throwable $e) {
            $db->transRollback();
            return $this->failServer();
        }
    }
}
