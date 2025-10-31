// src/pages/Cart.jsx
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../Config/SupabaseClient'
import { useAuth } from '../Context/AuthContext'
import '../Productos/Cart.css'

const Cart = () => {
  const [cartItems, setCartItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const { user } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (user) {
      fetchCart()
    }
  }, [user])

  const fetchCart = async () => {
    try {
      setLoading(true)
      
      // Obtener carrito del usuario
      const { data: cart, error: cartError } = await supabase
        .from('carts')
        .select('id')
        .eq('user_id', user.id)
        .single()

      if (cartError && cartError.code !== 'PGRST116') throw cartError

      if (!cart) {
        setCartItems([])
        setLoading(false)
        return
      }

      // Obtener items del carrito con información del producto
      const { data: items, error: itemsError } = await supabase
        .from('cart_items')
        .select(`
          id,
          quantity,
          products (
            id,
            name,
            price,
            image_url,
            stock
          )
        `)
        .eq('cart_id', cart.id)

      if (itemsError) throw itemsError

      setCartItems(items || [])
    } catch (err) {
      setError('Error al cargar el carrito')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const updateQuantity = async (itemId, newQuantity) => {
    if (newQuantity < 1) return

    try {
      const { error } = await supabase
        .from('cart_items')
        .update({ quantity: newQuantity })
        .eq('id', itemId)

      if (error) throw error

      setCartItems(items =>
        items.map(item =>
          item.id === itemId ? { ...item, quantity: newQuantity } : item
        )
      )
    } catch (err) {
      console.error('Error al actualizar cantidad:', err)
      alert('Error al actualizar la cantidad')
    }
  }

  const removeItem = async (itemId) => {
    try {
      const { error } = await supabase
        .from('cart_items')
        .delete()
        .eq('id', itemId)

      if (error) throw error

      setCartItems(items => items.filter(item => item.id !== itemId))
    } catch (err) {
      console.error('Error al eliminar item:', err)
      alert('Error al eliminar el producto')
    }
  }

  const calculateTotal = () => {
    return cartItems.reduce((total, item) => {
      return total + (item.products.price * item.quantity)
    }, 0).toFixed(2)
  }

  const handleCheckout = async () => {
    if (cartItems.length === 0) return

    try {
      // Obtener el carrito
      const { data: cart } = await supabase
        .from('carts')
        .select('id')
        .eq('user_id', user.id)
        .single()

      // Crear el pedido
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert({
          user_id: user.id,
          total: parseFloat(calculateTotal()),
          status: 'pending'
        })
        .select()
        .single()

      if (orderError) throw orderError

      // Crear los items del pedido
      const orderItems = cartItems.map(item => ({
        order_id: order.id,
        product_id: item.products.id,
        quantity: item.quantity,
        price: item.products.price
      }))

      const { error: itemsError } = await supabase
        .from('order_items')
        .insert(orderItems)

      if (itemsError) throw itemsError

      // Limpiar el carrito
      const { error: deleteError } = await supabase
        .from('cart_items')
        .delete()
        .eq('cart_id', cart.id)

      if (deleteError) throw deleteError

      alert('¡Pedido realizado con éxito!')
      navigate('/profile')
    } catch (err) {
      console.error('Error al procesar el pedido:', err)
      alert('Error al procesar el pedido')
    }
  }

  if (loading) {
    return <div className="loading-container">Cargando carrito...</div>
  }

  return (
    <div className="cart-container">
      <header className="cart-header">
        <button onClick={() => navigate('/')} className="btn-back">
          ← Volver a la tienda
        </button>
        <h1>🛒 Mi Carrito</h1>
      </header>

      <div className="cart-content">
        {error && <div className="error-message">{error}</div>}

        {cartItems.length === 0 ? (
          <div className="empty-cart">
            <p>Tu carrito está vacío</p>
            <button onClick={() => navigate('/')} className="btn btn-primary">
              Ir a comprar
            </button>
          </div>
        ) : (
          <>
            <div className="cart-items">
              {cartItems.map(item => (
                <div key={item.id} className="cart-item">
                  <img
                    src={item.products.image_url || 'https://via.placeholder.com/100'}
                    alt={item.products.name}
                    className="item-image"
                  />
                  <div className="item-details">
                    <h3>{item.products.name}</h3>
                    <p className="item-price">${item.products.price}</p>
                  </div>
                  <div className="item-controls">
                    <div className="quantity-controls">
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        disabled={item.quantity <= 1}
                        aria-label="Disminuir cantidad"
                      >
                        -
                      </button>
                      <span>{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        disabled={item.quantity >= item.products.stock}
                        aria-label="Aumentar cantidad"
                      >
                        +
                      </button>
                    </div>
                    <button
                      onClick={() => removeItem(item.id)}
                      className="btn-remove"
                      aria-label="Eliminar producto"
                    >
                      🗑️
                    </button>
                  </div>
                  <div className="item-subtotal">
                    ${(item.products.price * item.quantity).toFixed(2)}
                  </div>
                </div>
              ))}
            </div>

            <div className="cart-summary">
              <div className="summary-row">
                <span>Subtotal:</span>
                <span>${calculateTotal()}</span>
              </div>
              <div className="summary-row">
                <span>Envío:</span>
                <span>Gratis</span>
              </div>
              <div className="summary-row total">
                <span>Total:</span>
                <span>${calculateTotal()}</span>
              </div>
              <button
                onClick={handleCheckout}
                className="btn btn-checkout"
              >
                Proceder al pago
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default Cart