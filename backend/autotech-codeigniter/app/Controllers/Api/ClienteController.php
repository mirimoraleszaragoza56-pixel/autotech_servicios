<?php

namespace App\Controllers\Api;

use App\Models\BitacoraModel;
use App\Models\ClienteModel;
use App\Models\VehiculoModel;
use CodeIgniter\HTTP\ResponseInterface;

/**
 * RF-05 Registrar cliente
 * RF-06 Buscar y consultar clientes
 * RF-07 Editar cliente
 * RF-08 Eliminar cliente (RN-03: no eliminar si tiene vehículos)
 */
class ClienteController extends BaseApiController
{
    public function buscar(): ResponseInterface
    {
        $buscar = trim((string) ($this->request->getGet('buscar') ?? ''));
        $paginaRaw = $this->request->getGet('pagina') ?? 1;
        $pagina = filter_var($paginaRaw, FILTER_VALIDATE_INT);

        $errors = [];
        if (mb_strlen($buscar) > 60) {
            $errors['buscar'] = 'El texto de búsqueda es demasiado largo.';
        }
        if ($pagina === false || $pagina < 1) {
            $errors['pagina'] = 'Página no válida.';
        }
        if ($errors !== []) {
            return $this->failValidation($errors);
        }

        $model = new ClienteModel();
        return $this->ok($model->buscarConVehiculos($buscar, (int) $pagina, 10));
    }

    private function validarDatosCliente(array $input): array
    {
        $nombre    = trim((string) ($input['nombre'] ?? ''));
        $apellidos = trim((string) ($input['apellidos'] ?? ''));
        $telefono  = trim((string) ($input['telefono'] ?? ''));
        $correo    = trim((string) ($input['correo'] ?? ''));
        $direccion = trim((string) ($input['direccion'] ?? ''));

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
        if (mb_strlen($direccion) > 200) {
            $errors['direccion'] = 'La dirección es demasiado larga (máx. 200).';
        }

        return [
            'errors' => $errors,
            'data'   => [
                'nombre'    => $nombre,
                'apellidos' => $apellidos,
                'telefono'  => $telefono,
                'correo'    => $correo !== '' ? $correo : null,
                'direccion' => $direccion !== '' ? $direccion : null,
            ],
        ];
    }

    private function verificarDuplicadosCliente(string $telefono, ?string $correo, ?int $ignorarId = null): ?ResponseInterface
    {
        $db = db_connect();

        $telBuilder = $db->table('clientes')->where('telefono', $telefono);
        if ($ignorarId !== null) {
            $telBuilder->where('id_cliente !=', $ignorarId);
        }
        if ($telBuilder->countAllResults() > 0) {
            return $this->failConflict(
                'Ya existe otro cliente registrado con ese teléfono.',
                ['telefono' => 'Ya existe otro cliente registrado con ese teléfono.']
            );
        }

        if ($correo !== null && $correo !== '') {
            $correoBuilder = $db->table('clientes')->where('LOWER(correo)', mb_strtolower($correo));
            if ($ignorarId !== null) {
                $correoBuilder->where('id_cliente !=', $ignorarId);
            }
            if ($correoBuilder->countAllResults() > 0) {
                return $this->failConflict(
                    'Ya existe otro cliente registrado con ese correo electrónico.',
                    ['correo' => 'Ya existe otro cliente registrado con ese correo electrónico.']
                );
            }
        }

        return null;
    }

    public function crear(): ResponseInterface
    {
        $val = $this->validarDatosCliente($this->getJsonInput());
        if ($val['errors'] !== []) {
            return $this->failValidation($val['errors']);
        }

        $data = $val['data'];
        if ($dup = $this->verificarDuplicadosCliente($data['telefono'], $data['correo'])) {
            return $dup;
        }

        $data['fecha_registro'] = date('Y-m-d');

        $model = new ClienteModel();
        $id = (int) $model->insert($data);

        BitacoraModel::registrar(
            (int) session()->get('id_usuario'),
            'INSERT',
            'clientes',
            $id,
            "Registro de cliente {$data['nombre']} {$data['apellidos']}"
        );

        return $this->created(array_merge(['id_cliente' => $id, 'vehiculos' => 0, 'lista_vehiculos' => []], $data), 'Cliente registrado');
    }

    public function actualizar(int $id): ResponseInterface
    {
        $model = new ClienteModel();
        if ($model->find($id) === null) {
            return $this->failNotFound('El cliente no existe.');
        }

        $val = $this->validarDatosCliente($this->getJsonInput());
        if ($val['errors'] !== []) {
            return $this->failValidation($val['errors']);
        }

        if ($dup = $this->verificarDuplicadosCliente($val['data']['telefono'], $val['data']['correo'], $id)) {
            return $dup;
        }

        $model->update($id, $val['data']);

        BitacoraModel::registrar(
            (int) session()->get('id_usuario'),
            'UPDATE',
            'clientes',
            $id,
            "Actualización de cliente {$val['data']['nombre']} {$val['data']['apellidos']}"
        );

        return $this->ok(array_merge(['id_cliente' => $id], $val['data']), 'Cliente actualizado');
    }

    public function eliminar(int $id): ResponseInterface
    {
        $model = new ClienteModel();
        $cliente = $model->find($id);
        if ($cliente === null) {
            return $this->failNotFound('El cliente no existe.');
        }

        $vehiculoModel = new VehiculoModel();
        if ($vehiculoModel->contarPorCliente($id) > 0) {
            return $this->failConflict('No se puede eliminar: el cliente tiene vehículos registrados.');
        }

        $model->delete($id);

        BitacoraModel::registrar(
            (int) session()->get('id_usuario'),
            'DELETE',
            'clientes',
            $id,
            "Eliminación de cliente {$cliente['nombre']} {$cliente['apellidos']}"
        );

        return $this->ok(['id_cliente' => $id], 'Cliente eliminado');
    }
}
