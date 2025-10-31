// src/pages/Home.jsx
import { useState, useEffect } from 'react'
import { supabase } from '../Config/SupabaseClient'
import { useAuth } from '../Context/AuthContext'
import { useNavigate } from 'react-router-dom'
import './Home.css'

const Home = () => {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const { user, role, signOut } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    fetchCategories()
    fetchProducts()
  }, [selectedCategory])

  const fetchCategories = async () => {
    try {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('name')

      if (error) throw error
      setCategories(data || [])
    } catch (err) {
      console.error('Error al cargar categorías:', err)
    }
  }

  const fetchProducts = async () => {
    try {
      setLoading(true)
      let query = supabase
        .from('products')
        .select(`
          *,
          categories(name)
        `)
        .eq('is_active', true)
        .order('created_at', { ascending: false })

      if (selectedCategory !== 'all') {
        query = query.eq('category_id', selectedCategory)
      }

      const { data, error } = await query

      if (error) throw error
      setProducts(data || [])
    } catch (err) {
      setError('Error al cargar los productos')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = async () => {
    await signOut()
    navigate('/login')
  }

  const addToCart = async (productId) => {
    if (!user) {
      navigate('/login')
      return
    }

    try {
      // Obtener o crear carrito del usuario
      let { data: cart, error: cartError } = await supabase
        .from('carts')
        .select('id')
        .eq('user_id', user.id)
        .single()

      if (cartError && cartError.code !== 'PGRST116') {
        throw cartError
      }

      if (!cart) {
        const { data: newCart, error: createError } = await supabase
          .from('carts')
          .insert({ user_id: user.id })
          .select()
          .single()

        if (createError) throw createError
        cart = newCart
      }

      // Verificar si el producto ya está en el carrito
      const { data: existingItem } = await supabase
        .from('cart_items')
        .select('*')
        .eq('cart_id', cart.id)
        .eq('product_id', productId)
        .single()

      if (existingItem) {
        // Actualizar cantidad
        const { error: updateError } = await supabase
          .from('cart_items')
          .update({ quantity: existingItem.quantity + 1 })
          .eq('id', existingItem.id)

        if (updateError) throw updateError
      } else {
        // Agregar nuevo item
        const { error: insertError } = await supabase
          .from('cart_items')
          .insert({
            cart_id: cart.id,
            product_id: productId,
            quantity: 1
          })

        if (insertError) throw insertError
      }

      alert('¡Producto agregado al carrito!')
    } catch (err) {
      console.error('Error al agregar al carrito:', err)
      alert('Error al agregar el producto al carrito')
    }
  }

  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.description?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="home-container">
      <header className="header">
        <div className="header-content">
          <h1>🎮 GameStore</h1>
          <div className="header-actions">
            {user ? (
              <>
                <span className="user-name">Hola, {user.user_metadata?.full_name || user.email}</span>
                <button onClick={() => navigate('/cart')} className="btn btn-cart">
                  🛒 Carrito
                </button>
                <button onClick={() => navigate('/profile')} className="btn btn-secondary">
                  👤 Perfil
                </button>
                {role === 'admin' && (
                  <button onClick={() => navigate('/admin')} className="btn btn-admin">
                    ⚙️ Admin
                  </button>
                )}
                <button onClick={handleLogout} className="btn btn-logout">
                  Salir
                </button>
              </>
            ) : (
              <>
                <button onClick={() => navigate('/login')} className="btn btn-primary">
                  Iniciar Sesión
                </button>
                <button onClick={() => navigate('/register')} className="btn btn-secondary">
                  Registrarse
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="main-content">
        <div className="filters-section">
          <div className="search-bar">
            <input
              type="text"
              placeholder="Buscar videojuegos..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              aria-label="Buscar productos"
            />
          </div>

          <div className="category-filters">
            <button
              className={selectedCategory === 'all' ? 'active' : ''}
              onClick={() => setSelectedCategory('all')}
            >
              Todos
            </button>
            {categories.map(category => (
              <button
                key={category.id}
                className={selectedCategory === category.id ? 'active' : ''}
                onClick={() => setSelectedCategory(category.id)}
              >
                {category.name}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="loading">Cargando productos...</div>
        ) : error ? (
          <div className="error-message">{error}</div>
        ) : filteredProducts.length === 0 ? (
          <div className="empty-state">
            <p>No se encontraron productos</p>
          </div>
        ) : (
          <div className="products-grid">
            {filteredProducts.map(product => (
              <div key={product.id} className="product-card">
                <div className="product-image">
                  <img 
                    src={product.image_url || 'https://via.placeholder.com/300x400?text=Videojuego'} 
                    alt={product.name}
                  />
                  {product.stock < 5 && product.stock > 0 && (
                    <span className="badge badge-warning">¡Últimas unidades!</span>
                  )}
                  {product.stock === 0 && (
                    <span className="badge badge-danger">Agotado</span>
                  )}
                </div>
                <div className="product-info">
                  <h3>{product.name}</h3>
                  <p className="product-category">
                    {product.categories?.name || 'Sin categoría'}
                  </p>
                  <p className="product-description">
                    {product.description?.substring(0, 100)}
                    {product.description?.length > 100 ? '...' : ''}
                  </p>
                  <div className="product-footer">
                    <span className="product-price">${product.price}</span>
                    <button
                      onClick={() => addToCart(product.id)}
                      disabled={product.stock === 0}
                      className="btn btn-add-cart"
                    >
                      {product.stock === 0 ? 'Agotado' : 'Agregar'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

export default Home