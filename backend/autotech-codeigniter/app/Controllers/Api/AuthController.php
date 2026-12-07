<?php

namespace App\Controllers\Api;

use App\Models\BitacoraModel;
use App\Models\UsuarioModel;
use CodeIgniter\HTTP\ResponseInterface;

/**
 * RF-01 Iniciar sesión | RF-02 Cerrar sesión | Consulta de sesión activa
 */
class AuthController extends BaseApiController
{
    private function modulosPorRol(string $rol): array
    {
        return match (mb_strtolower($rol)) {
            'administrador' => [
                'dashboard', 'clientes', 'citas', 'ordenes',
                'inventario', 'compras', 'facturacion', 'reportes',
                'empleados', 'bitacora',
            ],
            'recepcionista' => [
                'dashboard', 'clientes', 'citas', 'ordenes',
                'inventario', 'facturacion',
            ],
            default => [
                'dashboard', 'ordenes', 'citas', 'inventario',
            ],
        };
    }

    public function login(): ResponseInterface
    {
        $input = $this->getJsonInput();
        $nombreUsuario = trim((string) ($input['nombre_usuario'] ?? ''));
        $contrasena = (string) ($input['contrasena'] ?? '');

        $errors = [];
        if ($nombreUsuario === '' || ! preg_match('/^[a-zA-Z0-9_.-]{4,30}$/', $nombreUsuario)) {
            $errors['nombre_usuario'] = 'Ingrese su nombre de usuario.';
        }
        if ($contrasena === '') {
            $errors['contrasena'] = 'Ingrese su contraseña.';
        }
        if ($errors !== []) {
            return $this->failValidation($errors);
        }

        $usuarioModel = new UsuarioModel();
        $user = $usuarioModel->buscarPorNombre($nombreUsuario);

        if ($user === null || ! password_verify($contrasena, $user['contrasena_hash'])) {
            return $this->failUnauthorized('Usuario o contraseña incorrectos.');
        }

        if ((int) $user['usuario_activo'] !== 1 || (int) $user['empleado_activo'] !== 1) {
            return $this->failUnauthorized('Su cuenta está desactivada. Contacte al administrador.');
        }

        $usuarioModel->update((int) $user['id_usuario'], [
            'ultimo_acceso' => date('Y-m-d H:i:s'),
        ]);

        $sessionData = [
            'id_usuario'     => (int) $user['id_usuario'],
            'id_empleado'    => (int) $user['id_empleado'],
            'nombre_usuario' => $user['nombre_usuario'],
            'nombre'         => trim($user['nombre'] . ' ' . $user['apellidos']),
            'rol'            => $user['rol'],
            'modulos'        => $this->modulosPorRol($user['rol']),
        ];

        session()->set($sessionData);

        BitacoraModel::registrar(
            (int) $user['id_usuario'],
            'LOGIN',
            'usuarios',
            (int) $user['id_usuario'],
            'Inicio de sesión exitoso'
        );

        return $this->ok($sessionData, 'Bienvenido');
    }

    public function logout(): ResponseInterface
    {
        $session = session();
        $idUsuario = (int) $session->get('id_usuario');

        if ($idUsuario <= 0) {
            return $this->failUnauthorized('Su sesión ya había expirado.');
        }

        BitacoraModel::registrar($idUsuario, 'LOGOUT', 'usuarios', $idUsuario, 'Cierre de sesión');
        $session->destroy();

        return $this->ok(null, 'Sesión cerrada');
    }

    public function me(): ResponseInterface
    {
        $session = session();
        if (! $session->get('id_usuario')) {
            return $this->failUnauthorized('No hay sesión activa.');
        }

        return $this->ok([
            'id_usuario'     => (int) $session->get('id_usuario'),
            'id_empleado'    => (int) $session->get('id_empleado'),
            'nombre_usuario' => $session->get('nombre_usuario'),
            'nombre'         => $session->get('nombre'),
            'rol'            => $session->get('rol'),
            'modulos'        => $session->get('modulos') ?? [],
        ], 'Sesión activa');
    }
}
