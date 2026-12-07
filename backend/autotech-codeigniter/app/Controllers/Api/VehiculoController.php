<?php

namespace App\Controllers\Api;

use App\Models\BitacoraModel;
use App\Models\ClienteModel;
use App\Models\VehiculoModel;
use CodeIgniter\HTTP\ResponseInterface;

/**
 * RF-09 Registrar vehículo + catálogos de marcas y modelos
 * RF-10 Consultar historial de mantenimiento
 */
class VehiculoController extends BaseApiController
{
    public function listar(): ResponseInterface
    {
        $model = new VehiculoModel();
        return $this->ok(['vehiculos' => $model->listarTodos()]);
    }

    public function marcas(): ResponseInterface
    {
        $model = new VehiculoModel();
        return $this->ok(['marcas' => $model->listarMarcas()]);
    }

    public function modelos(): ResponseInterface
    {
        $idMarca = (int) ($this->request->getGet('id_marca') ?? 0);
        if ($idMarca <= 0) {
            return $this->failValidation(['id_marca' => 'Seleccione una marca válida.']);
        }

        $model = new VehiculoModel();
        return $this->ok(['modelos' => $model->listarModelosPorMarca($idMarca)]);
    }

    public function crear(): ResponseInterface
    {
        $input = $this->getJsonInput();

        $idCliente   = (int) ($input['id_cliente'] ?? 0);
        $idModelo    = (int) ($input['id_modelo'] ?? 0);
        $placas      = strtoupper(trim((string) ($input['placas'] ?? '')));
        $vin         = strtoupper(trim((string) ($input['vin'] ?? '')));
        $anio        = filter_var($input['anio'] ?? null, FILTER_VALIDATE_INT);
        $color       = trim((string) ($input['color'] ?? ''));
        $kilometraje = filter_var($input['kilometraje'] ?? 0, FILTER_VALIDATE_INT);

        $errors = [];
        $clienteModel = new ClienteModel();
        if ($idCliente <= 0 || $clienteModel->find($idCliente) === null) {
            $errors['id_cliente'] = 'Seleccione un cliente válido.';
        }

        $db = db_connect();
        $modelo = $db->table('modelos_vehiculo mo')
            ->select('mo.id_modelo, mo.nombre_modelo, m.nombre_marca')
            ->join('marcas_vehiculo m', 'm.id_marca = mo.id_marca')
            ->where('mo.id_modelo', $idModelo)
            ->get()
            ->getRowArray();

        if ($modelo === null) {
            $errors['id_modelo'] = 'Seleccione marca y modelo.';
        }

        if (! preg_match('/^[A-Z0-9-]{5,10}$/', $placas)) {
            $errors['placas'] = 'Ingrese unas placas válidas.';
        }

        if ($vin !== '' && ! preg_match('/^[A-HJ-NPR-Z0-9]{17}$/', $vin)) {
            $errors['vin'] = 'El VIN debe tener 17 caracteres.';
        }

        $maxAnio = (int) date('Y') + 1;
        if ($anio === false || $anio < 1980 || $anio > $maxAnio) {
            $errors['anio'] = 'Ingrese un año válido.';
        }

        if ($kilometraje === false || $kilometraje < 0) {
            $errors['kilometraje'] = 'El kilometraje no puede ser negativo.';
        }

        if (mb_strlen($color) > 30) {
            $errors['color'] = 'El color es demasiado largo.';
        }

        if ($errors !== []) {
            return $this->failValidation($errors);
        }

        $vehiculoModel = new VehiculoModel();
        if ($vehiculoModel->where('placas', $placas)->first() !== null) {
            return $this->failConflict('Ya existe un vehículo con esas placas.', ['placas' => 'Ya existe un vehículo con esas placas.']);
        }

        if ($vin !== '' && $vehiculoModel->where('vin', $vin)->first() !== null) {
            return $this->failConflict('Ya existe otro vehículo registrado con ese VIN.', ['vin' => 'Ya existe otro vehículo registrado con ese VIN.']);
        }

        $idVehiculo = (int) $vehiculoModel->insert([
            'id_cliente'  => $idCliente,
            'id_modelo'   => $idModelo,
            'placas'      => $placas,
            'vin'         => $vin !== '' ? $vin : null,
            'anio'        => (int) $anio,
            'color'       => $color !== '' ? $color : null,
            'kilometraje' => (int) $kilometraje,
        ]);

        BitacoraModel::registrar(
            (int) session()->get('id_usuario'),
            'INSERT',
            'vehiculos',
            $idVehiculo,
            "Registro de vehículo {$placas} ({$modelo['nombre_marca']} {$modelo['nombre_modelo']})"
        );

        return $this->created([
            'id_vehiculo' => $idVehiculo,
            'id_cliente'  => $idCliente,
            'placas'      => $placas,
            'marca'       => $modelo['nombre_marca'],
            'modelo'      => $modelo['nombre_modelo'],
            'anio'        => (int) $anio,
            'color'       => $color,
            'kilometraje' => (int) $kilometraje,
        ], 'Vehículo registrado');
    }

    public function historial(int $id): ResponseInterface
    {
        $model = new VehiculoModel();
        $vehiculo = $model->obtenerDetalle($id);
        if ($vehiculo === null) {
            return $this->failNotFound('El vehículo no existe.');
        }

        return $this->ok([
            'vehiculo'  => [
                'id_vehiculo' => (int) $vehiculo['id_vehiculo'],
                'placas'      => $vehiculo['placas'],
                'marca'       => $vehiculo['marca'],
                'modelo'      => $vehiculo['modelo'],
                'anio'        => (int) $vehiculo['anio'],
                'kilometraje' => (int) $vehiculo['kilometraje'],
                'cliente'     => $vehiculo['cliente'],
            ],
            'historial' => $model->historialPorVehiculo($id),
        ]);
    }
}
