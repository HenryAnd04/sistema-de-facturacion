import React, { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, ApiError } from '../services/api'
import { isEmpty, onlyDigits, onlyNumbers, parseMoney, formatMoney } from '../utils/validators'

const emptyForm = { nombre: '', existencias: '', precio: '' }

function Productos() {
  const navigate = useNavigate()
  const [productos, setProductos] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')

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

  function openCreate() {
    setEditingId(null)
    setForm(emptyForm)
    setErrors({})
    setMessage('')
  }

  function openEdit(p) {
    setEditingId(p.id)
    setForm({ nombre: p.nombre, existencias: String(p.existencias), precio: String(p.precio) })
    setErrors({})
    setMessage('')
  }

  function validate() {
    const errs = {}
    if (isEmpty(form.nombre)) errs.nombre = 'El nombre es obligatorio'
    if (isEmpty(form.existencias)) errs.existencias = 'Las existencias son obligatorias'
    else if (parseInt(form.existencias, 10) < 0) errs.existencias = 'No puede ser negativo'
    if (isEmpty(form.precio)) errs.precio = 'El precio es obligatorio'
    else if (parseMoney(form.precio) < 0) errs.precio = 'No puede ser negativo'
    return errs
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) {
      setErrors(errs)
      return
    }
    const payload = {
      nombre: form.nombre.trim(),
      existencias: parseInt(form.existencias, 10),
      precio: parseMoney(form.precio),
    }
    try {
      if (editingId) {
        await api.put('productos', payload, editingId)
        setMessage('Producto actualizado correctamente')
      } else {
        await api.post('productos', payload)
        setMessage('Producto creado correctamente')
      }
      setForm(emptyForm)
      setEditingId(null)
      setErrors({})
      await load()
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) navigate('/login', { replace: true })
      else setMessage('Error al guardar el producto')
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('¿Desea eliminar este producto?')) return
    try {
      await api.remove('productos', id)
      setMessage('Producto eliminado')
      await load()
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) navigate('/login', { replace: true })
    }
  }

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1 className="mb-0">CRUD de Productos</h1>
        <button className="btn btn-primary" onClick={openCreate} data-bs-toggle="modal" data-bs-target="#productoModal">
          Nuevo Producto
        </button>
      </div>

      {message && <div className="alert alert-success py-2">{message}</div>}

      <div className="table-responsive">
        <table className="table table-striped table-hover bg-white">
          <thead className="table-dark">
            <tr>
              <th>#</th>
              <th>Nombre</th>
              <th className="text-center">Existencias</th>
              <th className="text-end">Precio</th>
              <th className="text-end">Acciones</th>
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
                <td className="text-end">
                  <button
                    className="btn btn-sm btn-outline-primary me-1"
                    onClick={() => openEdit(p)}
                    data-bs-toggle="modal"
                    data-bs-target="#productoModal"
                  >
                    Editar
                  </button>
                  <button className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(p.id)}>
                    Eliminar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="modal fade" id="productoModal" tabIndex="-1">
        <div className="modal-dialog">
          <div className="modal-content">
            <form onSubmit={handleSubmit} noValidate>
              <div className="modal-header">
                <h5 className="modal-title">{editingId ? 'Editar Producto' : 'Nuevo Producto'}</h5>
                <button type="button" className="btn-close" data-bs-dismiss="modal"></button>
              </div>
              <div className="modal-body">
                <div className="mb-3">
                  <label className="form-label">Nombre</label>
                  <input
                    type="text"
                    className={`form-control ${errors.nombre ? 'is-invalid' : ''}`}
                    value={form.nombre}
                    onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                  />
                  {errors.nombre && <div className="invalid-feedback">{errors.nombre}</div>}
                </div>
                <div className="mb-3">
                  <label className="form-label">Existencias</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    className={`form-control ${errors.existencias ? 'is-invalid' : ''}`}
                    value={form.existencias}
                    onChange={(e) => setForm({ ...form, existencias: onlyDigits(e.target.value) })}
                  />
                  {errors.existencias && <div className="invalid-feedback">{errors.existencias}</div>}
                </div>
                <div className="mb-3">
                  <label className="form-label">Precio</label>
                  <div className="input-group">
                    <span className="input-group-text">L</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      className={`form-control ${errors.precio ? 'is-invalid' : ''}`}
                      value={form.precio}
                      onChange={(e) => setForm({ ...form, precio: onlyNumbers(e.target.value) })}
                    />
                    {errors.precio && <div className="invalid-feedback">{errors.precio}</div>}
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" data-bs-dismiss="modal">
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingId ? 'Guardar cambios' : 'Crear producto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Productos
