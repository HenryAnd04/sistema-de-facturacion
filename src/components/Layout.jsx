import React, { useEffect, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { logout, getUser, isAuthenticated } from '../services/auth'

function Layout() {
  const navigate = useNavigate()
  const [user, setUser] = useState(getUser())

  useEffect(() => {
    if (!isAuthenticated()) {
      navigate('/login', { replace: true })
    }
  }, [navigate])

  function handleLogout() {
    logout()
    setUser(null)
    navigate('/login', { replace: true })
  }

  return (
    <div>
      <nav className="navbar navbar-expand-lg navbar-dark bg-primary mb-4">
        <div className="container">
          <NavLink className="navbar-brand" to="/">
            FacturaApp
          </NavLink>
          <button
            className="navbar-toggler"
            type="button"
            data-bs-toggle="collapse"
            data-bs-target="#mainMenu"
          >
            <span className="navbar-toggler-icon"></span>
          </button>
          <div className="collapse navbar-collapse" id="mainMenu">
            <ul className="navbar-nav me-auto">
              <li className="nav-item">
                <NavLink className="nav-link" to="/clientes">
                  Clientes
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink className="nav-link" to="/productos">
                  Productos
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink className="nav-link" to="/facturacion">
                  Facturación
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink className="nav-link" to="/listar-productos">
                  Listar Productos
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink className="nav-link" to="/listar-facturas">
                  Listar Facturas
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink className="nav-link" to="/graficas">
                  Gráficas
                </NavLink>
              </li>
            </ul>
            <ul className="navbar-nav">
              <li className="nav-item d-flex align-items-center text-white me-3">
                {user ? `Hola, ${user.name}` : ''}
              </li>
              <li className="nav-item">
                <button className="btn btn-outline-light btn-sm" onClick={handleLogout}>
                  Cerrar sesión
                </button>
              </li>
            </ul>
          </div>
        </div>
      </nav>
      <main className="container pb-5">
        <Outlet />
      </main>
    </div>
  )
}

export default Layout
