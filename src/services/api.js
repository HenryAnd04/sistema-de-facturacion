import { getData, setData } from './storage'
import { getToken, isAuthenticated } from './auth'

export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

function nextId(items) {
  return items.length ? Math.max(...items.map((i) => i.id)) + 1 : 1
}

function handle(method, path, body, id) {
  const [resource, pathId] = path.split('/').filter(Boolean)
  const items = getData(resource)
  const targetId = id != null ? id : pathId != null ? Number(pathId) : null

  switch (method) {
    case 'GET':
      if (targetId != null) return items.find((i) => i.id === Number(targetId))
      return items
    case 'POST':
      if (resource === 'facturas') {
        return createInvoice(body)
      }
      if (Array.isArray(body)) {
        setData(resource, body)
        return body
      }
      return saveItem(resource, body)
    case 'PUT':
      return saveItem(resource, body, Number(targetId))
    case 'DELETE': {
      const filtered = items.filter((i) => i.id !== Number(id))
      setData(resource, filtered)
      return { deleted: Number(id) }
    }
    default:
      throw new ApiError(400, 'Método no soportado')
  }
}

function saveItem(resource, body, id = null) {
  const items = getData(resource)
  let saved
  if (id) {
    saved = items.map((i) => (i.id === id ? { ...body, id } : i))
    setData(resource, saved)
    return { ...body, id }
  }
  const item = { ...body, id: nextId(items) }
  setData(resource, [...items, item])
  return item
}

function createInvoice(invoice) {
  const productos = getData('productos')
  const stockErrors = []

  for (const line of invoice.detalle) {
    const prod = productos.find((p) => p.id === line.productoId)
    if (!prod) {
      stockErrors.push(`Producto "${line.productoNombre}" no existe`)
      continue
    }
    if (prod.existencias < line.cantidad) {
      stockErrors.push(
        `Producto "${prod.nombre}" no tiene suficientes existencias. Existencia actual: ${prod.existencias}`,
      )
    }
  }

  if (stockErrors.length) {
    throw new ApiError(409, stockErrors)
  }

  const updated = productos.map((p) => {
    const line = invoice.detalle.find((l) => l.productoId === p.id)
    return line ? { ...p, existencias: p.existencias - line.cantidad } : p
  })
  setData('productos', updated)

  const facturas = getData('facturas')
  const factura = { ...invoice, id: nextId(facturas) }
  setData('facturas', [...facturas, factura])
  return factura
}

async function apiRequest(method, path, body = null, id = null) {
  const token = getToken()

  // El token se envía en el header Authorization de cada petición.
  const headers = { 'Content-Type': 'application/json' }
  if (token) headers['Authorization'] = `Bearer ${token}`

  // Simula latencia de red y validación de autenticación en el "servidor".
  await new Promise((r) => setTimeout(r, 120))

  if (!isAuthenticated()) {
    throw new ApiError(401, 'No autorizado: token inválido o expirado')
  }

  const response = handle(method, path, body, id)
  return { ok: true, headers, data: response }
}

export const api = {
  get: (path) => apiRequest('GET', path),
  post: (path, body) => apiRequest('POST', path, body),
  put: (path, body, id) => apiRequest('PUT', path, body, id),
  remove: (path, id) => apiRequest('DELETE', path, null, id),
}
