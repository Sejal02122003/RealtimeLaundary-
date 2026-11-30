# Realtime Driver

The driver app: OTP login, identity verification, today's pickups and deliveries, and earnings.

## Run it

Start the backend:

```bash
cd Backend
npm install
npm run seed:demo     # demo data for this app and the admin panel, run once
npm run dev           # http://localhost:5000
```

Then the frontend, in a second terminal. One server runs all three apps:

```bash
cd Frontend
npm install
npm run dev
```

Open http://localhost:5173/driver/.

## Demo accounts

| Mobile number | Driver | State |
| --- | --- | --- |
| 99887 76655 | Ravi Kumar | Approved, has jobs |
| 99887 76656 | Mohit Sharma | Verification half done |

- Login OTP: `1234` (demo mode, on only with `npm run dev`)
- Customer OTPs: `7305` for delivery FF-1042, `1234` for all other trips

Run `npm run seed:demo` again to reset the demo data. It replaces demo records only.

## Pay

Trip fees and commission are set by the admin. A trip pays a rate per kilometre, measured one way between the shop and the customer. Each request shows what the driver will receive, and *History* shows fees, commission, GST, the amount waiting to be paid and past payments. Payments are made outside the app and recorded by the admin.

## Live location and requests

While a driver is online, the app sends their position every 15 seconds. The nearest driver in the order's zone, or within the search radius, is offered each trip and has a set time to answer. The app must stay open: browsers stop sharing location when it is closed or the screen is off. Phones need an `https` address (`localhost` is the only exception).

A driver sees the customer's live position on a trip when the customer chooses to share it.

## Identity verification

| Step | What the driver gives |
| --- | --- |
| Personal details | Date of birth (18 or older), address, PIN code, emergency number |
| Selfie photo | A photo from the front camera |
| Identity proof | Aadhaar, PAN, Voter ID or passport: number and photos |
| Driving licence | Number, expiry date, front and back |
| Vehicle registration | Vehicle type, number plate, RC photo |

The application moves through `draft`, `submitted`, then `approved`, `changes_requested` or `rejected`. Documents are locked while an admin reviews them. The rules are in `Backend/src/services/verification.js`.

- **Aadhaar:** only the last four digits of the number are saved. The uploaded photos still show whatever is on the card, so ask for a masked Aadhaar.
- **Licence expiry:** drivers are warned 30 days ahead. An expired licence stops them going online, accepting requests and being assigned, until an admin verifies the new one.
- **Re-verification:** an admin can send an approved driver back to redo chosen documents. Drivers approved before this flow stay approved and can be sent back when needed.
- **Manual checks:** nothing is matched against government records, and faces are compared by the admin.

## Approving a driver

Use the Drivers page in the [admin panel](../Admin/README.md). Without the panel, a driver who has submitted can be approved after checking the files in `Backend/uploads`:

```bash
cd Backend
npm run driver:approve -- 9988776656
```

## API

All routes are under `/api/driver`. Everything except `auth/otp`, `auth/login` and `auth/register` needs `Authorization: Bearer <token>`.

| Method and path | Purpose |
| --- | --- |
| `POST auth/otp` | Send a login OTP |
| `POST auth/login`, `auth/register`, `auth/logout` | Sessions |
| `GET me` | Profile, document and verification status |
| `PUT me/personal` | Personal details |
| `POST me/documents/:type` | Upload `selfie`, `identity`, `licence` or `registration` (`front`, `back` and details) |
| `GET me/documents/:type/:side` | The driver's own `front` or `back` file |
| `POST me/submit` | Send for verification, with `consent: true` |
| `PATCH me/online` | Online switch |
| `POST me/location` | Live position while online; returns the current zone |
| `GET jobs/dashboard`, `jobs/:id` | Today's jobs, one job |
| `POST jobs/:id/accept`, `decline` | Answer a new request |
| `POST jobs/:id/complete` | Photo, customer OTP and count or cash |
| `POST jobs/:id/missed` | Report a job that could not be done |
| `GET history` | Earnings, cash to deposit, completed jobs |

## Before production

- Connect an SMS provider in `Backend/src/utils/otp.js`. Without one, logins fail unless demo mode is on.
- Move uploads to durable, encrypted storage; identity documents are saved as plain files on the server's disk.
- Publish a privacy notice and decide how long documents are kept.
- Jobs are created when an admin assigns an order to a driver.
- Set `VITE_API_URL` to the backend's address when building the app.
