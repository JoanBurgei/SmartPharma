import { useEffect, useState } from 'react'
import { apiFetch } from '../src/api'
function Customers() {
    const [customers, setCustomers] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [message, setMessage] = useState('')
    const [searchTerm, setSearchTerm] = useState('')
    const [editingId, setEditingId] = useState(null)

    const [customerForm, setCustomerForm] = useState({
        name: '',
        phone: '',
        email: '',
    })

    const fetchCustomers = async () => {
        try {
            const response = await apiFetch('/api/customers/')
            if (!response.ok) throw new Error('Could not load customers.')

            const data = await response.json()
            setCustomers(Array.isArray(data) ? data : data.results || [])
        } catch (err) {
            setError(err.message)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchCustomers()
    }, [])

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')
        setMessage('')

        try {
            const response = await apiFetch(
                editingId
                    ? `/api/customers/${editingId}/`
                    : '/api/customers/',
                {
                    method: editingId ? 'PATCH' : 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(customerForm),
                }
            )

            const data = await response.json()

            if (!response.ok) {
                throw new Error(JSON.stringify(data))
            }

            setMessage(
                editingId
                    ? 'Customer updated successfully!'
                    : 'Customer registered successfully!'
            )

            setCustomerForm({ name: '', phone: '', email: '' })
            setEditingId(null)
            await fetchCustomers()
        } catch (err) {
            setError(err.message)
        }
    }

    const handleEdit = (customer) => {
        setEditingId(customer.id)
        setCustomerForm({
            name: customer.name,
            phone: customer.phone,
            email: customer.email || '',
        })
        setMessage('')
        setError('')
    }

    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this customer?')) {
            return
        }

        setError('')
        setMessage('')

        try {
            const response = await apiFetch(`/api/customers/${id}/`, {
                method: 'DELETE',
            })

            if (!response.ok) {
                throw new Error('Could not delete customer.')
            }

            setMessage('Customer deleted successfully!')

            if (editingId === id) {
                setEditingId(null)
                setCustomerForm({ name: '', phone: '', email: '' })
            }

            await fetchCustomers()
        } catch (err) {
            setError(err.message)
        }
    }

    const filteredCustomers = customers.filter((customer) =>
        `${customer.name} ${customer.phone} ${customer.email || ''}`
            .toLowerCase()
            .includes(searchTerm.toLowerCase())
    )

    return (
        <div>
            {message && (
                <div className="alert alert-success">{message}</div>
            )}

            {error && (
                <div className="alert alert-danger">{error}</div>
            )}

            <div className="dashboard-panel mb-4">
                <h5>{editingId ? 'Edit Customer' : 'Register New Customer'}</h5>

                <form onSubmit={handleSubmit}>
                    <div className="row g-3">
                        <div className="col-md-4">
                            <label className="form-label">Customer Name</label>
                            <input
                                className="form-control"
                                value={customerForm.name}
                                onChange={(e) =>
                                    setCustomerForm({
                                        ...customerForm,
                                        name: e.target.value,
                                    })
                                }
                                required
                            />
                        </div>

                        <div className="col-md-4">
                            <label className="form-label">Phone Number</label>
                            <input
                                className="form-control"
                                value={customerForm.phone}
                                onChange={(e) =>
                                    setCustomerForm({
                                        ...customerForm,
                                        phone: e.target.value,
                                    })
                                }
                                required
                            />
                        </div>

                        <div className="col-md-4">
                            <label className="form-label">Email Address</label>
                            <input
                                type="email"
                                className="form-control"
                                value={customerForm.email}
                                onChange={(e) =>
                                    setCustomerForm({
                                        ...customerForm,
                                        email: e.target.value,
                                    })
                                }
                            />
                        </div>
                    </div>

                    <button type="submit" className="btn btn-success mt-3">
                        {editingId ? 'Update Customer' : 'Register Customer'}
                    </button>

                    {editingId && (
                        <button
                            type="button"
                            className="btn btn-secondary mt-3 ms-2"
                            onClick={() => {
                                setEditingId(null)
                                setCustomerForm({ name: '', phone: '', email: '' })
                            }}
                        >
                            Cancel
                        </button>
                    )}
                </form>
            </div>

            <div className="dashboard-panel">
                <div className="d-flex justify-content-between align-items-center mb-3">
                    <h5>Customer List ({customers.length})</h5>

                    <input
                        className="form-control"
                        style={{ maxWidth: '250px' }}
                        placeholder="Search customers..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>

                {loading ? (
                    <p>Loading customers...</p>
                ) : (
                    <div className="table-responsive">
                        <table className="table table-hover">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Name</th>
                                    <th>Phone</th>
                                    <th>Email</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredCustomers.map((customer) => (
                                    <tr key={customer.id}>
                                        <td>{customer.id}</td>
                                        <td>{customer.name}</td>
                                        <td>{customer.phone}</td>
                                        <td>{customer.email || 'N/A'}</td>
                                        <td>
                                            <button
                                                className="btn btn-sm btn-outline-primary me-2"
                                                onClick={() => handleEdit(customer)}
                                            >
                                                Edit
                                            </button>

                                            <button
                                                className="btn btn-sm btn-outline-danger"
                                                onClick={() => handleDelete(customer.id)}
                                            >
                                                Delete
                                            </button>
                                        </td>
                                    </tr>
                                ))}

                                {filteredCustomers.length === 0 && (
                                    <tr>
                                        <td colSpan="5" className="text-center text-muted">
                                            No customers found.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    )
}

export default Customers
