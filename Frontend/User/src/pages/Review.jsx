import { useCallback, useEffect, useState } from 'react'
import { Redirect, useRouter } from '../routes/router.jsx'
import { useArea, useStore } from '../context/store.jsx'
import { useResource } from '../hooks/useResource.js'
import { PAYMENT_METHODS } from '../data/data.js'
import { formatRupees, getSchedule, longDate, priceCart } from '../utils/utils.js'
import Bill from '../components/Bill.jsx'
import AreaNote from '../components/AreaNote.jsx'
import FlowHeader from '../components/FlowHeader.jsx'
import LoadState from '../components/LoadState.jsx'

export default function Review() {
  const { navigate } = useRouter()
  const { booking, catalog, customer, request, actions } = useStore()
  const wallet = useResource('/wallet')
  // The server works out the bill, so offers, fees and GST are always current.
  const [quote, setQuote] = useState({ data: null, error: null })
  const [placing, setPlacing] = useState(false)
  const [error, setError] = useState('')
  // Kept as it was on arrival: placing the order empties the basket.
  const [cart] = useState(() => priceCart(booking.cart, catalog.services))

  const address = customer.addresses.find((a) => a.id === booking.addressId)
  const area = useArea(address)

  const loadQuote = useCallback(async () => {
    setQuote((q) => ({ ...q, error: null }))
    try {
      const items = cart.lines.map(({ id, qty }) => ({ id, qty }))
      // Charges depend on the zone of the pickup address.
      const body = { items, addressId: booking.addressId }
      setQuote({ data: await request('/quote', { method: 'POST', body }), error: null })
    } catch (err) {
      setQuote({ data: null, error: err })
    }
  }, [cart, booking.addressId, request])

  useEffect(() => {
    if (cart.count) loadQuote()
  }, [cart, loadQuote])

  if (!cart.count) return <Redirect to="/home" />

  const { date, slot, deliveryDate } = getSchedule(booking, area.slots)
  if (!address || !slot) return <Redirect to="/schedule" />

  const bill = quote.data?.bill
  const balance = wallet.data?.wallet.balance ?? 0
  const walletShort = !bill || balance < bill.total
  const allowed = { cod: catalog.rules.codEnabled, wallet: !walletShort }
  const payment = allowed[booking.payment] ? booking.payment : Object.keys(allowed).find((m) => allowed[m])
  const notes = {
    cod: allowed.cod ? 'Pay the driver when clothes arrive' : 'Not available right now',
    wallet: `Balance ${formatRupees(balance)}${bill && walletShort ? ' · Not enough' : ''}`,
  }

  const placeOrder = async () => {
    setPlacing(true)
    setError('')
    try {
      const { order } = await request('/orders', {
        method: 'POST',
        body: {
          items: cart.lines.map(({ id, qty }) => ({ id, qty })),
          addressId: address.id,
          pickupDay: date,
          slot: slot.id,
          instructions: booking.instructions,
          payment,
          expectedTotal: bill.total,
        },
      })
      navigate(`/orders/${order.code}?new=1`, { replace: true, onUpdate: actions.clearBooking })
    } catch (err) {
      setError(err.message)
      setPlacing(false)
      // Prices or the balance may have changed.
      loadQuote()
      wallet.reload()
    }
  }

  return (
    <main className="screen">
      <FlowHeader title="Review & pay" step={3} fallback="/schedule" />

      <div className="screen__scroll">
        <section className="card summary">
          <h2>
            Pickup: {longDate(date)}, {slot.label}
          </h2>
          <p>
            Delivery: {longDate(deliveryDate)} · {address.label}, {address.area}
          </p>
        </section>

        <AreaNote area={area} />

        {!bill ? (
          <LoadState error={quote.error} onRetry={loadQuote} />
        ) : (
          <>
            <Bill items={quote.data.items} bill={bill} />
            {bill.deliveryFee > 0 && bill.freeDeliveryAbove > bill.subtotal && (
              <p className="note">
                Add items worth {formatRupees(bill.freeDeliveryAbove - bill.subtotal)} more for free
                delivery.
              </p>
            )}
          </>
        )}

        <fieldset className="payments" disabled={placing}>
          <legend className="section-title">Payment method</legend>
          {['cod', 'wallet'].map((id) => (
            <label key={id} className="payment">
              <input
                type="radio"
                name="payment"
                value={id}
                checked={payment === id}
                disabled={!allowed[id]}
                onChange={() => actions.setBooking({ payment: id })}
              />
              <span>
                <strong>{PAYMENT_METHODS[id].label}</strong>
                <small>{notes[id]}</small>
              </span>
            </label>
          ))}
        </fieldset>
        {error && (
          <p className="form__error" role="alert">
            {error}
          </p>
        )}
      </div>

      <footer className="screen__footer">
        <button
          type="button"
          className="primary-button"
          disabled={placing || !bill || !payment}
          onClick={placeOrder}
        >
          {placing ? (
            <>
              <span className="spinner" aria-hidden="true" /> Placing order…
            </>
          ) : !bill ? (
            'Calculating…'
          ) : !payment ? (
            'No payment method available'
          ) : (
            `Place order · ${formatRupees(bill.total)}`
          )}
        </button>
      </footer>
    </main>
  )
}
