// src/pages/AdminPanel.jsx
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../Config/SupabaseClient'
import { useAuth } from '../Context/AuthContext'
import '../Pages/AdminPanel.css'

const AdminPanel = () => {
  const [activeTab, setActiveTab] = useState('products')
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingItem, setEditingItem] = useState(null)
  const [message, setMessage] = useState('')
  const { user, signOut } = useAuth()
  const navigate = useNavigate()

  // Estados para formularios
  const [productForm, setProductForm] = useState({
    name: '',
    description: '',
    price: '',
    stock: '',
    category_id: '',
    image_url: '',
    is_active: true
  })

  const [categoryForm, setCategoryForm] = useState({
    name: '',
    description: ''
  })

  useEffect(() => {
    fetchCategories()
    fetchProducts()
  }, [])

  const fetchProducts = async () => {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('products')
        .select(`
          *,
          categories(name)
        `)
        .order('created_at', { ascending: false })

      if (error) throw error
      setProducts(data || [])
    } catch (err) {
      console.error('Error al cargar productos:', err)
      showMessage('Error al cargar productos', 'error')
    } finally {
      setLoading(false)
    }
  }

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

  const showMessage = (text, type = 'success') => {
    setMessage({ text, type })
    setTimeout(() => setMessage(''), 3000)
  }

  // CRUD de Productos
  const handleProductChange = (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setProductForm({
      ...productForm,
      [e.target.name]: value
    })
  }

  const handleProductSubmit = async (e) => {
    e.preventDefault()

    try {
      const productData = {
        ...productForm,
        price: parseFloat(productForm.price),
        stock: parseInt(productForm.stock)
      }

      if (editingItem) {
        // Actualizar
        const { error } = await supabase
          .from('products')
          .update(productData)
          .eq('id', editingItem.id)

        if (error) throw error
        showMessage('Producto actualizado correctamente')
      } else {
        // Crear
        const { error } = await supabase
          .from('products')
          .insert(productData)

        if (error) throw error
        showMessage('Producto creado correctamente')
      }

      resetProductForm()
      setShowModal(false)
      fetchProducts()
    } catch (err) {
      console.error('Error al guardar producto:', err)
      showMessage('Error al guardar el producto', 'error')
    }
  }

  const handleEditProduct = (product) => {
    setEditingItem(product)
    setProductForm({
      name: product.name,
      description: product.description || '',
      price: product.price,
      stock: product.stock,
      category_id: product.category_id,
      image_url: product.image_url || '',
      is_active: product.is_active
    })
    setShowModal(true)
  }

  const handleDeleteProduct = async (id) => {
    if (!confirm('¿Estás seguro de eliminar este producto?')) return

    try {
      const { error } = await supabase
        .from('products')
        .delete()
        .eq('id', id)

      if (error) throw error
      showMessage('Producto eliminado correctamente')
      fetchProducts()
    } catch (err) {
      console.error('Error al eliminar producto:', err)
      showMessage('Error al eliminar el producto', 'error')
    }
  }

  const toggleProductStatus = async (product) => {
    try {
      const { error } = await supabase
        .from('products')
        .update({ is_active: !product.is_active })
        .eq('id', product.id)

      if (error) throw error
      showMessage(`Producto ${!product.is_active ? 'activado' : 'desactivado'}`)
      fetchProducts()
    } catch (err) {
      console.error('Error al cambiar estado:', err)
      showMessage('Error al cambiar el estado', 'error')
    }
  }

  const resetProductForm = () => {
    setProductForm({
      name: '',
      description: '',
      price: '',
      stock: '',
      category_id: '',
      image_url: '',
      is_active: true
    })
    setEditingItem(null)
  }

  // CRUD de Categorías
  const handleCategoryChange = (e) => {
    setCategoryForm({
      ...categoryForm,
      [e.target.name]: e.target.value
    })
  }

  const handleCategorySubmit = async (e) => {
    e.preventDefault()

    try {
      if (editingItem) {
        const { error } = await supabase
          .from('categories')
          .update(categoryForm)
          .eq('id', editingItem.id)

        if (error) throw error
        showMessage('Categoría actualizada correctamente')
      } else {
        const { error } = await supabase
          .from('categories')
          .insert(categoryForm)

        if (error) throw error
        showMessage('Categoría creada correctamente')
      }

      resetCategoryForm()
      setShowModal(false)
      fetchCategories()
    } catch (err) {
      console.error('Error al guardar categoría:', err)
      showMessage('Error al guardar la categoría', 'error')
    }
  }

  const handleEditCategory = (category) => {
    setEditingItem(category)
    setCategoryForm({
      name: category.name,
      description: category.description || ''
    })
    setShowModal(true)
  }

  const handleDeleteCategory = async (id) => {
    if (!confirm('¿Estás seguro de eliminar esta categoría?')) return

    try {
      const { error } = await supabase
        .from('categories')
        .delete()
        .eq('id', id)

      if (error) throw error
      showMessage('Categoría eliminada correctamente')
      fetchCategories()
    } catch (err) {
      console.error('Error al eliminar categoría:', err)
      showMessage('Error al eliminar la categoría', 'error')
    }
  }

  const resetCategoryForm = () => {
    setCategoryForm({
      name: '',
      description: ''
    })
    setEditingItem(null)
  }

  const handleCloseModal = () => {
    setShowModal(false)
    resetProductForm()
    resetCategoryForm()
  }

  const handleLogout = async () => {
    await signOut()
    navigate('/login')
  }

  return (
    <div className="admin-container">
      <header className="admin-header">
        <div className="header-content">
          <h1>⚙️ Panel de Administración</h1>
          <div className="header-actions">
            <button onClick={() => navigate('/')} className="btn btn-secondary">
              🏠 Ir a la tienda
            </button>
            <button onClick={handleLogout} className="btn btn-logout">
              Salir
            </button>
          </div>
        </div>
      </header>

      {message && (
        <div className={`admin-message ${message.type}`}>
          {message.text}
        </div>
      )}

      <div className="admin-content">
        <div className="admin-tabs">
          <button
            className={activeTab === 'products' ? 'active' : ''}
            onClick={() => setActiveTab('products')}
          >
            📦 Productos
          </button>
          <button
            className={activeTab === 'categories' ? 'active' : ''}
            onClick={() => setActiveTab('categories')}
          >
            🏷️ Categorías
          </button>
        </div>

        {activeTab === 'products' && (
          <div className="products-section">
            <div className="section-header">
              <h2>Gestión de Productos</h2>
              <button
                onClick={() => {
                  resetProductForm()
                  setShowModal(true)
                }}
                className="btn btn-primary"
              >
                + Nuevo Producto
              </button>
            </div>

            {loading ? (
              <div className="loading">Cargando productos...</div>
            ) : (
              <div className="admin-table">
                <table>
                  <thead>
                    <tr>
                      <th>Imagen</th>
                      <th>Nombre</th>
                      <th>Categoría</th>
                      <th>Precio</th>
                      <th>Stock</th>
                      <th>Estado</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map(product => (
                      <tr key={product.id}>
                        <td>
                          <img
                            src={product.image_url || 'https://via.placeholder.com/50'}
                            alt={product.name}
                            className="table-image"
                          />
                        </td>
                        <td>{product.name}</td>
                        <td>{product.categories?.name || 'Sin categoría'}</td>
                        <td>${product.price}</td>
                        <td>
                          <span className={product.stock < 5 ? 'low-stock' : ''}>
                            {product.stock}
                          </span>
                        </td>
                        <td>
                          <button
                            onClick={() => toggleProductStatus(product)}
                            className={`status-toggle ${product.is_active ? 'active' : 'inactive'}`}
                          >
                            {product.is_active ? '✓ Activo' : '✗ Inactivo'}
                          </button>
                        </td>
                        <td>
                          <div className="action-buttons">
                            <button
                              onClick={() => handleEditProduct(product)}
                              className="btn-edit"
                              title="Editar"
                            >
                              ✏️
                            </button>
                            <button
                              onClick={() => handleDeleteProduct(product.id)}
                              className="btn-delete"
                              title="Eliminar"
                            >
                              🗑️
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === 'categories' && (
          <div className="categories-section">
            <div className="section-header">
              <h2>Gestión de Categorías</h2>
              <button
                onClick={() => {
                  resetCategoryForm()
                  setShowModal(true)
                }}
                className="btn btn-primary"
              >
                + Nueva Categoría
              </button>
            </div>

            <div className="categories-grid">
              {categories.map(category => (
                <div key={category.id} className="category-card">
                  <h3>{category.name}</h3>
                  <p>{category.description || 'Sin descripción'}</p>
                  <div className="card-actions">
                    <button
                      onClick={() => handleEditCategory(category)}
                      className="btn-edit"
                    >
                      ✏️ Editar
                    </button>
                    <button
                      onClick={() => handleDeleteCategory(category.id)}
                      className="btn-delete"
                    >
                      🗑️ Eliminar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Modal para crear/editar */}
      {showModal && (
        <div className="modal-overlay" onClick={handleCloseModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>
                {editingItem ? 'Editar' : 'Crear'} {activeTab === 'products' ? 'Producto' : 'Categoría'}
              </h2>
              <button onClick={handleCloseModal} className="btn-close">×</button>
            </div>

            {activeTab === 'products' ? (
              <form onSubmit={handleProductSubmit} className="modal-form">
                <div className="form-group">
                  <label htmlFor="name">Nombre del producto *</label>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    value={productForm.name}
                    onChange={handleProductChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="description">Descripción</label>
                  <textarea
                    id="description"
                    name="description"
                    value={productForm.description}
                    onChange={handleProductChange}
                    rows="3"
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="price">Precio *</label>
                    <input
                      id="price"
                      name="price"
                      type="number"
                      step="0.01"
                      value={productForm.price}
                      onChange={handleProductChange}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="stock">Stock *</label>
                    <input
                      id="stock"
                      name="stock"
                      type="number"
                      value={productForm.stock}
                      onChange={handleProductChange}
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="category_id">Categoría *</label>
                  <select
                    id="category_id"
                    name="category_id"
                    value={productForm.category_id}
                    onChange={handleProductChange}
                    required
                  >
                    <option value="">Selecciona una categoría</option>
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="image_url">URL de la imagen</label>
                  <input
                    id="image_url"
                    name="image_url"
                    type="url"
                    value={productForm.image_url}
                    onChange={handleProductChange}
                    placeholder="https://ejemplo.com/imagen.jpg"
                  />
                </div>

                <div className="form-group checkbox-group">
                  <label>
                    <input
                      type="checkbox"
                      name="is_active"
                      checked={productForm.is_active}
                      onChange={handleProductChange}
                    />
                    Producto activo
                  </label>
                </div>

                <div className="modal-actions">
                  <button type="button" onClick={handleCloseModal} className="btn btn-secondary">
                    Cancelar
                  </button>
                  <button type="submit" className="btn btn-primary">
                    {editingItem ? 'Actualizar' : 'Crear'}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleCategorySubmit} className="modal-form">
                <div className="form-group">
                  <label htmlFor="cat-name">Nombre de la categoría *</label>
                  <input
                    id="cat-name"
                    name="name"
                    type="text"
                    value={categoryForm.name}
                    onChange={handleCategoryChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="cat-description">Descripción</label>
                  <textarea
                    id="cat-description"
                    name="description"
                    value={categoryForm.description}
                    onChange={handleCategoryChange}
                    rows="3"
                  />
                </div>

                <div className="modal-actions">
                  <button type="button" onClick={handleCloseModal} className="btn btn-secondary">
                    Cancelar
                  </button>
                  <button type="submit" className="btn btn-primary">
                    {editingItem ? 'Actualizar' : 'Crear'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminPanel