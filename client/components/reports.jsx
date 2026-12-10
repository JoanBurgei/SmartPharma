import { useEffect, useState } from 'react'
import { apiFetch } from '../src/api'
function Reports() {
    const [sales, setSales] = useState([])
    const [medicines, setMedicines] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    const fetchReportsData = async () => {
        try {
            setLoading(true)
            setError('')

            const [salesResponse, medicinesResponse] = await Promise.all([
                apiFetch('/api/sales/'),
                apiFetch('/api/medicines/'),
            ])

            if (!salesResponse.ok || !medicinesResponse.ok) {
                throw new Error('Unable to load report data.')
            }

            const salesData = await salesResponse.json()
            const medicinesData = await medicinesResponse.json()

            setSales(
                Array.isArray(salesData) ? salesData : salesData.results || []
            )

            setMedicines(
                Array.isArray(medicinesData)
                    ? medicinesData
                    : medicinesData.results || []
            )
        } catch (err) {
            setError(err.message)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchReportsData()
    }, [])

    const paidSales = sales.filter(
        (sale) => sale.payment_status === 'PAID'
    )

    const totalRevenue = paidSales.reduce(
        (total, sale) => total + Number(sale.total_amount || 0),
        0
    )

    const lowStockMedicines = medicines.filter(
        (medicine) => Number(medicine.quantity) <= 10
    )

    const expiredMedicines = medicines.filter(
        (medicine) =>
            medicine.expiry_date &&
            new Date(medicine.expiry_date) < new Date()
    )

    const medicineNames = Object.fromEntries(
        medicines.map((medicine) => [medicine.id, medicine.name])
    )

    const bestSelling = {}

    paidSales.forEach((sale) => {
        ; (sale.items || []).forEach((item) => {
            const medicineId = item.medicine

            if (!bestSelling[medicineId]) {
                bestSelling[medicineId] = 0
            }

            bestSelling[medicineId] += Number(item.quantity)
        })
    })

    const bestSellingMedicines = Object.entries(bestSelling)
        .map(([id, quantity]) => ({
            id,
            name: medicineNames[id] || `Medicine #${id}`,
            quantity,
        }))
        .sort((a, b) => b.quantity - a.quantity)
        .slice(0, 5)

    const recentSales = [...sales]
        .sort(
            (a, b) => new Date(b.created_at) - new Date(a.created_at)
        )
        .slice(0, 10)

    if (loading) {
        return <p>Loading reports...</p>
    }

    if (error) {
        return (
            <div className="alert alert-danger">
                {error}
                <button
                    className="btn btn-sm btn-outline-danger ms-3"
                    onClick={fetchReportsData}
                >
                    Retry
                </button>
            </div>
        )
    }

    return (
        <div>
            <div className="d-flex justify-content-between align-items-center mb-4">
                <h4>Pharmacy Reports</h4>

                <button
                    className="btn btn-outline-success"
                    onClick={fetchReportsData}
                >
                    Refresh Reports
                </button>
            </div>

            <div className="row g-3 mb-4">
                <div className="col-md-3">
                    <div className="stat-card">
                        <p>Total Revenue</p>
                        <h2>KSh {totalRevenue.toFixed(2)}</h2>
                        <small>Paid sales only</small>
                    </div>
                </div>

                <div className="col-md-3">
                    <div className="stat-card">
                        <p>Completed Sales</p>
                        <h2>{paidSales.length}</h2>
                        <small>Paid transactions</small>
                    </div>
                </div>

                <div className="col-md-3">
                    <div className="stat-card">
                        <p>Total Medicines</p>
                        <h2>{medicines.length}</h2>
                        <small>Registered medicines</small>
                    </div>
                </div>

                <div className="col-md-3">
                    <div className="stat-card">
                        <p>Low Stock</p>
                        <h2>{lowStockMedicines.length}</h2>
                        <small>Medicines with 10 or fewer units</small>
                    </div>
                </div>
            </div>

            <div className="row g-3 mb-4">
                <div className="col-md-6">
                    <div className="dashboard-panel h-100">
                        <h5>Best-Selling Medicines</h5>

                        {bestSellingMedicines.length === 0 ? (
                            <p className="text-muted">No completed sales yet.</p>
                        ) : (
                            <table className="table table-hover">
                                <thead>
                                    <tr>
                                        <th>Medicine</th>
                                        <th>Units Sold</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {bestSellingMedicines.map((item) => (
                                        <tr key={item.id}>
                                            <td>{item.name}</td>
                                            <td>{item.quantity}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>
                </div>

                <div className="col-md-6">
                    <div className="dashboard-panel h-100">
                        <h5>Inventory Summary</h5>

                        <p>
                            Total stock units:{' '}
                            <strong>
                                {medicines.reduce(
                                    (total, medicine) =>
                                        total + Number(medicine.quantity || 0),
                                    0
                                )}
                            </strong>
                        </p>

                        <p>
                            Low-stock medicines:{' '}
                            <strong>{lowStockMedicines.length}</strong>
                        </p>

                        <p>
                            Expired medicines:{' '}
                            <strong>{expiredMedicines.length}</strong>
                        </p>
                    </div>
                </div>
            </div>

            <div className="dashboard-panel">
                <h5 className="mb-3">Recent Sales</h5>

                <div className="table-responsive">
                    <table className="table table-hover">
                        <thead>
                            <tr>
                                <th>Sale ID</th>
                                <th>Date</th>
                                <th>Payment Method</th>
                                <th>Status</th>
                                <th>Total</th>
                            </tr>
                        </thead>

                        <tbody>
                            {recentSales.map((sale) => (
                                <tr key={sale.id}>
                                    <td>#{sale.id}</td>
                                    <td>
                                        {new Date(sale.created_at).toLocaleString()}
                                    </td>
                                    <td>{sale.payment_method}</td>
                                    <td>{sale.payment_status}</td>
                                    <td>
                                        KSh {Number(sale.total_amount || 0).toFixed(2)}
                                    </td>
                                </tr>
                            ))}

                            {recentSales.length === 0 && (
                                <tr>
                                    <td colSpan="5" className="text-center text-muted">
                                        No sales recorded yet.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    )
}

export default Reports
