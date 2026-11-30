import { Link } from '../routes/router.jsx'
import { useSession } from '../context/session.jsx'
import { useDriverLocation } from '../context/location.jsx'
import { useResource } from '../hooks/useResource.js'
import { initials, spacedPhone } from '../utils/utils.js'
import { STATE_TEXT, VEHICLE_TYPES, approvedAlerts, fullDate } from '../utils/verification.js'
import Header from '../components/Header.jsx'
import Icon from '../components/Icon.jsx'
import LoadState from '../components/LoadState.jsx'

export default function Profile() {
  const { data, error, reload } = useResource('/me')
  const { driver } = useSession()

  return (
    <main className="screen">
      <Header title="My profile" />
      {driver ? (
        <ProfileDetails driver={driver} />
      ) : (
        <div className="screen__scroll">
          <LoadState error={data ? null : error} onRetry={reload} />
        </div>
      )}
    </main>
  )
}

function ProfileDetails({ driver }) {
  const { signOut } = useSession()
  const { reply } = useDriverLocation()
  const { vehicle, personal, licence } = driver
  const alerts = driver.status === 'approved' ? approvedAlerts(driver) : []
  const status = STATE_TEXT[driver.verification.state]

  const rows = [
    ['Current zone', reply?.zone],
    ['Vehicle', VEHICLE_TYPES.find((v) => v.id === vehicle.type)?.label],
    ['Number plate', vehicle.plate],
    ['Licence valid until', licence.expiresOn && fullDate(licence.expiresOn)],
    ['Date of birth', personal.dob && fullDate(personal.dob)],
    ['Address', personal.complete && `${personal.address}, ${personal.city} ${personal.pincode}`],
    ['Emergency contact', personal.emergencyPhone && `+91 ${spacedPhone(personal.emergencyPhone)}`],
  ].filter(([, value]) => value)

  return (
    <div className="screen__scroll stagger">
      <div className="profile">
        <span className="avatar avatar--large">{initials(driver.name)}</span>
        <div>
          <h2>{driver.name}</h2>
          <p>+91 {spacedPhone(driver.phone)}</p>
        </div>
      </div>

      {alerts.map((alert) => (
        <p key={alert.text} className={`status status--${alert.tone} status--compact`}>
          {alert.text}
        </p>
      ))}

      <Link to="/verification" className={`step-row step-row--${status.tone}`}>
        <span className="step-row__icon">
          <Icon name="shield" />
        </span>
        <span className="step-row__text">
          <strong>Identity verification</strong>
          <span>{status.title}</span>
        </span>
        <Icon name="chevron" size={16} strokeWidth={2.4} />
      </Link>

      <h2 className="section-title">Details</h2>
      <dl className="card details">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>

      {/* Clearing the session sends the app back to the login screen. */}
      <button type="button" className="logout" onClick={signOut}>
        Log out
      </button>
    </div>
  )
}
