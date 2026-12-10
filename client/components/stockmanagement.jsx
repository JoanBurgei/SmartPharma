import { useEffect, useState } from 'react'
import { apiFetch } from '../src/api'

function StockManagement() {
    const [medicines, setMedicines] = useState([])
    const [receipts, setReceipts] = useState([])
    const [movements, setMovements] = useState([])
    const emptyStockRow = {
        medicine: '',
        batch_number: '',
        quantity_received: '',
        purchase_price: '',
        expiry_date: ''
    }

    const [stockRows, setStockRows] = useState([
        { ...emptyStockRow }
    ])
    const [saving, setSaving] = useState(false)
    const [message, setMessage] = useState('')
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    const loadStockData = async () => {
        try {
            setLoading(true)
            setError('')

            const [medicineResponse, receiptResponse, movementResponse] =
                await Promise.all([
                    apiFetch('/api/medicines/'),
                    apiFetch('/api/stock-receipts/'),
                    apiFetch('/api/stock-movements/')
                ])

            if (!medicineResponse.ok || !receiptResponse.ok || !movementResponse.ok) {
                throw new Error('Unable to load stock records.')
            }

            const [medicineData, receiptData, movementData] = await Promise.all([
                medicineResponse.json(),
                receiptResponse.json(),
                movementResponse.json()
            ])

            setMedicines(Array.isArray(medicineData) ? medicineData : medicineData.results || [])
            setReceipts(Array.isArray(receiptData) ? receiptData : receiptData.results || [])
            setMovements(Array.isArray(movementData) ? movementData : movementData.results || [])
        } catch (err) {
            setError(err.message || 'Could not load stock data.')
        } finally {
            setLoading(false)
        }
    }

    const handleStockFormChange = (index, e) => {
        const { name, value } = e.target

        setStockRows(prev => {
            const updatedRows = [...prev]

            updatedRows[index] = {
                ...updatedRows[index],
                [name]: value
            }

            return updatedRows
        })
    }
    const addStockRow = () => {
        setStockRows(prev => [...prev, { ...emptyStockRow }])
    }
    const removeStockRow = (index) => {
        setStockRows(prev => prev.filter((_, i) => i !== index))
    }

    const handleStockSubmit = async (e) => {
        console.log('STOCK FORM SUBMITTED')
        e.preventDefault()
        setSaving(true)
        setMessage('')
        setError('')

        try {
            const payload = stockRows.map(row => ({
                ...row,
                medicine: Number(row.medicine),
                quantity_received: Number(row.quantity_received),
                purchase_price: Number(row.purchase_price)
            }))
            const response = await apiFetch('/api/stock-receipts/bulk/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(payload)
            })
            const data = await response.json()
            if (!response.ok) {
                throw new Error(
                    JSON.stringify(data)
                )
            }
            setMessage(
                `${data.length} stock receipt(s) recorded successfully. Inventory updated.`
            )
            setStockRows([{ ...emptyStockRow }])
            await loadStockData()
        } catch (err) {
            setError(err.message || 'Failed to record stock.')
        } finally {
            setSaving(false)
        }
    }
    useEffect(() => {
        loadStockData()
    }, [])
    const totalStock = medicines.reduce(
        (total, medicine) => total + Number(medicine.quantity || 0), 0
    )
    const lowStock = medicines.filter(
        medicine => Number(medicine.quantity || 0) <= 10
    ).length
    if (loading) return <p>Loading stock records...</p>
    return (
        <div className="container-fluid">
            <div className="card shadow-sm mb-4">
                <div className="card-header bg-white">
                    <h5 className="mb-0">Receive New Stock</h5>
                </div>
                <div className="card-body">
                    {message && (
                        <div className="alert alert-success">{message}</div>
                    )}
                    {error && (
                        <div className="alert alert-danger">{error}</div>
                    )}
                    <form onSubmit={handleStockSubmit}>
                        {stockRows.map((row, index) => (
                            <div className="border rounded p-3 mb-3" key={index}>

                                <div className="d-flex justify-content-between mb-3">
                                    <h6>Medicine {index + 1}</h6>

                                    {stockRows.length > 1 && (
                                        <button
                                            type="button"
                                            className="btn btn-sm btn-outline-danger"
                                            onClick={() => removeStockRow(index)}
                                        >
                                            Remove
                                        </button>
                                    )}
                                </div>
                                <div className="row g-3">
                                    <div className="col-md-6">
                                        <label className="form-label">Medicine</label>
                                        <select
                                            className="form-select"
                                            name="medicine"
                                            value={row.medicine}
                                            onChange={e => handleStockFormChange(index, e)}
                                            required
                                        >
                                            <option value="">Select medicine</option>
                                            {medicines.map(medicine => (
                                                <option key={medicine.id} value={medicine.id}>
                                                    {medicine.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="col-md-6">
                                        <label className="form-label">Batch Number</label>
                                        <input
                                            className="form-control"
                                            name="batch_number"
                                            value={row.batch_number}
                                            onChange={e => handleStockFormChange(index, e)}
                                            required
                                        />
                                    </div>
                                    <div className="col-md-4">
                                        <label className="form-label">Quantity Received</label>
                                        <input
                                            type="number"
                                            min="1"
                                            className="form-control"
                                            name="quantity_received"
                                            value={row.quantity_received}
                                            onChange={e => handleStockFormChange(index, e)}
                                            required
                                        />
                                    </div>
                                    <div className="col-md-4">
                                        <label className="form-label">Purchase Price (KSh)</label>
                                        <input
                                            type="number"
                                            min="0.01"
                                            step="0.01"
                                            className="form-control"
                                            name="purchase_price"
                                            value={row.purchase_price}
                                            onChange={e => handleStockFormChange(index, e)}
                                            required
                                        />
                                    </div>
                                    <div className="col-md-4">
                                        <label className="form-label">Expiry Date</label>
                                        <input
                                            type="date"
                                            className="form-control"
                                            name="expiry_date"
                                            value={row.expiry_date}
                                            onChange={e => handleStockFormChange(index, e)}
                                            min={new Date().toISOString().split('T')[0]}
                                            required
                                        />
                                    </div>

                                </div>
                            </div>
                        ))}

                        <div className="d-flex flex-wrap gap-2">
                            <button
                                type="button"
                                className="btn btn-outline-primary"
                                onClick={addStockRow}
                                disabled={saving}
                            >
                                + Add Another Medicine
                            </button>
                            <button
                                type="submit"
                                className="btn btn-primary"
                                disabled={saving}
                            >
                                {saving ? 'Saving...' : 'Save All Receipts'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <h3>Stock Management</h3>
                    <p className="text-muted">Monitor stock receipts and movements.</p>
                </div>
                <button className="btn btn-outline-primary" onClick={loadStockData}>
                    Refresh
                </button>
            </div>

            {error && <div className="alert alert-danger">{error}</div>}

            <div className="row g-3 mb-4">
                <div className="col-md-4">
                    <div className="card p-3">
                        <h6>Total Medicines</h6>
                        <h3>{medicines.length}</h3>
                    </div>
                </div>

                <div className="col-md-4">
                    <div className="card p-3">
                        <h6>Total Stock Units</h6>
                        <h3>{totalStock}</h3>
                    </div>
                </div>

                <div className="col-md-4">
                    <div className="card p-3">
                        <h6>Low Stock Medicines</h6>
                        <h3>{lowStock}</h3>
                    </div>
                </div>
            </div>

            <div className="card p-3 mb-4">
                <h5>Current Inventory</h5>
                <div className="table-responsive">
                    <table className="table table-hover">
                        <thead>
                            <tr>
                                <th>Medicine</th>
                                <th>Batch Number</th>
                                <th>Quantity</th>
                                <th>Expiry Date</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {medicines.map(medicine => (
                                <tr key={medicine.id}>
                                    <td>{medicine.name}</td>
                                    <td>{medicine.batch_number || '-'}</td>
                                    <td>{medicine.quantity}</td>
                                    <td>{medicine.expiry_date || '-'}</td>
                                    <td>
                                        <span className={`badge ${Number(medicine.quantity) <= 10
                                            ? 'bg-danger'
                                            : 'bg-success'
                                            }`}>
                                            {Number(medicine.quantity) <= 10 ? 'Low Stock' : 'In Stock'}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                            {medicines.length === 0 && (
                                <tr><td colSpan="5">No medicines found.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <div className="card p-3 mb-4">
                <h5>Stock Receipts</h5>
                <div className="table-responsive">
                    <table className="table table-hover">
                        <thead>
                            <tr>
                                <th>Medicine</th>
                                <th>Quantity Received</th>
                                <th>Supplier</th>
                                <th>Date Received</th>
                            </tr>
                        </thead>
                        <tbody>
                            {receipts.map((receipt, index) => (
                                <tr key={receipt.id || index}>
                                    <td>{receipt.medicine_name || receipt.medicine || '-'}</td>
                                    <td>{receipt.quantity_received ?? receipt.quantity ?? '-'}</td>
                                    <td>{receipt.supplier || '-'}</td>
                                    <td>{receipt.received_at || receipt.created_at || '-'}</td>
                                </tr>
                            ))}
                            {receipts.length === 0 && (
                                <tr><td colSpan="4">No stock receipts recorded yet.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <div className="card p-3">
                <h5>Stock Movement History</h5>
                <div className="table-responsive">
                    <table className="table table-hover">
                        <thead>
                            <tr>
                                <th>Medicine</th>
                                <th>Movement Type</th>
                                <th>Quantity</th>
                                <th>Date</th>
                            </tr>
                        </thead>
                        <tbody>
                            {movements.map((movement, index) => (
                                <tr key={movement.id || index}>
                                    <td>{movement.medicine_name || movement.medicine || '-'}</td>
                                    <td>{movement.movement_type || movement.movement || movement.type || '-'}</td>
                                    <td>{movement.quantity}</td>
                                    <td>{movement.created_at || movement.date || '-'}</td>
                                </tr>
                            ))}
                            {movements.length === 0 && (
                                <tr><td colSpan="4">No stock movements recorded yet.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    )
}
export default StockManagement
