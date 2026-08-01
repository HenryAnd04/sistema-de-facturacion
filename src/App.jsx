import React, { useEffect } from 'react'
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { isAuthenticated } from './services/auth'
import { seedIfEmpty } from './services/storage'
import Login from './components/Login'
import Layout from './components/Layout'
import Home from './components/Home'
import Clientes from './components/Clientes'
import Productos from './components/Productos'
import Facturacion from './components/Facturacion'
import ListarProductos from './components/ListarProductos'
import ListarFacturas from './components/ListarFacturas'
import Graficas from './components/Graficas'

function ProtectedRoute({ children }) {
  if (!isAuthenticated()) {
    return <Navigate to="/login" replace />
  }
  return children
}

function App() {
  useEffect(() => {
    seedIfEmpty()
  }, [])

  return (
    <HashRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Home />} />
          <Route path="clientes" element={<Clientes />} />
          <Route path="productos" element={<Productos />} />
          <Route path="facturacion" element={<Facturacion />} />
          <Route path="listar-productos" element={<ListarProductos />} />
          <Route path="listar-facturas" element={<ListarFacturas />} />
          <Route path="graficas" element={<Graficas />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  )
}

export default App
