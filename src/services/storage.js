const KEYS = {
  clientes: 'app_clientes',
  productos: 'app_productos',
  facturas: 'app_facturas',
}

export function getData(key) {
  try {
    return JSON.parse(localStorage.getItem(KEYS[key])) || []
  } catch {
    return []
  }
}

export function setData(key, value) {
  localStorage.setItem(KEYS[key], JSON.stringify(value))
}

export function seedIfEmpty() {
  if (localStorage.getItem(KEYS.productos) === null) {
    setData('productos', [
      { id: 1, nombre: 'Laptop HP', existencias: 10, precio: 12000.0 },
      { id: 2, nombre: 'Mouse USB', existencias: 25, precio: 250.0 },
      { id: 3, nombre: 'Teclado', existencias: 15, precio: 480.0 },
      { id: 4, nombre: 'Monitor 24"', existencias: 8, precio: 3600.0 },
    ])
  }
  if (localStorage.getItem(KEYS.clientes) === null) {
    setData('clientes', [
      { id: 1, nombre: 'Juan Perez', rtn: '0801-1990-12345', direccion: 'Tegucigalpa' },
      { id: 2, nombre: 'Maria Lopez', rtn: '0501-1985-67890', direccion: 'San Pedro Sula' },
    ])
  }
  if (localStorage.getItem(KEYS.facturas) === null) {
    setData('facturas', [])
  }
}
