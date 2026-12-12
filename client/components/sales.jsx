import { useEffect, useState } from 'react'
import { apiFetch } from '../src/api'
function Sales() {
    const [medicines, setMedicines] = useState([])
    const [sales, setSales] = useState([])
    const [selectedMedicine, setSelectedMedicine] = useState('')
    const [saleQuantity, setSaleQuantity] = useState(1)
    const [saleCart, setSaleCart] = useState([])
    const [saleMessage, setSaleMessage] = useState('')
    const [saleError, setSaleError] = useState('')
    const [salesLoading, setSalesLoading] = useState(false)
    const [salesError, setSalesError] = useState('')
    const [savingSale, setSavingSale] = useState(false)
    const [paymentMethod, setPaymentMethod] = useState('CASH')
    const [mpesaPhone, setMpesaPhone] = useState('')
    const fetchMedicines = async () => {
        const response = await apiFetch('/api/medicines/')
        if (!response.ok) throw new Error('Failed to load medicines.')

        const data = await response.json()
        setMedicines(Array.isArray(data) ? data : data.results || [])
    }
    const fetchSales = async () => {
        setSalesLoading(true)
        setSalesError('')
        try {
            const response = await apiFetch('/api/sales/')
            if (!response.ok) throw new Error('Failed to load sales history.')

            const data = await response.json()
            setSales(Array.isArray(data) ? data : data.results || [])
        } catch (error) {
            setSalesError(error.message)
        } finally {
            setSalesLoading(false)
        }
    }
    useEffect(() => {
        fetchMedicines().catch(error => setSaleError(error.message))
        fetchSales()
    }, [])
    const handleAddToCart = () => {
        const medicine = medicines.find(
            item => item.id === Number(selectedMedicine)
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
            item => item.medicine === medicine.id
        )
        const newQuantity = existingItem
            ? existingItem.quantity + quantity
            : quantity

        if (newQuantity > Number(medicine.quantity)) {
            setSaleError(`Only ${medicine.quantity} units are available.`)
            return
        }
        setSaleError('')
        setSaleCart(currentCart => {
            const existing = currentCart.find(
                item => item.medicine === medicine.id
            )
            if (existing) {
                return currentCart.map(item =>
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
    const saleTotal = saleCart.reduce(
        (total, item) =>
            total + item.selling_price * item.quantity,
        0
    )
    const handleSaleSubmit = async () => {
        setSaleMessage('')
        setSaleError('')
        if (saleCart.length === 0) {
            setSaleError('Add at least one medicine to the sale.')
            return
        }
        if (paymentMethod === 'MPESA' && !mpesaPhone.trim()) {
            setSaleError("Enter the customer's M-Pesa phone number.")
            return
        }
        setSavingSale(true)

        try {
            const response = await apiFetch('/api/sales/', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    payment_method: paymentMethod,
                    items: saleCart.map(item => ({
                        medicine: item.medicine,
                        quantity: item.quantity,
                    })),
                }),
            })

            const saleData = await response.json()

            if (!response.ok) {
                throw new Error(JSON.stringify(saleData))
            }

            if (paymentMethod === 'MPESA') {
                const mpesaResponse = await apiFetch(
                    `/mpesa/stk-push/${saleData.id}/`,
                    {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            phone_number: mpesaPhone.trim(),
                        }),
                    }
                )
                const mpesaText = await mpesaResponse.text()
                let mpesaData = {}
                try {
                    mpesaData = mpesaText ? JSON.parse(mpesaText) : {}
                } catch {
                    throw new Error(
                        `M-Pesa server returned an invalid response. HTTP status: ${mpesaResponse.status}`
                    )
                }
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
                    `M-Pesa request sent for Sale #${saleData.id}. Ask the customer to check their phone and enter their M-Pesa PIN.`
                )
                setMpesaPhone('')
                setPaymentMethod('CASH')
            } else {
                const totalAmount = Number(saleData.total_amount)

                if (!Number.isFinite(totalAmount)) {
                    throw new Error('Sale was created, but its total could not be read.')
                }

                setSaleMessage(
                    `Sale #${saleData.id} completed successfully! Total: KSh ${totalAmount.toFixed(2)}`
                )

                await fetchMedicines()
            }

            setSaleCart([])
            await fetchSales()

        } catch (error) {
            setSaleError(error.message)
        } finally {
            setSavingSale(false)
        }
    }

    return (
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
                        onChange={e => setSelectedMedicine(e.target.value)}
                    >
                        <option value="">Choose medicine</option>
                        {medicines.map(medicine => (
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
                        onChange={e => setSaleQuantity(e.target.value)}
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
                        {saleCart.map(item => (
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
                                            setSaleCart(current =>
                                                current.filter(
                                                    cartItem => cartItem.medicine !== item.medicine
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

            <div className="row g-3 mt-3 mb-3">
                <div className="col-md-6">
                    <label className="form-label">Payment Method</label>
                    <select
                        className="form-select"
                        value={paymentMethod}
                        onChange={e => setPaymentMethod(e.target.value)}
                    >
                        <option value="CASH">Cash</option>
                        <option value="MPESA">M-Pesa</option>
                    </select>
                </div>
                {paymentMethod === 'MPESA' && (
                    <div className="col-md-6">
                        <label className="form-label">M-Pesa Phone Number</label>
                        <input
                            type="tel"
                            className="form-control"
                            placeholder="2547XXXXXXXX"
                            value={mpesaPhone}
                            onChange={e => setMpesaPhone(e.target.value)}
                        />
                    </div>
                )}
            </div>
            <div className="d-flex justify-content-between align-items-center mt-4">
                <h5>Total: KSh {saleTotal.toFixed(2)}</h5>
                <button
                    type="button"
                    className="btn btn-primary"
                    disabled={savingSale || saleCart.length === 0}
                    onClick={handleSaleSubmit}
                >
                    {savingSale
                        ? 'Processing...'
                        : paymentMethod === 'MPESA'
                            ? 'Send M-Pesa Request'
                            : 'Complete Cash Sale'}
                </button>
            </div>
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
                                {sales.map(sale => (
                                    <tr key={sale.id}>
                                        <td>#{sale.id}</td>
                                        <td>
                                            {sale.created_at
                                                ? new Date(sale.created_at).toLocaleString()
                                                : '—'}
                                        </td>
                                        <td>{sale.items?.length ?? 0}</td>
                                        <td>{sale.payment_method}</td>
                                        <td>{sale.payment_status}</td>
                                        <td>
                                            KSh {Number(sale.total_amount || 0).toFixed(2)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    )
}
export default Sales
