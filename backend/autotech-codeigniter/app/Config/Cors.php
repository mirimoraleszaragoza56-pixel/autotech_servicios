<?php

namespace Config;

use CodeIgniter\Config\BaseConfig;

/**
 * Configuración de CORS para permitir peticiones AJAX (Fetch API)
 * desde el frontend Vue 3 en desarrollo (localhost:5173) y en producción (Vercel/Netlify).
 */
class Cors extends BaseConfig
{
    public array $default = [
        'allowedOrigins'         => ['http://localhost:5173', 'http://127.0.0.1:5173'],
        'allowedOriginsPatterns' => [],
        'supportsCredentials'    => true,
        'allowedHeaders'         => ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept'],
        'exposedHeaders'         => [],
        'allowedMethods'         => ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        'maxAge'                 => 7200,
    ];

    public function __construct()
    {
        parent::__construct();

        $envOrigins = env('CORS_ALLOWED_ORIGINS');
        if (is_string($envOrigins) && trim($envOrigins) !== '') {
            $origins = array_filter(array_map('trim', explode(',', $envOrigins)));
            if ($origins !== []) {
                $this->default['allowedOrigins'] = array_values($origins);
            }
        }
    }
}
