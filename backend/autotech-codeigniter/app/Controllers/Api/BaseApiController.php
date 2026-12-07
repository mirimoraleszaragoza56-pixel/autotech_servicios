<?php

namespace App\Controllers\Api;

use App\Controllers\BaseController;
use CodeIgniter\HTTP\ResponseInterface;

/**
 * Controlador base para todos los endpoints /api/*.
 * Estandariza las respuestas JSON y códigos HTTP según la sección 3 del 3er Avance:
 *   Éxito: { success: true, message: '...', data: {...} }
 *   Error: { success: false, message: '...', errors: { campo: 'mensaje' } }
 */
abstract class BaseApiController extends BaseController
{
    /**
     * Lee el cuerpo JSON de la petición de forma segura.
     */
    protected function getJsonInput(): array
    {
        $data = $this->request->getJSON(true);
        return is_array($data) ? $data : [];
    }

    protected function ok(mixed $data = null, string $message = 'Operación realizada'): ResponseInterface
    {
        $payload = [
            'success' => true,
            'message' => $message,
        ];

        if ($data !== null) {
            $payload['data'] = $data;
        }

        return $this->response->setStatusCode(200)->setJSON($payload);
    }

    protected function created(mixed $data, string $message = 'Registro creado'): ResponseInterface
    {
        return $this->response->setStatusCode(201)->setJSON([
            'success' => true,
            'message' => $message,
            'data'    => $data,
        ]);
    }

    protected function failUnauthorized(string $message = 'No autorizado.'): ResponseInterface
    {
        return $this->response->setStatusCode(401)->setJSON([
            'success' => false,
            'message' => $message,
        ]);
    }

    protected function failForbidden(string $message = 'No tiene permiso para esta acción.'): ResponseInterface
    {
        return $this->response->setStatusCode(403)->setJSON([
            'success' => false,
            'message' => $message,
        ]);
    }

    protected function failNotFound(string $message = 'El registro no existe.'): ResponseInterface
    {
        return $this->response->setStatusCode(404)->setJSON([
            'success' => false,
            'message' => $message,
        ]);
    }

    protected function failConflict(string $message, array $errors = []): ResponseInterface
    {
        $payload = [
            'success' => false,
            'message' => $message,
        ];

        if ($errors !== []) {
            $payload['errors'] = $errors;
        }

        return $this->response->setStatusCode(409)->setJSON($payload);
    }

    protected function failValidation(array $errors, string $message = 'Verifique los datos capturados.'): ResponseInterface
    {
        return $this->response->setStatusCode(422)->setJSON([
            'success' => false,
            'message' => $message,
            'errors'  => $errors,
        ]);
    }

    protected function failServer(string $message = 'Ocurrió un error. Intente de nuevo.'): ResponseInterface
    {
        return $this->response->setStatusCode(500)->setJSON([
            'success' => false,
            'message' => $message,
        ]);
    }
}
