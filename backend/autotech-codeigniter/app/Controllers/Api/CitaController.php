<?php

namespace App\Controllers\Api;

use App\Models\BitacoraModel;
use App\Models\CitaModel;
use App\Models\EmpleadoModel;
use App\Models\VehiculoModel;
use CodeIgniter\HTTP\ResponseInterface;
use DateTimeImmutable;

/**
 * RF-11 Agendar cita (RN-04, RN-05, RN-06)
 * RF-12 Consultar agenda de citas
 * RF-13 Reprogramar o cancelar cita
 */
class CitaController extends BaseApiController
{
    private function validarFechaHoraCita(string $fechaHora): ?string
    {
        $dt = DateTimeImmutable::createFromFormat('Y-m-d H:i', $fechaHora)
            ?: DateTimeImmutable::createFromFormat('Y-m-d H:i:s', $fechaHora);

        if ($dt === false) {
            return 'Seleccione fecha y hora.';
        }

        $ahora = new DateTimeImmutable('now');
        if ($dt <= $ahora) {
            return 'No se pueden agendar citas en el pasado.';
        }

        // RN-04: lunes (1) a sábado (6), de 09:00 a 17:00
        $diaSemana = (int) $dt->format('N');
        $hora = (int) $dt->format('H');
        $minuto = (int) $dt->format('i');

        if ($diaSemana === 7 || $hora < 9 || $hora > 17 || ($hora === 17 && $minuto > 0)) {
            return 'El taller atiende de lunes a sábado de 9:00 a 17:00 para citas.';
        }

        return null;
    }

    public function listarPorFecha(): ResponseInterface
    {
        $fecha = trim((string) ($this->request->getGet('fecha') ?? date('Y-m-d')));
        if (! preg_match('/^\d{4}-\d{2}-\d{2}$/', $fecha)) {
            return $this->failValidation(['fecha' => 'Fecha no válida.']);
        }

        $rol = mb_strtolower((string) session()->get('rol'));
        $soloMecanico = $rol === 'mecanico' ? (int) session()->get('id_empleado') : null;

        $citaModel = new CitaModel();
        $empleadoModel = new EmpleadoModel();

        return $this->ok([
            'fecha'     => $fecha,
            'mecanicos' => $empleadoModel->listarMecanicosActivos(),
            'citas'     => $citaModel->listarPorFecha($fecha, $soloMecanico),
        ]);
    }

    public function crear(): ResponseInterface
    {
        $input = $this->getJsonInput();

        $idCliente  = (int) ($input['id_cliente'] ?? 0);
        $idVehiculo = (int) ($input['id_vehiculo'] ?? 0);
        $idEmpleado = (int) ($input['id_empleado'] ?? 0);
        $fechaHora  = trim((string) ($input['fecha_hora'] ?? ''));
        $motivo     = trim((string) ($input['motivo'] ?? ''));

        $errors = [];

        $vehiculo = (new VehiculoModel())->find($idVehiculo);
        if ($vehiculo === null || (int) $vehiculo['id_cliente'] !== $idCliente) {
            $errors['id_vehiculo'] = 'El vehículo no pertenece al cliente.';
        }

        if (! (new EmpleadoModel())->esMecanicoActivo($idEmpleado)) {
            $errors['id_empleado'] = 'Seleccione un mecánico válido.';
        }

        $errorFecha = $this->validarFechaHoraCita($fechaHora);
        if ($errorFecha !== null) {
            $errors['fecha_hora'] = $errorFecha;
        }

        if (mb_strlen($motivo) < 3 || mb_strlen($motivo) > 250) {
            $errors['motivo'] = 'Escriba el motivo de la cita.';
        }

        if ($errors !== []) {
            return $this->failValidation($errors);
        }

        $fechaHoraNormalizada = strlen($fechaHora) === 16 ? $fechaHora . ':00' : $fechaHora;

        $citaModel = new CitaModel();
        if ($citaModel->existeTraslape($idEmpleado, $fechaHoraNormalizada)) {
            return $this->failConflict('El mecánico ya tiene una cita a esa hora.');
        }

        $idCita = (int) $citaModel->insert([
            'id_cliente'  => $idCliente,
            'id_vehiculo' => $idVehiculo,
            'id_empleado' => $idEmpleado,
            'fecha_hora'  => $fechaHoraNormalizada,
            'motivo'      => $motivo,
            'estatus'     => 'programada',
        ]);

        BitacoraModel::registrar(
            (int) session()->get('id_usuario'),
            'INSERT',
            'citas',
            $idCita,
            "Cita agendada para {$fechaHoraNormalizada}"
        );

        return $this->created([
            'id_cita'    => $idCita,
            'fecha_hora' => $fechaHoraNormalizada,
            'estatus'    => 'programada',
        ], 'Cita agendada');
    }

    public function actualizar(int $id): ResponseInterface
    {
        $citaModel = new CitaModel();
        $cita = $citaModel->find($id);
        if ($cita === null) {
            return $this->failNotFound('La cita no existe.');
        }

        if (in_array($cita['estatus'], ['cumplida', 'cancelada'], true)) {
            return $this->failConflict('Esta cita ya no puede modificarse.');
        }

        $input = $this->getJsonInput();
        $updates = [];

        if (isset($input['estatus'])) {
            $estatus = trim((string) $input['estatus']);
            if (! in_array($estatus, ['programada', 'confirmada', 'cumplida', 'cancelada'], true)) {
                return $this->failValidation(['estatus' => 'Estatus no válido.']);
            }
            $updates['estatus'] = $estatus;
        }

        if (isset($input['fecha_hora'])) {
            $fechaHora = trim((string) $input['fecha_hora']);
            $errorFecha = $this->validarFechaHoraCita($fechaHora);
            if ($errorFecha !== null) {
                return $this->failValidation(['fecha_hora' => $errorFecha]);
            }
            $fechaHoraNormalizada = strlen($fechaHora) === 16 ? $fechaHora . ':00' : $fechaHora;
            if ($citaModel->existeTraslape((int) $cita['id_empleado'], $fechaHoraNormalizada, $id)) {
                return $this->failConflict('El mecánico ya tiene una cita a esa hora.');
            }
            $updates['fecha_hora'] = $fechaHoraNormalizada;
        }

        if ($updates === []) {
            return $this->failValidation(['general' => 'No se recibieron cambios válidos.']);
        }

        $citaModel->update($id, $updates);

        BitacoraModel::registrar(
            (int) session()->get('id_usuario'),
            'UPDATE',
            'citas',
            $id,
            'Actualización de cita: ' . json_encode($updates)
        );

        return $this->ok(array_merge([
            'id_cita'    => $id,
            'fecha_hora' => $updates['fecha_hora'] ?? $cita['fecha_hora'],
            'estatus'    => $updates['estatus'] ?? $cita['estatus'],
        ]), 'Cita actualizada');
    }
}
