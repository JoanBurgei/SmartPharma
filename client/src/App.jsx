import { useEffect, useState } from 'react'
import './App.css'
import Customers from '../components/customers'
import Reports from '../components/reports'
import Login from '../components/login'
import { apiFetch } from './api'
import Medicines from '../components/medicine'
import StockManagement from '../components/stockmanagement'
import MpesaPayments from '../components/mpesapayments'
import Sales from '../components/sales'

function App() {
  const [activePage, setActivePage] = useState('Dashboard')
  const [searchTerm, setSearchTerm] = useState('')
  const [medicines, setMedicines] = useState([])
  const totalMedicines = medicines.length
  const stats = [
    {
      title: 'Total Medicines',
      value: medicines.length,
      description: 'Different medicines registered',
    },
    {
      title: 'Total Stock',
      value: medicines.reduce(
        (total, medicine) => total + Number(medicine.quantity || 0),
        0
      ),
      description: 'Units currently in inventory',
    },
    {
      title: 'Low Stock',
      value: medicines.filter(
        medicine => Number(medicine.quantity) <= 10
      ).length,
      description: 'Medicines needing restocking',
    },
    {
      title: 'Expired Medicines',
      value: medicines.filter(
        medicine =>
          medicine.expiry_date &&
          new Date(medicine.expiry_date) < new Date()
      ).length,
      description: 'Medicines past their expiry date',
    },
  ]
  const [showMedicineForm, setShowMedicineForm] = useState(false)
  const [editingMedicineId, setEditingMedicineId] = useState(null)
  const [medicineForm, setMedicineForm] = useState({
    name: '',
    description: '',
    category: '',
    manufacturer: '',
    batch_number: '',
    purchase_price: '',
    selling_price: '',
    quantity: '',
    expiry_date: '',
  })
  const [sales, setSales] = useState([])
  const [paymentMethod, setPaymentMethod] = useState('CASH')
  const [mpesaPhone, setMpesaPhone] = useState('')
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
  const [currentUser, setCurrentUser] = useState(
    () => JSON.parse(localStorage.getItem('smartpharma_user')) || null
  )
  const menuItems = [
    'Dashboard',
    'Medicines',
    ...(currentUser?.role === 'Administrator'
      ? ['Stock Management', 'Reports']
      : []),
    'Sales',
    'Customers',
    'M-Pesa Payments',
  ]
  const handleLogin = (data) => {
    localStorage.setItem('smartpharma_token', data.token)
    localStorage.setItem('smartpharma_user', JSON.stringify({
      username: data.username,
      role: data.role
    }))
    setCurrentUser({
      username: data.username,
      role: data.role
    })
    setActivePage('Dashboard')
  }
  const handleLogout = async () => {
    const token = localStorage.getItem('smartpharma_token')
    try {
      await apiFetch('/api/auth/logout/', {
        method: 'POST',
        headers: {
          Authorization: `Token ${token}`
        }
      })
    } catch (error) {
      console.error('Logout error:', error)
    }
    localStorage.removeItem('smartpharma_token')
    localStorage.removeItem('smartpharma_user')
    setCurrentUser(null)
    setActivePage('Dashboard')
  }
  const handleMedicineSubmit = async (e) => {
    e.preventDefault()
    try {
      const response = await apiFetch(
        editingMedicineId
          ? `/api/medicines/${editingMedicineId}/`
          : '/api/medicines/',
        {
          method: editingMedicineId ? 'PUT' : 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(medicineForm),
        }
      )
      const data = await response.json()
      if (!response.ok) {
        throw new Error(JSON.stringify(data))
      }
      alert(
        editingMedicineId
          ? 'Medicine updated successfully!'
          : 'Medicine added successfully!'
      )
      setMedicineForm({
        name: '',
        description: '',
        category: '',
        manufacturer: '',
        batch_number: '',
        purchase_price: '',
        selling_price: '',
        quantity: '',
        expiry_date: '',
      })
      setShowMedicineForm(false)
      setEditingMedicineId(null)
      const medicinesResponse = await apiFetch('/api/medicines/')
      const medicinesData = await medicinesResponse.json()
      setMedicines(
        Array.isArray(medicinesData)
          ? medicinesData
          : medicinesData.results || []
      )
    } catch (error) {
      alert('Could not add medicine: ' + error.message)
    }
  }
  // Fetch medicines from Django
  useEffect(() => {
    if (!currentUser) {
      return
    }
    setLoading(true)
    setError('')
    apiFetch('/api/medicines/')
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
  }, [currentUser])
  useEffect(() => {
    if (activePage === 'Sales') {
      fetchSales()
    }
  }, [activePage])

  const fetchSales = async () => {
    setSalesLoading(true)
    setSalesError('')
    try {
      const response = await apiFetch('/api/sales/')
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
      const response = await apiFetch('/api/stock-receipts/', {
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
      const medicinesResponse = await apiFetch('/api/medicines/')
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
  // Submit cash or M-Pesa sale to Django
  const handleSaleSubmit = async (e) => {
    e.preventDefault()
    setSaleMessage('')
    setSaleError('')
    if (saleCart.length === 0) {
      setSaleError('Add at least one medicine to the sale.')
      return
    }
    if (paymentMethod === 'MPESA' && !mpesaPhone.trim()) {
      setSaleError('Enter the customer\'s M - Pesa phone number.')
      return
    }
    setSavingSale(true)
    try {
      // First, create the sale in Django
      const response = await apiFetch('/api/sales/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          payment_method: paymentMethod,
          items: saleCart.map((item) => ({
            medicine: item.medicine,
            quantity: item.quantity,
          })),
        }),
      })
      const saleData = await response.json()
      if (!response.ok) {
        throw new Error(JSON.stringify(saleData))
      }
      // If M-Pesa was selected, initiate STK Push
      if (paymentMethod === 'MPESA') {
        const mpesaResponse = await apiFetch(
          `/mpesa/stk-push/${saleData.id}/`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              phone_number: mpesaPhone.trim(),
            }),
          }
        )

        const mpesaData = await mpesaResponse.json()

        if (
          !mpesaResponse.ok ||
          String(mpesaData.ResponseCode) !== '0'
        ) {
          throw new Error(
            mpesaData.error ||
            mpesaData.ResponseDescription ||
            'Could not initiate M-Pesa payment.'
          )
        }

        setSaleMessage(
          `M-Pesa payment request sent for Sale #${saleData.id}. Ask the customer to check their phone and enter their M-Pesa PIN.`
        )

        setSaleCart([])
        setMpesaPhone('')
        setPaymentMethod('CASH')

        await fetchSales()
      } else {
        // Existing cash sale process
        const totalAmount = Number(saleData.total_amount)

        setSaleMessage(
          `Sale #${saleData.id} completed successfully! Total: KSh ${totalAmount.toFixed(2)}`
        )

        setSaleCart([])
        await fetchSales()

        const medicinesResponse = await apiFetch('/api/medicines/')
        const medicinesData = await medicinesResponse.json()

        setMedicines(
          Array.isArray(medicinesData)
            ? medicinesData
            : medicinesData.results || []
        )
      }
    } catch (err) {
      setSaleError(err.message)
    } finally {
      setSavingSale(false)
    }
  }
  if (!currentUser) {
    return <Login onLogin={handleLogin} />
  }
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
        {currentUser && (
          <div className="sidebar-footer">
            <div className="mb-2">
              <strong>{currentUser.username}</strong>
              <div className="small text-white">{currentUser.role}</div>
            </div>

            <button
              className="btn btn-outline-danger btn-sm w-100"
              onClick={handleLogout}
            >
              Logout
            </button>
          </div>
        )}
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
                      Your system currently has {medicines.length}
                      registered medicine records.
                    </p>
                  </div>
                </>
              )}
            </>

          ) : activePage === 'Medicines' ? (
            <Medicines currentUser={currentUser} />
          ) : activePage === 'Sales' ? (
            <Sales />
          ) : activePage === 'Customers' ? (
            <Customers />
          ) : activePage === 'Reports' ? (
            <Reports />
          ) : activePage === 'Stock Management' ? (
            <StockManagement />
          ) : activePage === 'M-Pesa Payments' ? (
            <MpesaPayments />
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
