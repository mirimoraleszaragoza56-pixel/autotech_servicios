<?php

namespace App\Controllers\Api;

use App\Models\BitacoraModel;
use App\Models\CompraModel;
use App\Models\ProveedorModel;
use App\Models\RefaccionModel;
use CodeIgniter\HTTP\ResponseInterface;
use Throwable;

/**
 * RF-24 Registrar compra a proveedor
 * RF-25 Recibir compra (suma al inventario una sola vez en transacción - RN-15)
 */
class CompraController extends BaseApiController
{
    public function listar(): ResponseInterface
    {
        return $this->ok([
            'compras' => (new CompraModel())->listarConDetalle(),
        ]);
    }

    public function crear(): ResponseInterface
    {
        $input = $this->getJsonInput();
        $idProveedor = (int) ($input['id_proveedor'] ?? 0);
        $partidas    = $input['partidas'] ?? [];

        $errors = [];
        if ((new ProveedorModel())->find($idProveedor) === null) {
            $errors['id_proveedor'] = 'Seleccione un proveedor.';
        }
        if (! is_array($partidas) || $partidas === []) {
            $errors['partidas'] = 'Agregue al menos una refacción.';
        }

        $refModel = new RefaccionModel();
        $partidasLimpias = [];
        $total = 0.0;

        if (is_array($partidas)) {
            foreach ($partidas as $idx => $p) {
                $idRef = (int) ($p['id_refaccion'] ?? 0);
                $cant  = filter_var($p['cantidad'] ?? null, FILTER_VALIDATE_INT);
                $costo = is_numeric($p['costo_unitario'] ?? null) ? round((float) $p['costo_unitario'], 2) : 0;

                if ($refModel->find($idRef) === null) {
                    $errors["partidas.$idx.id_refaccion"] = 'Refacción no válida.';
                }
                if ($cant === false || $cant < 1) {
                    $errors["partidas.$idx.cantidad"] = 'La cantidad debe ser al menos 1.';
                }
                if ($costo <= 0) {
                    $errors["partidas.$idx.costo_unitario"] = 'Ingrese un costo mayor a 0.';
                }

                if ($cant !== false && $cant >= 1 && $costo > 0) {
                    $partidasLimpias[] = [
                        'id_refaccion'   => $idRef,
                        'cantidad'       => (int) $cant,
                        'costo_unitario' => $costo,
                    ];
                    $total += ((int) $cant) * $costo;
                }
            }
        }

        if ($errors !== []) {
            return $this->failValidation($errors);
        }

        $total = round($total, 2);
        $compraModel = new CompraModel();
        $db = db_connect();
        $db->transBegin();

        try {
            $folio = $compraModel->generarFolio();
            $idCompra = (int) $compraModel->insert([
                'folio_compra' => $folio,
                'id_proveedor' => $idProveedor,
                'id_empleado'  => (int) session()->get('id_empleado'),
                'fecha_compra' => date('Y-m-d'),
                'total'        => $total,
                'estatus'      => 'pendiente',
            ]);

            foreach ($partidasLimpias as $pl) {
                $db->table('detalle_compra')->insert([
                    'id_compra'      => $idCompra,
                    'id_refaccion'   => $pl['id_refaccion'],
                    'cantidad'       => $pl['cantidad'],
                    'costo_unitario' => $pl['costo_unitario'],
                ]);
            }

            if ($db->transStatus() === false) {
                $db->transRollback();
                return $this->failServer();
            }

            $db->transCommit();

            BitacoraModel::registrar(
                (int) session()->get('id_usuario'),
                'INSERT',
                'compras',
                $idCompra,
                "Compra {$folio} registrada (pendiente) por $" . number_format($total, 2)
            );

            return $this->created([
                'id_compra'    => $idCompra,
                'folio_compra' => $folio,
                'total'        => $total,
                'estatus'      => 'pendiente',
            ], 'Compra registrada');
        } catch (Throwable $e) {
            $db->transRollback();
            return $this->failServer();
        }
    }

    public function recibir(int $id): ResponseInterface
    {
        $compraModel = new CompraModel();
        $compra = $compraModel->find($id);

        if ($compra === null) {
            return $this->failNotFound('La compra no existe.');
        }

        if ($compra['estatus'] !== 'pendiente') {
            return $this->failConflict('La compra ya fue recibida o cancelada.');
        }

        $db = db_connect();
        $db->transBegin();
        try {
            $compraModel->update($id, ['estatus' => 'recibida']);

            $detalles = $db->table('detalle_compra')
                ->where('id_compra', $id)
                ->get()
                ->getResultArray();

            foreach ($detalles as $d) {
                $db->table('refacciones')
                    ->set('existencia', 'existencia + ' . (int) $d['cantidad'], false)
                    ->where('id_refaccion', (int) $d['id_refaccion'])
                    ->update();
            }

            if ($db->transStatus() === false) {
                $db->transRollback();
                return $this->failServer();
            }

            $db->transCommit();

            BitacoraModel::registrar(
                (int) session()->get('id_usuario'),
                'UPDATE',
                'compras',
                $id,
                "Compra {$compra['folio_compra']} recibida e inventario actualizado"
            );

            return $this->ok([
                'id_compra' => $id,
                'estatus'   => 'recibida',
            ], 'Compra recibida');
        } catch (Throwable $e) {
            $db->transRollback();
            return $this->failServer();
        }
    }
}
