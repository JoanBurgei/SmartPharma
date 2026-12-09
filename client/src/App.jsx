import { useEffect, useState } from 'react'
import './App.css'
import Customers from '../components/customers'
import Reports from '../components/reports'

function App() {
  const [activePage, setActivePage] = useState('Dashboard')
  const [searchTerm, setSearchTerm] = useState('')
  const [medicines, setMedicines] = useState([])
  const [sales, setSales] = useState([])
  const [salesLoading, setSalesLoading] = useState(false)
  const [salesError, setSalesError] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [stockForm, setStockForm] = useState({
    medicine: '',
    batch_number: '',
    quantity_received: '',
    purchase_price: '',
    expiry_date: '',
  })
  const [stockMessage, setStockMessage] = useState('')
  const [stockError, setStockError] = useState('')
  const [savingStock, setSavingStock] = useState(false)
  const [selectedMedicine, setSelectedMedicine] = useState('')
  const [saleQuantity, setSaleQuantity] = useState(1)
  const [saleCart, setSaleCart] = useState([])
  const [saleMessage, setSaleMessage] = useState('')
  const [saleError, setSaleError] = useState('')
  const [savingSale, setSavingSale] = useState(false)

  // Fetch medicines from Django
  useEffect(() => {
    fetch('/api/medicines/')
      .then((response) => {
        if (!response.ok) {
          throw new Error('Failed to load medicines')
        }
        return response.json()
      })
      .then((data) => {
        setMedicines(Array.isArray(data) ? data : data.results || [])
        setLoading(false)
      })
      .catch((err) => {
        setError(err.message)
        setLoading(false)
      })
  }, [])
  useEffect(() => {
    if (activePage === 'Sales') {
      fetchSales()
    }
  }, [activePage])

  const fetchSales = async () => {
    setSalesLoading(true)
    setSalesError('')

    try {
      const response = await fetch('/api/sales/')

      if (!response.ok) {
        throw new Error('Failed to load sales history.')
      }

      const data = await response.json()

      setSales(Array.isArray(data) ? data : data.results || [])
    } catch (error) {
      setSalesError(error.message)
    } finally {
      setSalesLoading(false)
    }
  }

  const handleStockSubmit = async (e) => {
    e.preventDefault()

    setStockMessage('')
    setStockError('')
    setSavingStock(true)

    try {
      const response = await fetch('/api/stock-receipts/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...stockForm,
          quantity_received: Number(stockForm.quantity_received),
          purchase_price: Number(stockForm.purchase_price),
        }),
      })
      const data = await response.json()

      if (!response.ok) {
        throw new Error(JSON.stringify(data))
      }

      setStockMessage('Stock received successfully!')

      setStockForm({
        medicine: '',
        batch_number: '',
        quantity_received: '',
        purchase_price: '',
        expiry_date: '',
      })

      const medicinesResponse = await fetch('/api/medicines/')
      const medicinesData = await medicinesResponse.json()

      setMedicines(
        Array.isArray(medicinesData)
          ? medicinesData
          : medicinesData.results || []
      )

    } catch (err) {
      setStockError(err.message)
    } finally {
      setSavingStock(false)
    }
  }

  // Add medicine to sale cart
  const handleAddToCart = () => {
    const medicine = medicines.find(
      (item) => item.id === Number(selectedMedicine)
    )

    const quantity = Number(saleQuantity)

    if (!medicine) {
      setSaleError('Please select a medicine.')
      return
    }

    if (quantity < 1 || !Number.isInteger(quantity)) {
      setSaleError('Enter a valid quantity.')
      return
    }

    const existingItem = saleCart.find(
      (item) => item.medicine === medicine.id
    )

    const newQuantity = existingItem
      ? existingItem.quantity + quantity
      : quantity

    if (newQuantity > Number(medicine.quantity)) {
      setSaleError(`Only ${medicine.quantity} units are available.`)
      return
    }

    setSaleError('')

    setSaleCart((currentCart) => {
      const existing = currentCart.find(
        (item) => item.medicine === medicine.id
      )

      if (existing) {
        return currentCart.map((item) =>
          item.medicine === medicine.id
            ? { ...item, quantity: newQuantity }
            : item
        )
      }

      return [
        ...currentCart,
        {
          medicine: medicine.id,
          name: medicine.name,
          selling_price: Number(medicine.selling_price),
          quantity,
        },
      ]
    })

    setSelectedMedicine('')
    setSaleQuantity(1)
  }

  // Submit cash sale to Django
  const handleSaleSubmit = async (e) => {
    e.preventDefault()

    setSaleMessage('')
    setSaleError('')

    if (saleCart.length === 0) {
      setSaleError('Add at least one medicine to the sale.')
      return
    }

    setSavingSale(true)

    try {
      const response = await fetch('/api/sales/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          payment_method: 'CASH',
          items: saleCart.map((item) => ({
            medicine: item.medicine,
            quantity: item.quantity,
          })),
        }),
      })

      const data = await response.json()
      if (!response.ok) {
        throw new Error(JSON.stringify(data))
      }

      const totalAmount = Number(data.total_amount)
      setSaleMessage(
        `Sale #${data.id} completed successfully! Total: KSh ${totalAmount.toFixed(2)}`
      )
      setSaleCart([])
      await fetchSales()

      const medicinesResponse = await fetch('/api/medicines/')
      const medicinesData = await medicinesResponse.json()
      setMedicines(
        Array.isArray(medicinesData)
          ? medicinesData
          : medicinesData.results || []
      )
    } catch (err) {
      setSaleError(err.message)
    } finally {
      setSavingSale(false)
    }
  }
  // Calculate sale total
  const saleTotal = saleCart.reduce(
    (total, item) => total + item.selling_price * item.quantity,
    0
  )
  // Calculate dashboard statistics
  const totalMedicines = medicines.length

  const filteredMedicines = medicines.filter((medicine) =>
    medicine.name.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const totalStock = medicines.reduce(
    (total, medicine) => total + Number(medicine.quantity || 0),
    0
  )

  const lowStock = medicines.filter(
    (medicine) => Number(medicine.quantity) <= 10
  ).length

  const expiredMedicines = medicines.filter(
    (medicine) => medicine.expiry_date &&
      new Date(medicine.expiry_date) < new Date(
        new Date().toDateString()
      )
  ).length

  const menuItems = [
    'Dashboard',
    'Medicines',
    'Stock Management',
    'Sales',
    'Customers',
    'Reports',
    'M-Pesa Payments',
  ]

  const stats = [
    {
      title: 'Total Medicines',
      value: totalMedicines,
      description: 'Registered medicines',
    },
    {
      title: 'Total Stock',
      value: totalStock,
      description: 'Units available',
    },
    {
      title: 'Low Stock',
      value: lowStock,
      description: 'Medicines needing restock',
    },
    {
      title: 'Expired Medicines',
      value: expiredMedicines,
      description: 'Require attention',
    },
  ]

  return (
    <div className="app-container">
      <aside className="sidebar">
        <h3 className="brand">SmartPharma</h3>
        <p className="brand-subtitle">Pharmacy Management</p>

        <nav>
          {menuItems.map((item) => (
            <button
              key={item}
              className={`nav-item ${activePage === item ? 'active' : ''}`}
              onClick={() => setActivePage(item)}
            >
              {item}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          Pharmacy Admin
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <h5>{activePage}</h5>
            <small>Welcome to SmartPharma</small>
          </div>

          <div className="admin-profile">
            <span>Admin</span>
            <div className="profile-circle">A</div>
          </div>
        </header>

        <section className="dashboard-content">
          <h2>{activePage}</h2>
          {/* <p className="text-muted">
            Manage your pharmacy operations from one place.
          </p> */}

          {activePage === 'Dashboard' ? (
            <>
              {loading && <p>Loading pharmacy information...</p>}

              {error && (
                <p className="text-danger">{error}</p>
              )}

              {!loading && !error && (
                <>
                  <div className="row g-4 mt-2">
                    {stats.map((stat) => (
                      <div className="col-md-6 col-xl-3" key={stat.title}>
                        <div className="stat-card">
                          <p>{stat.title}</p>
                          <h2>{stat.value}</h2>
                          <small>{stat.description}</small>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="dashboard-panel mt-4">
                    <h5>Welcome to SmartPharma</h5>
                    <p>
                      Your pharmacy inventory and sales management
                      system is ready for development.
                    </p>
                    <p>
                      Your system currently has {totalMedicines}
                      registered medicine records.
                    </p>
                  </div>
                </>
              )}
            </>

          ) : activePage === 'Medicines' ? (
            <div className="dashboard-panel mt-4">

              <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-3">
                <h5>Medicine Inventory</h5>

                <input
                  type="text"
                  className="form-control"
                  style={{ maxWidth: '300px' }}
                  placeholder="Search medicine..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              {loading ? (
                <p>Loading medicines...</p>
              ) : error ? (
                <p className="text-danger">{error}</p>
              ) : (
                <div className="table-responsive">
                  <table className="table table-hover align-middle">
                    <thead className="table-light">
                      <tr>
                        <th>Medicine</th>
                        <th>Category</th>
                        <th>Batch Number</th>
                        <th>Selling Price</th>
                        <th>Quantity</th>
                        <th>Expiry Date</th>
                        <th>Status</th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredMedicines.map((medicine) => (
                        <tr key={medicine.id}>
                          <td>{medicine.name}</td>
                          <td>{medicine.category}</td>
                          <td>{medicine.batch_number}</td>
                          <td>KSh {medicine.selling_price}</td>
                          <td>{medicine.quantity}</td>
                          <td>{medicine.expiry_date}</td>
                          <td>
                            {Number(medicine.quantity) <= 10 ? (
                              <span className="badge bg-danger">
                                Low Stock
                              </span>
                            ) : (
                              <span className="badge bg-success">
                                In Stock
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}

                      {filteredMedicines.length === 0 && (
                        <tr>
                          <td colSpan="7" className="text-center">
                            No medicines found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : activePage === 'Stock Management' ? (
            <div className="dashboard-panel mt-4">
              <h5>Receive New Stock</h5>
              <p className="text-muted">
                Record new medicine stock received by the pharmacy.
              </p>

              {stockMessage && (
                <div className="alert alert-success">
                  {stockMessage}
                </div>
              )}

              {stockError && (
                <div className="alert alert-danger">
                  {stockError}
                </div>
              )}

              <form onSubmit={handleStockSubmit}>
                <div className="mb-3">
                  <label className="form-label">Medicine</label>
                  <select
                    className="form-select"
                    value={stockForm.medicine}
                    onChange={(e) =>
                      setStockForm({
                        ...stockForm,
                        medicine: e.target.value,
                      })
                    }
                    required
                  >
                    <option value="">Select medicine</option>
                    {medicines.map((medicine) => (
                      <option key={medicine.id} value={medicine.id}>
                        {medicine.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="mb-3">
                  <label className="form-label">Batch Number</label>
                  <input
                    type="text"
                    className="form-control"
                    value={stockForm.batch_number}
                    onChange={(e) =>
                      setStockForm({
                        ...stockForm,
                        batch_number: e.target.value,
                      })
                    }
                    required
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label">Quantity Received</label>
                  <input
                    type="number"
                    min="1"
                    className="form-control"
                    value={stockForm.quantity_received}
                    onChange={(e) =>
                      setStockForm({
                        ...stockForm,
                        quantity_received: e.target.value,
                      })
                    }
                    required
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label">Purchase Price</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    className="form-control"
                    value={stockForm.purchase_price}
                    onChange={(e) =>
                      setStockForm({
                        ...stockForm,
                        purchase_price: e.target.value,
                      })
                    }
                    required
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label">Expiry Date</label>
                  <input
                    type="date"
                    className="form-control"
                    value={stockForm.expiry_date}
                    onChange={(e) =>
                      setStockForm({
                        ...stockForm,
                        expiry_date: e.target.value,
                      })
                    }
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="btn btn-success"
                  disabled={savingStock}>
                  {savingStock ? 'Saving...' : 'Save Stock'}
                </button>
              </form>
            </div>

          ) : activePage === 'Sales' ? (
            <div className="dashboard-panel mt-4">
              <h5>Create New Sale</h5>

              {saleMessage && (
                <div className="alert alert-success">{saleMessage}</div>
              )}

              {saleError && (
                <div className="alert alert-danger">{saleError}</div>
              )}

              <div className="row g-3 align-items-end mb-4">
                <div className="col-md-6">
                  <label className="form-label">Select Medicine</label>
                  <select
                    className="form-select"
                    value={selectedMedicine}
                    onChange={(e) => setSelectedMedicine(e.target.value)}
                  >
                    <option value="">Choose medicine</option>
                    {medicines.map((medicine) => (
                      <option
                        key={medicine.id}
                        value={medicine.id}
                        disabled={Number(medicine.quantity) <= 0}
                      >
                        {medicine.name} — {medicine.quantity} available
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-3">
                  <label className="form-label">Quantity</label>
                  <input
                    type="number"
                    min="1"
                    className="form-control"
                    value={saleQuantity}
                    onChange={(e) => setSaleQuantity(e.target.value)}
                  />
                </div>

                <div className="col-md-3">
                  <button
                    type="button"
                    className="btn btn-success w-100"
                    onClick={handleAddToCart}
                  >
                    Add to Sale
                  </button>
                </div>
              </div>

              <h5 className="mb-3">Sale Items</h5>

              <div className="table-responsive">
                <table className="table table-hover align-middle">
                  <thead className="table-light">
                    <tr>
                      <th>Medicine</th>
                      <th>Unit Price</th>
                      <th>Quantity</th>
                      <th>Subtotal</th>
                      <th>Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {saleCart.map((item) => (
                      <tr key={item.medicine}>
                        <td>{item.name}</td>
                        <td>KSh {item.selling_price.toFixed(2)}</td>
                        <td>{item.quantity}</td>
                        <td>
                          KSh {(item.selling_price * item.quantity).toFixed(2)}
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            onClick={() =>
                              setSaleCart((current) =>
                                current.filter(
                                  (cartItem) =>
                                    cartItem.medicine !== item.medicine
                                )
                              )
                            }
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}

                    {saleCart.length === 0 && (
                      <tr>
                        <td colSpan="5" className="text-center text-muted">
                          No medicines added yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="d-flex justify-content-between align-items-center mt-4">
                <h5>Total: KSh {saleTotal.toFixed(2)}</h5>

                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={savingSale || saleCart.length === 0}
                  onClick={handleSaleSubmit}
                >
                  {savingSale ? 'Processing...' : 'Complete Cash Sale'}
                </button>
              </div>

              {/* SALES HISTORY */}
              <div className="dashboard-panel mt-4">
                <h5 className="mb-3">Sales History</h5>

                {salesLoading ? (
                  <p>Loading sales history...</p>
                ) : salesError ? (
                  <p className="text-danger">{salesError}</p>
                ) : sales.length === 0 ? (
                  <p>No sales recorded yet.</p>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-hover">
                      <thead>
                        <tr>
                          <th>Sale ID</th>
                          <th>Date</th>
                          <th>Items</th>
                          <th>Payment Method</th>
                          <th>Status</th>
                          <th>Total</th>
                        </tr>
                      </thead>

                      <tbody>
                        {sales.map((sale) => (
                          <tr key={sale.id}>
                            <td>#{sale.id}</td>
                            <td>
                              {new Date(sale.created_at).toLocaleString()}
                            </td>
                            <td>{sale.items.length}</td>
                            <td>{sale.payment_method}</td>
                            <td>{sale.payment_status}</td>
                            <td>
                              KSh {Number(sale.total_amount).toFixed(2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          ) : activePage === 'Customers' ? (
            <Customers />
          ) : activePage === 'Reports' ? (
            <Reports />
          ) : (
            <div className="dashboard-panel mt-4">
              <h5>{activePage}</h5>
              <p>
                This section will be developed and connected
                to your Django backend.
              </p>
            </div>
          )
          }
        </section>
      </main>
    </div>
  )
}

export default App
