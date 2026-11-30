import { useState } from 'react'
import { api } from '../api/client.js'
import { Redirect, useRouter } from '../routes/router.jsx'
import { useStore } from '../context/store.jsx'
import { useToast } from '../components/Toast.jsx'
import FlowHeader from '../components/FlowHeader.jsx'

export default function Verify() {
  const { navigate } = useRouter()
  const { pending, actions } = useStore()
  const showToast = useToast()
  const [otp, setOtp] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (!pending) return <Redirect to="/" />
  const { phone, name, referralCode, demoOtp } = pending

  const handleSubmit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const { token } = await api('/auth/verify', {
        method: 'POST',
        body: { phone, otp, name, referralCode },
      })
      navigate('/home', { replace: true, onUpdate: () => actions.signIn(token) })
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  const resend = async () => {
    try {
      await api('/auth/otp', { method: 'POST', body: { phone } })
      showToast('A new OTP has been sent')
      setError('')
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <main className="screen">
      <FlowHeader title="Verify OTP" fallback="/" />
      <form className="screen__form" onSubmit={handleSubmit} noValidate>
        <div className="screen__scroll">
          <p className="muted">
            Enter the 4-digit code for <strong>+91 {phone}</strong>
          </p>
          <input
            className="otp-input"
            aria-label="4-digit OTP"
            aria-invalid={Boolean(error)}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={4}
            placeholder="••••"
            autoFocus
            value={otp}
            onChange={(e) => {
              setOtp(e.target.value.replace(/\D/g, ''))
              setError('')
            }}
          />
          {error && (
            <p className="form__error" role="alert">
              {error}
              {error.includes('Create one') && (
                <>
                  {' '}
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => navigate('/signup', { replace: true })}
                  >
                    Sign up now ›
                  </button>
                </>
              )}
            </p>
          )}
          {demoOtp && <p className="note">Demo mode: no message is sent. Use {demoOtp}.</p>}
          <button type="button" className="text-button text-button--start" onClick={resend}>
            Resend OTP
          </button>
        </div>
        <footer className="screen__footer">
          <button type="submit" className="primary-button" disabled={otp.length < 4 || busy}>
            Verify and continue
          </button>
        </footer>
      </form>
    </main>
  )
}
