import React, { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api, ApiError } from '../services/api'
import { formatMoney } from '../utils/validators'

function Home() {
  const navigate = useNavigate()
  const [stats, setStats] = useState({ clientes: 0, productos: 0, facturas: 0, total: 0 })

  useEffect(() => {
    api
      .get('clientes')
      .then((c) => {
        const res = { clientes: c.data.length }
        return api.get('productos').then((p) => {
          res.productos = p.data.length
          return api.get('facturas').then((f) => {
            res.facturas = f.data.length
            res.total = f.data.reduce((acc, inv) => acc + inv.total, 0)
            setStats(res)
          })
        })
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) navigate('/login', { replace: true })
      })
  }, [navigate])

  const cards = [
    { label: 'Clientes', value: stats.clientes, to: '/clientes', color: 'bg-primary' },
    { label: 'Productos', value: stats.productos, to: '/productos', color: 'bg-success' },
    { label: 'Facturas', value: stats.facturas, to: '/listar-facturas', color: 'bg-warning' },
    { label: 'Ventas Totales', value: formatMoney(stats.total), to: '/graficas', color: 'bg-info' },
  ]

  return (
    <div>
      <h1 className="mb-4">Panel de Inicio</h1>
      <div className="row g-3">
        {cards.map((c) => (
          <div className="col-12 col-md-6 col-lg-3" key={c.label}>
            <Link to={c.to} className="text-decoration-none">
              <div className={`card text-white ${c.color}`}>
                <div className="card-body">
                  <h5 className="card-title">{c.label}</h5>
                  <h3 className="mb-0">{c.value}</h3>
                </div>
              </div>
            </Link>
          </div>
        ))}
      </div>
    </div>
  )
}

export default Home
