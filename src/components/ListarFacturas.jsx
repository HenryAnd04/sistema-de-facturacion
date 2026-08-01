import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, ApiError } from '../services/api'
import { formatMoney } from '../utils/validators'

function ListarFacturas() {
  const navigate = useNavigate()
  const [facturas, setFacturas] = useState([])
  const [clientes, setClientes] = useState([])
  const [filtroCliente, setFiltroCliente] = useState('')
  const [detalleFactura, setDetalleFactura] = useState(null)

  const load = useCallback(async () => {
    try {
      const f = await api.get('facturas')
      const c = await api.get('clientes')
      setFacturas(f.data)
      setClientes(c.data)
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) navigate('/login', { replace: true })
    }
  }, [navigate])

  useEffect(() => {
    load()
  }, [load])

  const filtered = useMemo(() => {
    if (!filtroCliente) return facturas
    return facturas.filter((f) => f.cliente.id === Number(filtroCliente))
  }, [facturas, filtroCliente])

  function formatFecha(iso) {
    return new Date(iso).toLocaleString('es-HN')
  }

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
        <h1 className="mb-0">Listado de Facturas</h1>
        <select
          className="form-select"
          style={{ maxWidth: '300px' }}
          value={filtroCliente}
          onChange={(e) => setFiltroCliente(e.target.value)}
        >
          <option value="">Todos los clientes</option>
          {clientes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nombre}
            </option>
          ))}
        </select>
      </div>

      <div className="table-responsive">
        <table className="table table-striped table-hover bg-white">
          <thead className="table-dark">
            <tr>
              <th>No.</th>
              <th>Cliente</th>
              <th>Tipo Venta</th>
              <th>Fecha</th>
              <th className="text-end">Subtotal</th>
              <th className="text-end">ISV</th>
              <th className="text-end">Total</th>
              <th className="text-center">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr>
                <td colSpan="8" className="text-center text-muted">
                  No hay facturas
                </td>
              </tr>
            )}
            {filtered.map((f) => (
              <tr key={f.id}>
                <td>{f.numero}</td>
                <td>{f.cliente.nombre}</td>
                <td>
                  <span className={`badge ${f.tipoVenta === 'Contado' ? 'bg-success' : 'bg-warning text-dark'}`}>
                    {f.tipoVenta}
                  </span>
                </td>
                <td>{formatFecha(f.fecha)}</td>
                <td className="text-end">{formatMoney(f.subtotal)}</td>
                <td className="text-end">{formatMoney(f.isv)}</td>
                <td className="text-end">{formatMoney(f.total)}</td>
                <td className="text-center">
                  <button
                    className="btn btn-sm btn-outline-primary"
                    onClick={() => setDetalleFactura(f)}
                    data-bs-toggle="modal"
                    data-bs-target="#detalleFacturaModal"
                  >
                    Ver detalle
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="modal fade" id="detalleFacturaModal" tabIndex="-1">
        <div className="modal-dialog modal-lg">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">
                Detalle de Factura {detalleFactura?.numero}
              </h5>
              <button type="button" className="btn-close" data-bs-dismiss="modal"></button>
            </div>
            {detalleFactura && (
              <div className="modal-body">
                <div className="row mb-3">
                  <div className="col-md-6">
                    <p className="mb-1">
                      <strong>Cliente:</strong> {detalleFactura.cliente.nombre}
                    </p>
                    <p className="mb-1">
                      <strong>RTN:</strong> {detalleFactura.cliente.rtn}
                    </p>
                  </div>
                  <div className="col-md-6">
                    <p className="mb-1">
                      <strong>Tipo venta:</strong> {detalleFactura.tipoVenta}
                    </p>
                    <p className="mb-1">
                      <strong>Fecha:</strong> {formatFecha(detalleFactura.fecha)}
                    </p>
                  </div>
                </div>
                <div className="table-responsive">
                  <table className="table table-sm table-bordered">
                    <thead className="table-light">
                      <tr>
                        <th>Producto</th>
                        <th className="text-center">Cantidad</th>
                        <th className="text-end">Precio</th>
                        <th className="text-end">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detalleFactura.detalle.map((d, i) => (
                        <tr key={i}>
                          <td>{d.productoNombre}</td>
                          <td className="text-center">{d.cantidad}</td>
                          <td className="text-end">{formatMoney(d.precioUnitario)}</td>
                          <td className="text-end">{formatMoney(d.subtotal)}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr>
                        <th colSpan="3" className="text-end">
                          Subtotal
                        </th>
                        <th className="text-end">{formatMoney(detalleFactura.subtotal)}</th>
                      </tr>
                      <tr>
                        <th colSpan="3" className="text-end">
                          ISV (15%)
                        </th>
                        <th className="text-end">{formatMoney(detalleFactura.isv)}</th>
                      </tr>
                      <tr className="table-primary">
                        <th colSpan="3" className="text-end">
                          Total
                        </th>
                        <th className="text-end">{formatMoney(detalleFactura.total)}</th>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            )}
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" data-bs-dismiss="modal">
                Cerrar
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ListarFacturas
