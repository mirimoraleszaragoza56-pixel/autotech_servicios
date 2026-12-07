<?php

namespace App\Controllers\Api;

use App\Models\BitacoraModel;
use App\Models\FacturaModel;
use App\Models\OrdenModel;
use CodeIgniter\HTTP\ResponseInterface;
use Throwable;

/**
 * RF-26 Generar factura de una orden (RN-16, RN-17, RN-19)
 * RF-27 Registrar pago o abono (RN-18)
 * RF-28 Consultar facturas y saldos
 */
class FacturaController extends BaseApiController
{
    public function listar(): ResponseInterface
    {
        $estatus = trim((string) ($this->request->getGet('estatus') ?? ''));
        $desde   = trim((string) ($this->request->getGet('desde') ?? ''));
        $hasta   = trim((string) ($this->request->getGet('hasta') ?? ''));

        $errors = [];
        if ($estatus !== '' && ! in_array($estatus, ['pendiente', 'parcial', 'pagada', 'cancelada'], true)) {
            $errors['estatus'] = 'Estatus no válido.';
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
        if ($errors !== []) {
            return $this->failValidation($errors);
        }

        return $this->ok([
            'facturas' => (new FacturaModel())->listarConSaldos([
                'estatus' => $estatus,
                'desde'   => $desde,
                'hasta'   => $hasta,
            ]),
        ]);
    }

    public function comprobante(int $id): ResponseInterface
    {
        $data = (new FacturaModel())->obtenerComprobante($id);
        if ($data === null) {
            return $this->failNotFound('La factura no existe.');
        }

        return $this->ok($data);
    }

    public function generar(): ResponseInterface
    {
        $input = $this->getJsonInput();
        $idOrden = (int) ($input['id_orden'] ?? 0);

        $ordenModel = new OrdenModel();
        $orden = $ordenModel->find($idOrden);
        if ($orden === null) {
            return $this->failNotFound('La orden no existe.');
        }

        if (! in_array($orden['estatus'], ['terminado', 'entregado'], true)) {
            return $this->failConflict('Solo se puede facturar una orden terminada o entregada.');
        }

        $facturaModel = new FacturaModel();
        if ($facturaModel->where('id_orden', $idOrden)->first() !== null) {
            return $this->failConflict('La orden ya tiene factura.');
        }

        $totales = $ordenModel->calcularTotales($idOrden);
        if ($totales['subtotal'] <= 0) {
            return $this->failConflict('La orden no tiene servicios ni refacciones.');
        }

        $folio = $facturaModel->generarFolio();
        $idFactura = (int) $facturaModel->insert([
            'folio_factura' => $folio,
            'id_orden'      => $idOrden,
            'fecha_emision' => date('Y-m-d H:i:s'),
            'subtotal'      => $totales['subtotal'],
            'iva'           => $totales['iva'],
            'total'         => $totales['total'],
            'estatus'       => 'pendiente',
        ]);

        BitacoraModel::registrar(
            (int) session()->get('id_usuario'),
            'INSERT',
            'facturas',
            $idFactura,
            "Factura {$folio} generada para orden {$orden['folio']}"
        );

        return $this->created([
            'id_factura'    => $idFactura,
            'folio_factura' => $folio,
            'subtotal'      => $totales['subtotal'],
            'iva'           => $totales['iva'],
            'total'         => $totales['total'],
            'estatus'       => 'pendiente',
            'leyenda'       => 'Comprobante de control interno',
        ], 'Factura generada');
    }

    public function registrarPago(int $id): ResponseInterface
    {
        $facturaModel = new FacturaModel();
        $factura = $facturaModel->find($id);
        if ($factura === null) {
            return $this->failNotFound('La factura no existe.');
        }

        if (in_array($factura['estatus'], ['pagada', 'cancelada'], true)) {
            return $this->failConflict('La factura ya está pagada.');
        }

        $input = $this->getJsonInput();
        $monto      = is_numeric($input['monto'] ?? null) ? round((float) $input['monto'], 2) : 0.0;
        $metodoPago = trim((string) ($input['metodo_pago'] ?? ''));
        $referencia = trim((string) ($input['referencia'] ?? ''));

        $errors = [];
        if ($monto <= 0) {
            $errors['monto'] = 'Ingrese un monto mayor a 0.';
        }
        if (! in_array($metodoPago, ['efectivo', 'tarjeta', 'transferencia'], true)) {
            $errors['metodo_pago'] = 'Seleccione un método de pago.';
        }
        if ($metodoPago === 'transferencia' && (mb_strlen($referencia) < 4 || mb_strlen($referencia) > 50)) {
            $errors['referencia'] = 'Ingrese la referencia de la transferencia.';
        }
        if ($errors !== []) {
            return $this->failValidation($errors);
        }

        $pagadoActual = $facturaModel->sumaPagos($id);
        $saldoActual  = round((float) $factura['total'] - $pagadoActual, 2);

        if ($monto > $saldoActual) {
            return $this->failConflict('El pago excede el saldo pendiente ($' . number_format($saldoActual, 2) . ').');
        }

        $nuevoSaldo   = round($saldoActual - $monto, 2);
        $nuevoEstatus = $nuevoSaldo <= 0.00 ? 'pagada' : 'parcial';

        $db = db_connect();
        $db->transBegin();
        try {
            $db->table('pagos')->insert([
                'id_factura'  => $id,
                'fecha_pago'  => date('Y-m-d H:i:s'),
                'monto'       => $monto,
                'metodo_pago' => $metodoPago,
                'referencia'  => $referencia !== '' ? $referencia : null,
            ]);
            $idPago = (int) $db->insertID();

            $facturaModel->update($id, ['estatus' => $nuevoEstatus]);

            if ($db->transStatus() === false) {
                $db->transRollback();
                return $this->failServer();
            }

            $db->transCommit();

            BitacoraModel::registrar(
                (int) session()->get('id_usuario'),
                'INSERT',
                'pagos',
                $idPago,
                "Pago de $" . number_format($monto, 2) . " ({$metodoPago}) en factura {$factura['folio_factura']}"
            );

            return $this->created([
                'id_pago'         => $idPago,
                'saldo'           => $nuevoSaldo,
                'estatus_factura' => $nuevoEstatus,
            ], 'Pago registrado');
        } catch (Throwable $e) {
            $db->transRollback();
            return $this->failServer();
        }
    }
}
