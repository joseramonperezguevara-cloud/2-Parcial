// src/pages/Profile.jsx
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../Config/SupabaseClient'
import { useAuth } from '../Context/AuthContext'
import './Profile.css'

const Profile = () => {
  const [profile, setProfile] = useState({
    full_name: '',
    phone: '',
    address: ''
  })
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [activeTab, setActiveTab] = useState('info')
  const [message, setMessage] = useState('')
  const { user, signOut } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (user) {
      fetchProfile()
      fetchOrders()
    }
  }, [user])

  const fetchProfile = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()

      if (error && error.code !== 'PGRST116') throw error

      if (data) {
        setProfile(data)
      } else {
        // Crear perfil si no existe
        setProfile({
          full_name: user.user_metadata?.full_name || '',
          phone: user.user_metadata?.phone || '',
          address: ''
        })
      }
    } catch (err) {
      console.error('Error al cargar perfil:', err)
    } finally {
      setLoading(false)
    }
  }

  const fetchOrders = async () => {
    try {
      const { data, error } = await supabase
        .from('orders')
        .select(`
          id,
          total,
          status,
          created_at,
          order_items (
            quantity,
            price,
            products (
              name,
              image_url
            )
          )
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (error) throw error
      setOrders(data || [])
    } catch (err) {
      console.error('Error al cargar pedidos:', err)
    }
  }

  const handleChange = (e) => {
    setProfile({
      ...profile,
      [e.target.name]: e.target.value
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setMessage('')

    try {
      const { error } = await supabase
        .from('profiles')
        .upsert({
          id: user.id,
          ...profile
        })

      if (error) throw error

      setMessage('✅ Perfil actualizado correctamente')
      setTimeout(() => setMessage(''), 3000)
    } catch (err) {
      console.error('Error al guardar perfil:', err)
      setMessage('❌ Error al actualizar el perfil')
    } finally {
      setSaving(false)
    }
  }

  const handleLogout = async () => {
    await signOut()
    navigate('/login')
  }

  const getStatusBadge = (status) => {
    const statusMap = {
      pending: { text: 'Pendiente', class: 'status-pending' },
      processing: { text: 'Procesando', class: 'status-processing' },
      shipped: { text: 'Enviado', class: 'status-shipped' },
      delivered: { text: 'Entregado', class: 'status-delivered' },
      cancelled: { text: 'Cancelado', class: 'status-cancelled' }
    }
    const statusInfo = statusMap[status] || statusMap.pending
    return <span className={`status-badge ${statusInfo.class}`}>{statusInfo.text}</span>
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('es-MX', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  if (loading) {
    return <div className="loading-container">Cargando perfil...</div>
  }

  return (
    <div className="profile-container">
      <header className="profile-header">
        <button onClick={() => navigate('/')} className="btn-back">
          ← Volver a la tienda
        </button>
        <h1>👤 Mi Perfil</h1>
      </header>

      <div className="profile-content">
        <div className="profile-sidebar">
          <div className="user-info-card">
            <div className="avatar">
              {(profile.full_name || user.email)[0].toUpperCase()}
            </div>
            <h3>{profile.full_name || 'Usuario'}</h3>
            <p>{user.email}</p>
          </div>

          <nav className="profile-nav">
            <button
              className={activeTab === 'info' ? 'active' : ''}
              onClick={() => setActiveTab('info')}
            >
              📋 Información Personal
            </button>
            <button
              className={activeTab === 'orders' ? 'active' : ''}
              onClick={() => setActiveTab('orders')}
            >
              📦 Mis Pedidos ({orders.length})
            </button>
            <button
              className="logout-btn"
              onClick={handleLogout}
            >
              🚪 Cerrar Sesión
            </button>
          </nav>
        </div>

        <div className="profile-main">
          {activeTab === 'info' && (
            <div className="info-section">
              <h2>Información Personal</h2>
              
              {message && (
                <div className={`message ${message.includes('✅') ? 'success' : 'error'}`}>
                  {message}
                </div>
              )}

              <form onSubmit={handleSubmit} className="profile-form">
                <div className="form-group">
                  <label htmlFor="full_name">Nombre Completo</label>
                  <input
                    id="full_name"
                    name="full_name"
                    type="text"
                    value={profile.full_name}
                    onChange={handleChange}
                    placeholder="Juan Pérez"
                    disabled={saving}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="email">Correo Electrónico</label>
                  <input
                    id="email"
                    type="email"
                    value={user.email}
                    disabled
                    className="disabled-input"
                  />
                  <small>No puedes cambiar tu correo electrónico</small>
                </div>

                <div className="form-group">
                  <label htmlFor="phone">Teléfono</label>
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    value={profile.phone}
                    onChange={handleChange}
                    placeholder="+52 123 456 7890"
                    disabled={saving}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="address">Dirección de Envío</label>
                  <textarea
                    id="address"
                    name="address"
                    value={profile.address}
                    onChange={handleChange}
                    placeholder="Calle, número, colonia, ciudad, estado, CP"
                    rows="3"
                    disabled={saving}
                  />
                </div>

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={saving}
                >
                  {saving ? 'Guardando...' : 'Guardar Cambios'}
                </button>
              </form>
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="orders-section">
              <h2>Historial de Pedidos</h2>

              {orders.length === 0 ? (
                <div className="empty-orders">
                  <p>No tienes pedidos aún</p>
                  <button onClick={() => navigate('/')} className="btn btn-primary">
                    Ir a comprar
                  </button>
                </div>
              ) : (
                <div className="orders-list">
                  {orders.map(order => (
                    <div key={order.id} className="order-card">
                      <div className="order-header">
                        <div>
                          <h3>Pedido #{order.id.slice(0, 8)}</h3>
                          <p className="order-date">{formatDate(order.created_at)}</p>
                        </div>
                        {getStatusBadge(order.status)}
                      </div>

                      <div className="order-items">
                        {order.order_items.map((item, index) => (
                          <div key={index} className="order-item">
                            <img
                              src={item.products.image_url || 'https://via.placeholder.com/60'}
                              alt={item.products.name}
                            />
                            <div className="item-info">
                              <p className="item-name">{item.products.name}</p>
                              <p className="item-details">
                                Cantidad: {item.quantity} × ${item.price}
                              </p>
                            </div>
                            <div className="item-total">
                              ${(item.quantity * item.price).toFixed(2)}
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="order-footer">
                        <span className="order-total">Total: ${order.total}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Profile