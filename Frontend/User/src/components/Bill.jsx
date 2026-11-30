import { formatRupees } from '../utils/utils.js'

const round = (value) => Math.round(value * 100) / 100

/** The bill of a quote or an order: items, offer, fees, GST and the total. */
export default function Bill({ items = [], bill }) {
  const { gst } = bill
  const cgst = round((gst.serviceCgst ?? 0) + (gst.feeCgst ?? 0))
  const sgst = round((gst.serviceSgst ?? 0) + (gst.feeSgst ?? 0))
  const signed = (amount) => `${amount < 0 ? '− ' : ''}${formatRupees(amount)}`
  const freeDelivery = bill.freeDeliveryAbove > 0 && bill.subtotal >= bill.freeDeliveryAbove

  // [label, shown value, style]
  const rows = [
    ['Item total', formatRupees(bill.subtotal), 'bill__subtotal'],
    bill.discount > 0 && [`Offer ${bill.offerCode}`, signed(-bill.discount), 'bill__offer'],
    bill.platformFee > 0 && ['Platform fee', formatRupees(bill.platformFee), 'bill__muted'],
    bill.deliveryFee > 0 && ['Delivery fee', formatRupees(bill.deliveryFee), 'bill__muted'],
    freeDelivery && bill.deliveryFee === 0 && ['Delivery fee', 'Free', 'bill__offer'],
    gst.enabled && ['CGST', formatRupees(cgst), 'bill__muted'],
    gst.enabled && ['SGST', formatRupees(sgst), 'bill__muted'],
    !gst.enabled && bill.tax > 0 && ['Taxes', formatRupees(bill.tax), 'bill__muted'],
    bill.roundOff !== 0 && ['Round off', signed(bill.roundOff), 'bill__muted'],
    ['Total', formatRupees(bill.total), 'bill__total'],
  ].filter(Boolean)

  return (
    <dl className="card bill">
      {items.map((item) => (
        <div key={item.name}>
          <dt>
            {item.name} × {item.qty}
          </dt>
          <dd>{formatRupees(item.amount)}</dd>
        </div>
      ))}
      {rows.map(([label, value, style]) => (
        <div key={label} className={style}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}
