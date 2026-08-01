import React, { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, ApiError } from '../services/api'
import { formatMoney } from '../utils/validators'

function ListarProductos() {
  const navigate = useNavigate()
  const [productos, setProductos] = useState([])

  const load = useCallback(async () => {
    try {
      const res = await api.get('productos')
      setProductos(res.data)
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) navigate('/login', { replace: true })
    }
  }, [navigate])

  useEffect(() => {
    load()
  }, [load])

  return (
    <div>
      <h1 className="mb-4">Listado de Productos</h1>
      <div className="table-responsive">
        <table className="table table-striped table-hover bg-white">
          <thead className="table-dark">
            <tr>
              <th>#</th>
              <th>Nombre</th>
              <th className="text-center">Existencias</th>
              <th className="text-end">Precio</th>
              <th className="text-end">Valor en Inventario</th>
            </tr>
          </thead>
          <tbody>
            {productos.length === 0 && (
              <tr>
                <td colSpan="5" className="text-center text-muted">
                  No hay productos registrados
                </td>
              </tr>
            )}
            {productos.map((p) => (
              <tr key={p.id}>
                <td>{p.id}</td>
                <td>{p.nombre}</td>
                <td className="text-center">{p.existencias}</td>
                <td className="text-end">{formatMoney(p.precio)}</td>
                <td className="text-end">{formatMoney(p.existencias * p.precio)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default ListarProductos
