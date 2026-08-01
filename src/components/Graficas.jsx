import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import { api, ApiError } from '../services/api'
import { formatMoney } from '../utils/validators'

const COLORS = ['#198754', '#ffc107']

function Graficas() {
  const navigate = useNavigate()
  const [facturas, setFacturas] = useState([])

  const load = useCallback(async () => {
    try {
      const f = await api.get('facturas')
      setFacturas(f.data)
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) navigate('/login', { replace: true })
    }
  }, [navigate])

  useEffect(() => {
    load()
  }, [load])

  const data = useMemo(() => {
    const contado = facturas
      .filter((f) => f.tipoVenta === 'Contado')
      .reduce((acc, f) => acc + f.total, 0)
    const credito = facturas
      .filter((f) => f.tipoVenta === 'Crédito')
      .reduce((acc, f) => acc + f.total, 0)
    return [
      { name: 'Contado', value: contado },
      { name: 'Crédito', value: credito },
    ]
  }, [facturas])

  const isEmpty = data.every((d) => d.value === 0)

  return (
    <div>
      <h1 className="mb-4">Gráfica de Facturación</h1>
      <p className="text-muted">
        Comparativo de ventas <strong>Contado</strong> vs <strong>Crédito</strong>
      </p>

      {isEmpty ? (
        <div className="alert alert-info">Aún no hay facturas para graficar.</div>
      ) : (
        <div className="card">
          <div className="card-body">
            <ResponsiveContainer width="100%" height={400}>
              <PieChart>
                <Pie
                  data={data}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={80}
                  outerRadius={150}
                  paddingAngle={4}
                  label={({ name, value }) => `${name}: ${formatMoney(value)}`}
                >
                  {data.map((entry, i) => (
                    <Cell key={entry.name} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => formatMoney(value)} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  )
}

export default Graficas
