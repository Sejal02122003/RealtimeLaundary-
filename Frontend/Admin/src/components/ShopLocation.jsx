import { hasMapsKey } from '../../../User/src/api/maps.js'
import LocationPicker from '../../../User/src/components/LocationPicker.jsx'

const toPoint = (shop) => {
  const point = { lat: Number(shop?.lat), lng: Number(shop?.lng) }
  return shop?.lat && shop?.lng && Number.isFinite(point.lat + point.lng) ? point : undefined
}

/** The shop's position on the map, which trip distances are measured from. */
export default function ShopLocation({ shop, roadDistance, onChange }) {
  const bind = (name) => ({
    value: shop?.[name] ?? '',
    onChange: (e) => onChange({ [name]: e.target.value }),
  })
  const coordinate = { type: 'number', step: 'any', inputMode: 'decimal' }

  return (
    <section className="card block">
      <h2>Shop location</h2>
      <p className="hint">
        Trip distance is measured one way, from here to the customer.{' '}
        {roadDistance
          ? 'Google road distance is on.'
          : 'No Google server key is set, so distances are straight-line estimates between map pins.'}
      </p>
      {hasMapsKey && (
        <LocationPicker
          initial={toPoint(shop)}
          onPick={({ location, line }) =>
            onChange({ ...location, ...(line && { address: line.slice(0, 200) }) })
          }
        />
      )}
      <div className="billing__fields">
        <label className="field">
          Latitude
          <input {...coordinate} min={-90} max={90} placeholder="22.7533" {...bind('lat')} />
        </label>
        <label className="field">
          Longitude
          <input {...coordinate} min={-180} max={180} placeholder="75.8937" {...bind('lng')} />
        </label>
        <label className="field billing__wide">
          Shop address (for your reference)
          <input maxLength={200} {...bind('address')} />
        </label>
      </div>
    </section>
  )
}
