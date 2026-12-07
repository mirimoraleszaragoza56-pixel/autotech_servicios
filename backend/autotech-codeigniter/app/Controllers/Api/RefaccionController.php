<?php

namespace App\Controllers\Api;

use App\Models\BitacoraModel;
use App\Models\RefaccionModel;
use CodeIgniter\HTTP\ResponseInterface;

/**
 * RF-20 Registrar refacción (RN-13, RN-14)
 * RF-21 Consultar inventario y alertas de stock bajo
 * RF-22 Editar refacción (sin modificar existencia - RN-11)
 */
class RefaccionController extends BaseApiController
{
    public function categorias(): ResponseInterface
    {
        return $this->ok(['categorias' => (new RefaccionModel())->listarCategorias()]);
    }

    public function listar(): ResponseInterface
    {
        $buscar      = trim((string) ($this->request->getGet('buscar') ?? ''));
        $catRaw      = $this->request->getGet('categoria');
        $stockRaw    = $this->request->getGet('stock_bajo');

        $errors = [];
        if (mb_strlen($buscar) > 60) {
            $errors['buscar'] = 'El texto de búsqueda es demasiado largo.';
        }

        $idCategoria = null;
        if ($catRaw !== null && $catRaw !== '') {
            $catInt = filter_var($catRaw, FILTER_VALIDATE_INT);
            if ($catInt === false || $catInt <= 0) {
                $errors['categoria'] = 'Categoría no válida.';
            } else {
                $idCategoria = (int) $catInt;
            }
        }

        $soloStockBajo = false;
        if ($stockRaw !== null && $stockRaw !== '') {
            if ((string) $stockRaw !== '1') {
                $errors['stock_bajo'] = 'Parámetro no válido.';
            } else {
                $soloStockBajo = true;
            }
        }

        if ($errors !== []) {
            return $this->failValidation($errors);
        }

        $model = new RefaccionModel();
        return $this->ok([
            'refacciones' => $model->listarConFiltros($buscar, $idCategoria, $soloStockBajo),
            'categorias'  => $model->listarCategorias(),
        ]);
    }

    public function crear(): ResponseInterface
    {
        $input = $this->getJsonInput();

        $codigo        = strtoupper(trim((string) ($input['codigo'] ?? '')));
        $nombre        = trim((string) ($input['nombre_refaccion'] ?? ''));
        $existencia    = filter_var($input['existencia'] ?? null, FILTER_VALIDATE_INT);
        $minima        = filter_var($input['existencia_minima'] ?? null, FILTER_VALIDATE_INT);
        $precioCompra  = is_numeric($input['precio_compra'] ?? null) ? round((float) $input['precio_compra'], 2) : -1;
        $precioVenta   = is_numeric($input['precio_venta'] ?? null) ? round((float) $input['precio_venta'], 2) : -1;
        $idCategoria   = (int) ($input['id_categoria'] ?? 0);
        $idProveedor   = (int) ($input['id_proveedor'] ?? 0);

        $errors = [];
        if (! preg_match('/^[A-Z0-9-]{3,30}$/', $codigo)) {
            $errors['codigo'] = 'Ingrese un código válido (3 a 30 caracteres alfanuméricos o guion).';
        }
        if (mb_strlen($nombre) < 2 || mb_strlen($nombre) > 100) {
            $errors['nombre_refaccion'] = 'Ingrese el nombre de la refacción.';
        }
        if ($existencia === false || $existencia < 0) {
            $errors['existencia'] = 'Ingrese un entero mayor o igual a 0.';
        }
        if ($minima === false || $minima < 0) {
            $errors['existencia_minima'] = 'Ingrese un entero mayor o igual a 0.';
        }
        if ($precioCompra < 0) {
            $errors['precio_compra'] = 'Ingrese un precio válido.';
        }
        if ($precioVenta < 0) {
            $errors['precio_venta'] = 'Ingrese un precio válido.';
        } elseif ($precioVenta < $precioCompra) {
            $errors['precio_venta'] = 'El precio de venta no puede ser menor al de compra.';
        }

        $db = db_connect();
        $catExiste = $db->table('categorias_refaccion')->where('id_categoria', $idCategoria)->countAllResults() > 0;
        $provExiste = $db->table('proveedores')->where('id_proveedor', $idProveedor)->countAllResults() > 0;
        if (! $catExiste || ! $provExiste) {
            $errors['id_categoria'] = 'Seleccione categoría y proveedor.';
        }

        if ($errors !== []) {
            return $this->failValidation($errors);
        }

        $model = new RefaccionModel();
        if ($model->where('codigo', $codigo)->first() !== null) {
            return $this->failConflict('Ese código ya existe.');
        }

        $id = (int) $model->insert([
            'codigo'            => $codigo,
            'nombre_refaccion'  => $nombre,
            'existencia'        => (int) $existencia,
            'existencia_minima' => (int) $minima,
            'precio_compra'     => $precioCompra,
            'precio_venta'      => $precioVenta,
            'id_categoria'      => $idCategoria,
            'id_proveedor'      => $idProveedor,
        ]);

        BitacoraModel::registrar(
            (int) session()->get('id_usuario'),
            'INSERT',
            'refacciones',
            $id,
            "Alta de refacción {$codigo} - {$nombre}"
        );

        return $this->created([
            'id_refaccion'     => $id,
            'codigo'           => $codigo,
            'nombre_refaccion' => $nombre,
            'existencia'       => (int) $existencia,
            'estado_stock'     => RefaccionModel::calcularEstadoStock((int) $existencia, (int) $minima),
        ], 'Refacción registrada');
    }

    public function actualizar(int $id): ResponseInterface
    {
        $model = new RefaccionModel();
        $ref = $model->find($id);
        if ($ref === null) {
            return $this->failNotFound('La refacción no existe.');
        }

        $input = $this->getJsonInput();
        $nombre       = trim((string) ($input['nombre_refaccion'] ?? ''));
        $minima       = filter_var($input['existencia_minima'] ?? null, FILTER_VALIDATE_INT);
        $precioCompra = is_numeric($input['precio_compra'] ?? null) ? round((float) $input['precio_compra'], 2) : -1;
        $precioVenta  = is_numeric($input['precio_venta'] ?? null) ? round((float) $input['precio_venta'], 2) : -1;
        $idCategoria  = (int) ($input['id_categoria'] ?? 0);
        $idProveedor  = (int) ($input['id_proveedor'] ?? 0);

        $errors = [];
        if (mb_strlen($nombre) < 2 || mb_strlen($nombre) > 100) {
            $errors['nombre_refaccion'] = 'Ingrese el nombre de la refacción.';
        }
        if ($minima === false || $minima < 0) {
            $errors['existencia_minima'] = 'Ingrese un entero mayor o igual a 0.';
        }
        if ($precioCompra < 0) {
            $errors['precio_compra'] = 'Ingrese un precio válido.';
        }
        if ($precioVenta < 0) {
            $errors['precio_venta'] = 'Ingrese un precio válido.';
        } elseif ($precioVenta < $precioCompra) {
            $errors['precio_venta'] = 'El precio de venta no puede ser menor al de compra.';
        }

        $db = db_connect();
        $catExiste = $db->table('categorias_refaccion')->where('id_categoria', $idCategoria)->countAllResults() > 0;
        $provExiste = $db->table('proveedores')->where('id_proveedor', $idProveedor)->countAllResults() > 0;
        if (! $catExiste || ! $provExiste) {
            $errors['id_categoria'] = 'Seleccione categoría y proveedor.';
        }

        if ($errors !== []) {
            return $this->failValidation($errors);
        }

        // RN-11: la existencia NO se edita aquí
        $model->update($id, [
            'nombre_refaccion'  => $nombre,
            'existencia_minima' => (int) $minima,
            'precio_compra'     => $precioCompra,
            'precio_venta'      => $precioVenta,
            'id_categoria'      => $idCategoria,
            'id_proveedor'      => $idProveedor,
        ]);

        BitacoraModel::registrar(
            (int) session()->get('id_usuario'),
            'UPDATE',
            'refacciones',
            $id,
            "Edición de refacción {$ref['codigo']}"
        );

        return $this->ok([
            'id_refaccion' => $id,
            'estado_stock' => RefaccionModel::calcularEstadoStock((int) $ref['existencia'], (int) $minima),
        ], 'Refacción actualizada');
    }
}
