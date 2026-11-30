import { useEffect, useRef } from 'react'
import { useRouter } from '../routes/router.jsx'
import { useArea, useDefaultAddress, useStore } from '../context/store.jsx'
import { CATEGORIES } from '../data/data.js'
import { formatRupees, priceCart } from '../utils/utils.js'
import FlowHeader from '../components/FlowHeader.jsx'

export default function Items() {
  const { navigate } = useRouter()
  const { booking, catalog, customer, actions, reload } = useStore()
  const defaultAddress = useDefaultAddress()
  const area = useArea(
    customer.addresses.find((a) => a.id === booking.addressId) ?? defaultAddress,
  )
  const activeChip = useRef(null)

  // Fetches the latest prices each time the list is opened.
  useEffect(() => {
    reload()
  }, [reload])

  const sold = CATEGORIES.filter((c) => catalog.services.some((s) => s.category === c.id))
  const category = sold.find((c) => c.id === booking.category) ?? sold[0]
  const { count, subtotal } = priceCart(booking.cart, catalog.services)
  const short = area.minOrder - subtotal

  useEffect(() => {
    activeChip.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [category?.id])

  return (
    <main className="screen">
      <FlowHeader title="Choose items" step={1} fallback="/home" />

      <div className="chips" role="group" aria-label="Service type">
        {sold.map((c) => (
          <button
            key={c.id}
            ref={c.id === category.id ? activeChip : null}
            type="button"
            aria-pressed={c.id === category.id}
            onClick={() => actions.setBooking({ category: c.id })}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="screen__scroll">
        {!category ? (
          <div className="empty">
            <p>No services are available right now. Please check back soon.</p>
          </div>
        ) : (
          <>
            <p className="muted items__note">{category.note}</p>
            <ul className="items" key={category.id}>
              {catalog.services
                .filter((item) => item.category === category.id)
                .map((item) => {
                  const qty = booking.cart[item.id] ?? 0
                  return (
                    <li key={item.id} className="card item">
                      <div>
                        <h2>{item.name}</h2>
                        <p className="item__price">
                          <strong>{formatRupees(item.price)}</strong> / {item.unit}
                        </p>
                      </div>
                      {qty > 0 ? (
                        <div className="stepper">
                          <button
                            type="button"
                            aria-label={`Remove one ${item.name}`}
                            onClick={() => actions.setQuantity(item.id, qty - 1)}
                          >
                            −
                          </button>
                          <output aria-label={`${item.name} quantity`}>{qty}</output>
                          <button
                            type="button"
                            aria-label={`Add one ${item.name}`}
                            onClick={() => actions.setQuantity(item.id, qty + 1)}
                          >
                            +
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          className="item__add"
                          aria-label={`Add ${item.name}`}
                          onClick={() => actions.setQuantity(item.id, 1)}
                        >
                          Add
                        </button>
                      )}
                    </li>
                  )
                })}
            </ul>
          </>
        )}
      </div>

      <footer className="screen__footer">
        <button
          type="button"
          className="primary-button cart-bar"
          disabled={count === 0 || short > 0}
          onClick={() => navigate('/schedule')}
        >
          {count === 0 ? (
            'Add items to continue'
          ) : short > 0 ? (
            `Add ${formatRupees(short)} more to continue`
          ) : (
            <>
              <span>
                <small>
                  {count} {count === 1 ? 'item' : 'items'} selected
                </small>
                {formatRupees(subtotal)}
              </span>
              <span>Schedule pickup ›</span>
            </>
          )}
        </button>
      </footer>
    </main>
  )
}
