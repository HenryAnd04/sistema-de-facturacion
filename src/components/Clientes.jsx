import React, { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, ApiError } from '../services/api'
import { isEmpty } from '../utils/validators'

const emptyForm = { nombre: '', rtn: '', direccion: '' }

function Clientes() {
  const navigate = useNavigate()
  const [clientes, setClientes] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')

  const load = useCallback(async () => {
    try {
      const res = await api.get('clientes')
      setClientes(res.data)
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

  function openEdit(c) {
    setEditingId(c.id)
    setForm({ nombre: c.nombre, rtn: c.rtn, direccion: c.direccion })
    setErrors({})
    setMessage('')
  }

  function validate() {
    const errs = {}
    if (isEmpty(form.nombre)) errs.nombre = 'El nombre es obligatorio'
    if (isEmpty(form.rtn)) errs.rtn = 'El RTN es obligatorio'
    if (isEmpty(form.direccion)) errs.direccion = 'La dirección es obligatoria'
    return errs
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) {
      setErrors(errs)
      return
    }
    try {
      if (editingId) {
        await api.put('clientes', form, editingId)
        setMessage('Cliente actualizado correctamente')
      } else {
        await api.post('clientes', form)
        setMessage('Cliente creado correctamente')
      }
      setForm(emptyForm)
      setEditingId(null)
      setErrors({})
      await load()
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) navigate('/login', { replace: true })
      else setMessage('Error al guardar el cliente')
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('¿Desea eliminar este cliente?')) return
    try {
      await api.remove('clientes', id)
      setMessage('Cliente eliminado')
      await load()
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) navigate('/login', { replace: true })
    }
  }

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1 className="mb-0">CRUD de Clientes</h1>
        <button className="btn btn-primary" onClick={openCreate} data-bs-toggle="modal" data-bs-target="#clienteModal">
          Nuevo Cliente
        </button>
      </div>

      {message && <div className="alert alert-success py-2">{message}</div>}

      <div className="table-responsive">
        <table className="table table-striped table-hover bg-white">
          <thead className="table-dark">
            <tr>
              <th>#</th>
              <th>Nombre</th>
              <th>RTN</th>
              <th>Dirección</th>
              <th className="text-end">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {clientes.length === 0 && (
              <tr>
                <td colSpan="5" className="text-center text-muted">
                  No hay clientes registrados
                </td>
              </tr>
            )}
            {clientes.map((c) => (
              <tr key={c.id}>
                <td>{c.id}</td>
                <td>{c.nombre}</td>
                <td>{c.rtn}</td>
                <td>{c.direccion}</td>
                <td className="text-end">
                  <button
                    className="btn btn-sm btn-outline-primary me-1"
                    onClick={() => openEdit(c)}
                    data-bs-toggle="modal"
                    data-bs-target="#clienteModal"
                  >
                    Editar
                  </button>
                  <button className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(c.id)}>
                    Eliminar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="modal fade" id="clienteModal" tabIndex="-1">
        <div className="modal-dialog">
          <div className="modal-content">
            <form onSubmit={handleSubmit} noValidate>
              <div className="modal-header">
                <h5 className="modal-title">{editingId ? 'Editar Cliente' : 'Nuevo Cliente'}</h5>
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
                  <label className="form-label">RTN</label>
                  <input
                    type="text"
                    className={`form-control ${errors.rtn ? 'is-invalid' : ''}`}
                    value={form.rtn}
                    onChange={(e) => setForm({ ...form, rtn: e.target.value })}
                    maxLength="16"
                  />
                  {errors.rtn && <div className="invalid-feedback">{errors.rtn}</div>}
                </div>
                <div className="mb-3">
                  <label className="form-label">Dirección</label>
                  <input
                    type="text"
                    className={`form-control ${errors.direccion ? 'is-invalid' : ''}`}
                    value={form.direccion}
                    onChange={(e) => setForm({ ...form, direccion: e.target.value })}
                  />
                  {errors.direccion && <div className="invalid-feedback">{errors.direccion}</div>}
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" data-bs-dismiss="modal">
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingId ? 'Guardar cambios' : 'Crear cliente'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Clientes
