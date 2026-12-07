<?php

namespace App\Controllers\Api;

use CodeIgniter\HTTP\ResponseInterface;
use Throwable;

/**
 * Endpoint de verificación de salud del backend y conexión a MySQL.
 * GET /api/health
 */
class HealthController extends BaseApiController
{
    public function index(): ResponseInterface
    {
        $dbStatus = 'disconnected';
        $tablesCount = 0;

        try {
            $db = db_connect();
            $db->initialize();
            $tables = $db->listTables();
            $tablesCount = count($tables);
            $dbStatus = 'connected';
        } catch (Throwable $e) {
            $dbStatus = 'error: ' . $e->getMessage();
        }

        return $this->ok([
            'app'          => 'AutoTech Servicios API',
            'framework'    => 'CodeIgniter ' . \CodeIgniter\CodeIgniter::CI_VERSION,
            'php'          => PHP_VERSION,
            'database'     => $dbStatus,
            'tables_count' => $tablesCount,
            'timestamp'    => date('Y-m-d H:i:s'),
        ], 'API operativa');
    }
}
