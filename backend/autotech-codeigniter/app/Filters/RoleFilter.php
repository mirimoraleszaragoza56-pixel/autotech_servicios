<?php

namespace App\Filters;

use CodeIgniter\Filters\FilterInterface;
use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;

/**
 * Control de acceso basado en roles (RN-21).
 * Uso en rutas: ['filter' => 'role:Administrador,Recepcionista']
 */
class RoleFilter implements FilterInterface
{
    public function before(RequestInterface $request, $arguments = null)
    {
        if (strtolower($request->getMethod()) === 'options') {
            return null;
        }

        $session = session();
        $rolUsuario = (string) $session->get('rol');

        if ($rolUsuario === '') {
            return service('response')
                ->setStatusCode(401)
                ->setJSON([
                    'success' => false,
                    'message' => 'Su sesión ha expirado o no ha iniciado sesión.',
                ]);
        }

        if (is_array($arguments) && $arguments !== []) {
            $rolesPermitidos = array_map(static fn (string $r) => mb_strtolower(trim($r)), $arguments);
            if (! in_array(mb_strtolower($rolUsuario), $rolesPermitidos, true)) {
                return service('response')
                    ->setStatusCode(403)
                    ->setJSON([
                        'success' => false,
                        'message' => 'No tiene permiso para esta acción.',
                    ]);
            }
        }

        return null;
    }

    public function after(RequestInterface $request, ResponseInterface $response, $arguments = null)
    {
        return null;
    }
}
