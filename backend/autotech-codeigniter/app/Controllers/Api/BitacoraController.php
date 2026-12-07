<?php

namespace App\Controllers\Api;

use App\Models\BitacoraModel;
use App\Models\UsuarioModel;
use CodeIgniter\HTTP\ResponseInterface;

/**
 * RF-30 Consultar bitácora de auditoría.
 * Solo Administrador (RN-21).
 */
class BitacoraController extends BaseApiController
{
    public function listar(): ResponseInterface
    {
        $desde     = trim((string) ($this->request->getGet('desde') ?? ''));
        $hasta     = trim((string) ($this->request->getGet('hasta') ?? ''));
        $idUsuario = $this->request->getGet('id_usuario');
        $accion    = strtoupper(trim((string) ($this->request->getGet('accion') ?? '')));
        $paginaRaw = $this->request->getGet('pagina') ?? 1;
        $pagina    = filter_var($paginaRaw, FILTER_VALIDATE_INT);

        $errors = [];
        if ($accion !== '' && ! in_array($accion, ['INSERT', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT'], true)) {
            $errors['accion'] = 'Acción no válida.';
        }
        if ($desde !== '' && ! preg_match('/^\d{4}-\d{2}-\d{2}$/', $desde)) {
            $errors['desde'] = 'Fecha inicial no válida.';
        }
        if ($hasta !== '' && ! preg_match('/^\d{4}-\d{2}-\d{2}$/', $hasta)) {
            $errors['hasta'] = 'Fecha final no válida.';
        }
        if ($desde !== '' && $hasta !== '' && $desde > $hasta) {
            $errors['desde'] = 'La fecha inicial no puede ser posterior a la final.';
        }
        if ($idUsuario !== null && $idUsuario !== '') {
            $uInt = filter_var($idUsuario, FILTER_VALIDATE_INT);
            if ($uInt === false || (new UsuarioModel())->find((int) $uInt) === null) {
                $errors['id_usuario'] = 'Usuario no válido.';
            }
        }
        if ($pagina === false || $pagina < 1) {
            $errors['pagina'] = 'Página no válida.';
        }

        if ($errors !== []) {
            return $this->failValidation($errors);
        }

        $bitacora = (new BitacoraModel())->buscar([
            'desde'      => $desde,
            'hasta'      => $hasta,
            'id_usuario' => $idUsuario,
            'accion'     => $accion,
        ], (int) $pagina, 20);

        $usuarios = db_connect()->table('usuarios')
            ->select('id_usuario, nombre_usuario')
            ->orderBy('nombre_usuario', 'ASC')
            ->get()
            ->getResultArray();

        $bitacora['usuarios'] = $usuarios;

        return $this->ok($bitacora);
    }
}
