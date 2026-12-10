
import { useEffect, useState } from 'react'
import { apiFetch } from '../src/api'

function Medicines({ currentUser }) {
    const [medicines, setMedicines] = useState([])
    const [searchTerm, setSearchTerm] = useState('')
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [showForm, setShowForm] = useState(false)
    const [editingMedicineId, setEditingMedicineId] = useState(null)

    const emptyForm = {
        name: '',
        description: '',
        category: '',
        manufacturer: '',
        batch_number: '',
        purchase_price: '',
        selling_price: '',
        quantity: '',
        expiry_date: '',
    }

    const [medicineForm, setMedicineForm] = useState(emptyForm)

    const isAdmin = currentUser?.role === 'Administrator'

    const loadMedicines = async () => {
        try {
            setLoading(true)
            setError('')

            const response = await apiFetch('/api/medicines/')

            if (!response.ok) {
                throw new Error('Failed to load medicines.')
            }

            const data = await response.json()
            setMedicines(Array.isArray(data) ? data : data.results || [])
        } catch (err) {
            setError(err.message)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        loadMedicines()
    }, [])

    const handleFormChange = (e) => {
        const { name, value } = e.target

        setMedicineForm((previous) => ({
            ...previous,
            [name]: value,
        }))
    }

    const handleEdit = (medicine) => {
        setMedicineForm({
            name: medicine.name || '',
            description: medicine.description || '',
            category: medicine.category || '',
            manufacturer: medicine.manufacturer || '',
            batch_number: medicine.batch_number || '',
            purchase_price: medicine.purchase_price ?? '',
            selling_price: medicine.selling_price ?? '',
            quantity: medicine.quantity ?? '',
            expiry_date: medicine.expiry_date || '',
        })

        setEditingMedicineId(medicine.id)
        setShowForm(true)
    }

    const handleCancel = () => {
        setMedicineForm(emptyForm)
        setEditingMedicineId(null)
        setShowForm(false)
    }

    const handleSubmit = async (e) => {
        e.preventDefault()

        try {
            const url = editingMedicineId
                ? `/api/medicines/${editingMedicineId}/`
                : '/api/medicines/'

            const response = await apiFetch(url, {
                method: editingMedicineId ? 'PUT' : 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    ...medicineForm,
                    purchase_price: Number(medicineForm.purchase_price),
                    selling_price: Number(medicineForm.selling_price),
                    quantity: Number(medicineForm.quantity),
                }),
            })

            const data = await response.json()

            if (!response.ok) {
                throw new Error(JSON.stringify(data))
            }

            alert(
                editingMedicineId
                    ? 'Medicine updated successfully!'
                    : 'Medicine added successfully!'
            )

            handleCancel()
            await loadMedicines()
        } catch (err) {
            alert('Could not save medicine: ' + err.message)
        }
    }

    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this medicine?')) {
            return
        }

        try {
            const response = await apiFetch(`/api/medicines/${id}/`, {
                method: 'DELETE',
            })

            if (!response.ok) {
                const data = await response.json().catch(() => ({}))
                throw new Error(
                    JSON.stringify(data) || 'Could not delete this medicine.'
                )
            }

            alert('Medicine deleted successfully!')
            await loadMedicines()
        } catch (err) {
            alert('Could not delete medicine: ' + err.message)
        }
    }

    const filteredMedicines = medicines.filter((medicine) =>
        [
            medicine.name,
            medicine.category,
            medicine.batch_number,
        ].some((value) =>
            String(value || '').toLowerCase().includes(searchTerm.toLowerCase())
        )
    )

    return (
        <div className="dashboard-panel mt-4">
            <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-3">
                <h5>Medicine Inventory</h5>

                <div className="d-flex gap-2 flex-wrap">
                    <input
                        type="text"
                        className="form-control"
                        style={{ maxWidth: '250px' }}
                        placeholder="Search medicine..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />

                    {isAdmin && (
                        <button
                            className="btn btn-primary"
                            onClick={() => {
                                if (showForm) {
                                    handleCancel()
                                } else {
                                    setShowForm(true)
                                }
                            }}
                        >
                            {showForm ? 'Close Form' : '+ Add Medicine'}
                        </button>
                    )}
                </div>
            </div>

            {showForm && isAdmin && (
                <form onSubmit={handleSubmit} className="card card-body mb-4">
                    <h6 className="mb-3">
                        {editingMedicineId ? 'Edit Medicine' : 'Register New Medicine'}
                    </h6>

                    <div className="row g-3">
                        {[
                            ['name', 'Medicine Name', true],
                            ['description', 'Description', false],
                            ['category', 'Category', true],
                            ['manufacturer', 'Manufacturer', false],
                            ['batch_number', 'Batch Number', true],
                            ['purchase_price', 'Purchase Price', true],
                            ['selling_price', 'Selling Price', true],
                            ['quantity', 'Quantity', true],
                        ].map(([field, label, required]) => (
                            <div className="col-md-6" key={field}>
                                <label className="form-label">{label}</label>
                                <input
                                    className="form-control"
                                    name={field}
                                    type={
                                        ['purchase_price', 'selling_price', 'quantity'].includes(field)
                                            ? 'number'
                                            : 'text'
                                    }
                                    min={
                                        ['purchase_price', 'selling_price', 'quantity'].includes(field)
                                            ? '0'
                                            : undefined
                                    }
                                    step={
                                        ['purchase_price', 'selling_price'].includes(field)
                                            ? '0.01'
                                            : '1'
                                    }
                                    required={required}
                                    value={medicineForm[field]}
                                    onChange={handleFormChange}
                                />
                            </div>
                        ))}

                        <div className="col-md-6">
                            <label className="form-label">Expiry Date</label>
                            <input
                                type="date"
                                className="form-control"
                                name="expiry_date"
                                required
                                value={medicineForm.expiry_date}
                                onChange={handleFormChange}
                            />
                        </div>
                    </div>

                    <div className="d-flex gap-2 mt-3">
                        <button type="submit" className="btn btn-success">
                            {editingMedicineId ? 'Update Medicine' : 'Save Medicine'}
                        </button>

                        <button
                            type="button"
                            className="btn btn-secondary"
                            onClick={handleCancel}
                        >
                            Cancel
                        </button>
                    </div>
                </form>
            )}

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
                                {isAdmin && <th>Actions</th>}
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
                                            <span className="badge bg-danger">Low Stock</span>
                                        ) : (
                                            <span className="badge bg-success">In Stock</span>
                                        )}
                                    </td>

                                    {isAdmin && (
                                        <td>
                                            <div className="d-flex gap-2">
                                                <button
                                                    className="btn btn-sm btn-outline-primary"
                                                    onClick={() => handleEdit(medicine)}
                                                >
                                                    Edit
                                                </button>

                                                <button
                                                    className="btn btn-sm btn-outline-danger"
                                                    onClick={() => handleDelete(medicine.id)}
                                                >
                                                    Delete
                                                </button>
                                            </div>
                                        </td>
                                    )}
                                </tr>
                            ))}

                            {filteredMedicines.length === 0 && (
                                <tr>
                                    <td colSpan={isAdmin ? 8 : 7} className="text-center">
                                        No medicines found.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    )
}

export default Medicines
