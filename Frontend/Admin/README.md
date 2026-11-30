# FreshFold Admin

The admin panel: dashboard, orders, customers, drivers, services and pricing, referral network, finance, reports and notifications.

## Run it

Start the backend:

```bash
cd Backend
npm install
npm run seed:demo                            # demo data, run once
npm run admin:create -- you@example.com      # asks for a password (10+ characters)
npm run dev                                  # http://localhost:5000
```

Then the frontend, in a second terminal. One server runs all three apps:

```bash
cd Frontend
npm install
npm run dev
```

Open http://localhost:5173/admin/.

Run `admin:create` again with the same email to reset a password.

`seed:demo` writes to the database in `Backend/.env`. Running it again replaces the demo records only. It refuses to run when `NODE_ENV` is `production`.

## Fees, GST and commission

All rates are set on the **Fees, GST & commission** page. They start at zero with GST off, and changes apply only to new orders and new trips.

| Setting | Effect |
| --- | --- |
| Platform fee, delivery fee | Added to each customer bill. Delivery can be free above an item total |
| Charge GST | Needs a GSTIN and business details. GST is added to services and fees as CGST + SGST |
| Rate per km, commission % | A trip fee is the distance × the rate per km, set separately for pickup and delivery. The driver receives it less commission, less GST on the commission |
| Shop location | Where trip distances are measured from (one way to the customer). Required when a per-km rate is set |
| Before assigning | Both rates and a measurable (or typed) distance are needed, otherwise the assignment is refused |

Distances use Google road distance when `GOOGLE_MAPS_SERVER_KEY` is set in `Backend/.env.local` (a server key with the **Routes API** and billing enabled; not the browser key). Without it, or if Google fails, the straight line between the map pins × 1.3 is used. If neither works (no map pin and no key, or more than 100 km), the admin types the distance when assigning.

- **Invoices:** a delivered order that was billed with GST gets a numbered tax invoice, such as `FF26-27/000001`.
- **Referral commission:** calculated on the service value after offers, never on fees or GST, and reduced for refunds.
- **Finance & payouts:** *Revenue & GST* shows totals for any dates. *Driver payouts* lists what each driver is owed and records payments you make outside the app.
- **Reports:** *GST invoices* and *Driver earnings* download as CSV.
- **Not covered:** credit notes for refunds, IGST for other states, TDS or TCS, and netting a driver's cash against their pay. Confirm rates and filings with an accountant.

The money rules are in `Backend/src/services/billing.js`.

## Service zones and live dispatch

**Service zones:** draw each area on the map. A zone can have its own delivery fee, minimum order, driver rates per km, shop and pickup times; anything left empty follows the general setting. Where zones overlap, the smaller one applies. Orders from addresses outside every zone (or without a map pin) are accepted, marked *Outside*, and assigned by hand. With no zones, nothing is marked.

**Automatic assignment** (Live map & dispatch): each trip is offered to the nearest online driver with a live location who is inside the order's zone or the search radius. Distance is measured to the customer for pickups and to the shop for deliveries. A declined or unanswered request goes to the next driver; an unanswered driver is asked again after 10 minutes.

| Setting | Default |
| --- | --- |
| Search radius | 5 km |
| Time to answer | 120 seconds |
| Search starts before the pickup time (on the pickup or delivery day) | 60 minutes |

The order panel says why a driver has not been found, and **Send to nearest driver now** skips the wait. A trip reported as missed is not re-sent automatically. The rules are in `Backend/src/services/dispatch.js`; the server checks every 10 seconds, so run one copy of the backend.

Live positions come from the apps, over HTTPS or `localhost`, only while they are open. A position older than 2 minutes is ignored.

## Verifying drivers

Open a driver from the Drivers page. For each document, view the photos, tick the checks and choose **Verify**, or **Reject** with a reason the driver sees. Then:

- **Approve driver** is available once all four documents are verified.
- **Send back for changes** asks the driver to fix rejected items and submit again.
- **Reject application** closes it until you allow them to apply again.

Renewed documents from approved drivers appear in their own list. The page warns when another account uses the same licence number, ID number or number plate (Aadhaar numbers are not compared), and keeps a history of every upload and decision.

Admin routes: `GET drivers/:id`, `POST drivers/:id/documents/:type/review`, and `POST drivers/:id/approve`, `request-changes`, `reject`, `reverify`.

## How it connects to the driver app

| Admin does | Driver sees or does | Order becomes |
| --- | --- | --- |
| Assigns a pickup driver | New request | Pickup assigned |
| | Declines, or reports missed | Booking confirmed, unassigned |
| | Confirms pickup with photo and OTP | Picked up |
| Marks it ready, assigns a delivery driver | New request | Ready for delivery |
| | Accepts | Out for delivery |
| | Completes with photo and OTP | Delivered |

## Referral commissions

Nothing is calculated until the rules are saved on the Referral network page. After that, each delivered order creates pending commissions up the sponsor chain. Approving one adds it to the member's wallet.

## What is not connected

- **Online payment:** there is no payment gateway, so customers pay by cash on delivery or wallet.
- **Push notifications:** messages and the automatic switches are saved, but nothing is delivered to phones.
- **Payments:** approving a withdrawal updates the wallet and records the payout. Send the money separately.

## API

All routes are under `/api/admin`. Everything except `auth/login` needs `Authorization: Bearer <token>`. The route files are in `Backend/src/routes/admin`.

Set `VITE_API_URL` to the backend's address when building the panel for deployment.
