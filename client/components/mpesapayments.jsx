
import { useEffect, useState } from 'react'
import { apiFetch } from '../src/api'

function MpesaPayments() {
    const [payments, setPayments] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    const loadPayments = async () => {
        try {
            setLoading(true)
            setError('')

            const response = await apiFetch('/api/sales/')

            if (!response.ok) {
                throw new Error('Could not load M-Pesa payments.')
            }

            const data = await response.json()
            const sales = Array.isArray(data) ? data : data.results || []

            const mpesaSales = sales.filter(
                sale => sale.payment_method?.toUpperCase() === 'MPESA'
            )

            setPayments(mpesaSales)
        } catch (err) {
            setError(err.message)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        loadPayments()
    }, [])

    const formatDate = date => {
        if (!date) return '—'
        return new Date(date).toLocaleString()
    }

    const getStatusClass = status => {
        switch (status?.toUpperCase()) {
            case 'PAID':
                return 'bg-success'
            case 'FAILED':
                return 'bg-danger'
            default:
                return 'bg-warning text-dark'
        }
    }

    return (
        <div className="container-fluid">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <h3>M-Pesa Payments</h3>
                    <p className="text-muted">
                        Monitor M-Pesa transactions and payment status.
                    </p>
                </div>

                <button
                    className="btn btn-outline-primary"
                    onClick={loadPayments}
                    disabled={loading}
                >
                    Refresh Payments
                </button>
            </div>

            <div className="row mb-4">
                <div className="col-md-4">
                    <div className="card p-3">
                        <h6>Total M-Pesa Transactions</h6>
                        <h3>{payments.length}</h3>
                    </div>
                </div>

                <div className="col-md-4">
                    <div className="card p-3">
                        <h6>Successful Payments</h6>
                        <h3>
                            {payments.filter(
                                p => p.payment_status === 'PAID'
                            ).length}
                        </h3>
                    </div>
                </div>

                <div className="col-md-4">
                    <div className="card p-3">
                        <h6>Pending Payments</h6>
                        <h3>
                            {payments.filter(
                                p => p.payment_status === 'PENDING'
                            ).length}
                        </h3>
                    </div>
                </div>
            </div>

            {error && (
                <div className="alert alert-danger">{error}</div>
            )}

            {loading ? (
                <p>Loading M-Pesa payments...</p>
            ) : (
                <div className="card p-3">
                    <h5 className="mb-3">Payment Transactions</h5>

                    <div className="table-responsive">
                        <table className="table table-hover">
                            <thead>
                                <tr>
                                    <th>Sale ID</th>
                                    <th>Phone Number</th>
                                    <th>Amount (KSh)</th>
                                    <th>Receipt Number</th>
                                    <th>Status</th>
                                    <th>Date</th>
                                </tr>
                            </thead>

                            <tbody>
                                {payments.length === 0 ? (
                                    <tr>
                                        <td colSpan="6" className="text-center">
                                            No M-Pesa transactions found.
                                        </td>
                                    </tr>
                                ) : (
                                    payments.map(payment => (
                                        <tr key={payment.id}>
                                            <td>#{payment.id}</td>
                                            <td>{payment.phone || '—'}</td>
                                            <td>
                                                {Number(payment.total_amount || 0).toLocaleString()}
                                            </td>
                                            <td>
                                                {payment.receipt || payment.mpesa_receipt_number || '—'}
                                            </td>
                                            <td>
                                                <span className={`badge ${getStatusClass(payment.payment_status)}`}>
                                                    {payment.payment_status || 'PENDING'}
                                                </span>
                                            </td>
                                            <td>{formatDate(payment.created_at)}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    )
}

export default MpesaPayments
