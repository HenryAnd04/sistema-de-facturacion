import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, ApiError } from '../services/api'
import { formatMoney, onlyDigits } from '../utils/validators'

const ISV_RATE = 0.15

function Facturacion() {
  const navigate = useNavigate()
  const [clientes, setClientes] = useState([])
  const [productos, setProductos] = useState([])
  const [clienteId, setClienteId] = useState('')
  const [tipoVenta, setTipoVenta] = useState('Contado')
  const [lines, setLines] = useState([])
  const [productoId, setProductoId] = useState('')
  const [cantidad, setCantidad] = useState('1')
  const [message, setMessage] = useState(null)
  const [lastInvoice, setLastInvoice] = useState(null)

  const load = useCallback(async () => {
    try {
      const c = await api.get('clientes')
      const p = await api.get('productos')
      setClientes(c.data)
      setProductos(p.data)
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) navigate('/login', { replace: true })
    }
  }, [navigate])

  useEffect(() => {
    load()
  }, [load])

  const selectedProducto = useMemo(
    () => productos.find((p) => p.id === Number(productoId)) || null,
    [productos, productoId],
  )

  const totals = useMemo(() => {
    const subtotal = lines.reduce((acc, l) => acc + l.cantidad * l.precioUnitario, 0)
    const isv = subtotal * ISV_RATE
    return { subtotal, isv, total: subtotal + isv }
  }, [lines])

  function stockUsado(productoIdVal, excluirLinea = null) {
    return lines
      .filter((l) => l.productoId === productoIdVal && l.lineaId !== excluirLinea)
      .reduce((acc, l) => acc + l.cantidad, 0)
  }

  function handleAddLine(e) {
    e.preventDefault()
    if (!productoId) {
      setMessage({ type: 'danger', text: 'Debe seleccionar un producto' })
      return
    }
    const prod = productos.find((p) => p.id === Number(productoId))
    const qty = parseInt(cantidad, 10)
    if (!qty || qty <= 0) {
      setMessage({ type: 'danger', text: 'La cantidad debe ser mayor a cero' })
      return
    }
    if (prod.existencias === 0) {
      setMessage({
        type: 'danger',
        text: `No puede facturar el producto "${prod.nombre}" porque no tiene existencias`,
      })
      return
    }
    if (stockUsado(prod.id) + qty > prod.existencias) {
      setMessage({
        type: 'danger',
        text: `El producto "${prod.nombre}" no tiene suficientes existencias. Existencia actual: ${prod.existencias}`,
      })
      return
    }

    setLines((prev) => {
      const existing = prev.find((l) => l.productoId === prod.id)
      if (existing) {
        return prev.map((l) =>
          l.productoId === prod.id
            ? { ...l, cantidad: l.cantidad + qty, subtotal: (l.cantidad + qty) * l.precioUnitario }
            : l,
        )
      }
      return [
        ...prev,
        {
          lineaId: Date.now() + Math.random(),
          productoId: prod.id,
          productoNombre: prod.nombre,
          cantidad: qty,
          precioUnitario: prod.precio,
          subtotal: qty * prod.precio,
        },
      ]
    })
    setCantidad('1')
    setProductoId('')
    setMessage(null)
  }

  function handleCantidadLinea(lineaId, value) {
    const qty = parseInt(value, 10) || 0
    const line = lines.find((l) => l.lineaId === lineaId)
    if (!line) return
    const prod = productos.find((p) => p.id === line.productoId)
    if (qty > 0 && prod && stockUsado(prod.id, lineaId) + qty > prod.existencias) {
      setMessage({
        type: 'danger',
        text: `El producto "${prod.nombre}" no tiene suficientes existencias. Existencia actual: ${prod.existencias}`,
      })
      return
    }
    setMessage(null)
    setLines((prev) =>
      prev.map((l) =>
        l.lineaId === lineaId ? { ...l, cantidad: qty, subtotal: qty * l.precioUnitario } : l,
      ),
    )
  }

  function handleRemoveLine(lineaId) {
    setLines((prev) => prev.filter((l) => l.lineaId !== lineaId))
    setMessage(null)
  }

  function clearScreen() {
    setClienteId('')
    setTipoVenta('Contado')
    setLines([])
    setProductoId('')
    setCantidad('1')
    setMessage(null)
    setLastInvoice(null)
  }

  async function handleGenerate() {
    if (!clienteId) {
      setMessage({ type: 'danger', text: 'Debe seleccionar un cliente' })
      return
    }
    if (lines.length === 0) {
      setMessage({ type: 'danger', text: 'Debe agregar al menos un producto a la factura' })
      return
    }
    const cliente = clientes.find((c) => c.id === Number(clienteId))
    const factura = {
      numero: `F-${Date.now()}`,
      cliente: { id: cliente.id, nombre: cliente.nombre, rtn: cliente.rtn },
      tipoVenta,
      fecha: new Date().toISOString(),
      detalle: lines.map((l) => ({
        productoId: l.productoId,
        productoNombre: l.productoNombre,
        cantidad: l.cantidad,
        precioUnitario: l.precioUnitario,
        subtotal: l.subtotal,
      })),
      subtotal: totals.subtotal,
      isv: totals.isv,
      total: totals.total,
    }
    try {
      const res = await api.post('facturas', factura)
      setLastInvoice(res.data)
      setMessage({
        type: 'success',
        text: 'Documento generado correctamente. Se actualizaron las existencias de los productos.',
      })
      setClienteId('')
      setLines([])
      setProductoId('')
      setCantidad('1')
      await load()
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        navigate('/login', { replace: true })
        return
      }
      const msgs = Array.isArray(err.message) ? err.message : [err.message]
      setMessage({ type: 'danger', text: msgs.join(' · ') })
    }
  }

  return (
    <div>
      <h1 className="mb-4">Facturación de Productos</h1>

      {message && <div className={`alert alert-${message.type}`}>{message.text}</div>}

      {lastInvoice && (
        <div className="card border-success mb-4">
          <div className="card-header bg-success text-white fw-bold">
            Factura generada: {lastInvoice.numero}
          </div>
          <div className="card-body">
            <p className="mb-1">
              <strong>Cliente:</strong> {lastInvoice.cliente.nombre} · <strong>Tipo:</strong> {lastInvoice.tipoVenta}
            </p>
            <p className="mb-0">
              <strong>Subtotal:</strong> {formatMoney(lastInvoice.subtotal)} · <strong>ISV:</strong>{' '}
              {formatMoney(lastInvoice.isv)} · <strong>Total:</strong> {formatMoney(lastInvoice.total)}
            </p>
          </div>
        </div>
      )}

      <div className="card mb-4">
        <div className="card-header fw-bold">Encabezado de Factura</div>
        <div className="card-body">
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label">Seleccionar Cliente</label>
              <select
                className="form-select"
                value={clienteId}
                onChange={(e) => setClienteId(e.target.value)}
              >
                <option value="">-- Seleccione un cliente --</option>
                {clientes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre} ({c.rtn})
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-6">
              <label className="form-label">Tipo de Factura</label>
              <select className="form-select" value={tipoVenta} onChange={(e) => setTipoVenta(e.target.value)}>
                <option value="Contado">Contado</option>
                <option value="Crédito">Crédito</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="card mb-4">
        <div className="card-header fw-bold">Agregar Producto</div>
        <div className="card-body">
          <form onSubmit={handleAddLine} className="row g-3" noValidate>
            <div className="col-md-5">
              <label className="form-label">Seleccionar Producto</label>
              <select className="form-select" value={productoId} onChange={(e) => setProductoId(e.target.value)}>
                <option value="">-- Seleccione un producto --</option>
                {productos.map((p) => (
                  <option key={p.id} value={p.id} disabled={p.existencias === 0}>
                    {p.nombre} (Existencias: {p.existencias}) - {formatMoney(p.precio)}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-2">
              <label className="form-label">Cantidad</label>
              <input
                type="text"
                inputMode="numeric"
                className="form-control"
                value={cantidad}
                onChange={(e) => setCantidad(onlyDigits(e.target.value))}
              />
            </div>
            <div className="col-md-3">
              <label className="form-label">Precio Unitario</label>
              <div className="input-group">
                <span className="input-group-text">L</span>
                <input
                  type="text"
                  className="form-control"
                  value={selectedProducto ? selectedProducto.precio.toFixed(2) : ''}
                  disabled
                />
              </div>
            </div>
            <div className="col-md-2 d-flex align-items-end">
              <button type="submit" className="btn btn-success w-100">
                Agregar
              </button>
            </div>
          </form>
        </div>
      </div>

      <div className="card mb-4">
        <div className="card-header fw-bold">Detalle de Factura</div>
        <div className="table-responsive">
          <table className="table table-hover mb-0 bg-white">
            <thead className="table-dark">
              <tr>
                <th>Producto</th>
                <th className="text-center">Cantidad</th>
                <th className="text-end">Precio Unitario</th>
                <th className="text-end">Total Producto</th>
                <th className="text-center">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {lines.length === 0 && (
                <tr>
                  <td colSpan="5" className="text-center text-muted">
                    Aún no se han agregado productos
                  </td>
                </tr>
              )}
              {lines.map((l) => (
                <tr key={l.lineaId}>
                  <td>{l.productoNombre}</td>
                  <td className="text-center">
                    <input
                      type="text"
                      inputMode="numeric"
                      className="form-control form-control-sm text-center mx-auto"
                      style={{ width: '90px' }}
                      value={l.cantidad}
                      onChange={(e) => handleCantidadLinea(l.lineaId, onlyDigits(e.target.value))}
                    />
                  </td>
                  <td className="text-end">{formatMoney(l.precioUnitario)}</td>
                  <td className="text-end">{formatMoney(l.cantidad * l.precioUnitario)}</td>
                  <td className="text-center">
                    <button className="btn btn-sm btn-outline-danger" onClick={() => handleRemoveLine(l.lineaId)}>
                      Quitar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="table-light pending-total">
              <tr>
                <th colSpan="3" className="text-end">
                  Subtotal
                </th>
                <th className="text-end">{formatMoney(totals.subtotal)}</th>
                <th></th>
              </tr>
              <tr>
                <th colSpan="3" className="text-end">
                  ISV (15%)
                </th>
                <th className="text-end">{formatMoney(totals.isv)}</th>
                <th></th>
              </tr>
              <tr className="table-primary">
                <th colSpan="3" className="text-end">
                  Total a pagar
                </th>
                <th className="text-end">{formatMoney(totals.total)}</th>
                <th></th>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <div className="d-flex gap-2">
        <button className="btn btn-secondary" onClick={clearScreen}>
          Limpiar pantalla
        </button>
        <button className="btn btn-primary" onClick={handleGenerate}>
          Generar / Pagar factura
        </button>
      </div>
    </div>
  )
}

export default Facturacion
