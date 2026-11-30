import { useEffect, useState } from 'react'
import { api } from '../api/client.js'
import { useRouter } from '../routes/router.jsx'
import { useStore } from '../context/store.jsx'
import Basket from '../components/Basket.jsx'
import Icon from '../components/Icon.jsx'
import Logo from '../components/Logo.jsx'
import Sheet from '../components/Sheet.jsx'
import Policies from '../components/Policies.jsx'
import './SignIn.css'

const phoneDigits = (value) => value.replace(/[\s-]/g, '').replace(/^\+91/, '')

/** Whose network the referral code belongs to, looked up as it is typed. */
function useReferrer(code) {
  const [referrer, setReferrer] = useState(null)

  useEffect(() => {
    setReferrer(null)
    if (code.length < 5) return undefined
    let cancelled = false
    const timer = setTimeout(() => {
      api(`/auth/referrer?code=${encodeURIComponent(code)}`)
        .then(({ name }) => !cancelled && setReferrer(name))
        // The code is checked again when the account is created.
        .catch(() => {})
    }, 300)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [code])

  return referrer
}

export default function SignIn() {
  const { pathname, query, navigate, back } = useRouter()
  const isSignUp = pathname === '/signup'
  const { actions } = useStore()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [referralCode, setReferralCode] = useState(() => query.get('ref')?.toUpperCase() ?? '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [showPolicies, setShowPolicies] = useState(false)

  const referrer = useReferrer(isSignUp ? referralCode : '')

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isSignUp && name.trim().length < 2) return setError('Enter your name')
    const number = phoneDigits(phone)
    if (!/^[6-9]\d{9}$/.test(number)) return setError('Enter a valid 10-digit mobile number')

    setError('')
    setBusy(true)
    try {
      const { demoOtp } = await api('/auth/otp', { method: 'POST', body: { phone: number } })
      const details = isSignUp ? { name: name.trim(), referralCode } : {}
      navigate('/verify', {
        onUpdate: () => actions.startLogin({ phone: number, demoOtp, ...details }),
      })
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
    return undefined
  }

  const edit = (setter) => (event) => {
    setter(event.target.value)
    setError('')
  }

  return (
    <main className="screen signin">
      <header className="signin__hero">
        <button type="button" className="signin__back" aria-label="Back" onClick={() => back('/')}>
          <Icon name="back" size={22} strokeWidth={2.4} />
        </button>
        <Logo />
        <Basket className="signin__art" sparkle />
      </header>

      <form className="signin__form" onSubmit={handleSubmit} noValidate>
        <h1>{isSignUp ? 'Create your account' : 'Welcome back'}</h1>
        <p className="signin__intro">We will send you a one-time code.</p>

        {isSignUp && (
          <>
            <label htmlFor="name">Full name</label>
            <input
              id="name"
              className="field"
              autoComplete="name"
              maxLength={40}
              placeholder="Your name"
              value={name}
              onChange={edit(setName)}
            />
          </>
        )}

        <label htmlFor="phone">Mobile number</label>
        <input
          id="phone"
          className="field"
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          maxLength={15}
          placeholder="10-digit mobile number"
          value={phone}
          onChange={edit(setPhone)}
        />

        {isSignUp && (
          <>
            <label htmlFor="referral">Referral code (optional)</label>
            <input
              id="referral"
              className="field field--referral"
              type="text"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck="false"
              maxLength={12}
              placeholder="ENTER CODE"
              value={referralCode}
              onChange={(e) => {
                setReferralCode(e.target.value.toUpperCase().trim())
                setError('')
              }}
            />

            <div aria-live="polite">
              {referrer && (
                <p className="signin__referrer">
                  <CheckIcon />
                  You are joining {referrer}&apos;s network
                </p>
              )}
            </div>
          </>
        )}

        {error && (
          <p className="signin__error" role="alert">
            {error}
          </p>
        )}

        <div className="signin__footer">
          <button type="submit" className="primary-button" disabled={busy}>
            {busy ? <span className="spinner" aria-label="Please wait" /> : 'Send OTP'}
          </button>
          <p>
            {isSignUp ? 'Already registered? ' : 'New here? '}
            <button
              type="button"
              onClick={() => navigate(isSignUp ? '/signin' : '/signup', { replace: true })}
            >
              {isSignUp ? 'Log in' : 'Create an account'}
            </button>
          </p>
          <p>
            By continuing you accept the{' '}
            <button type="button" onClick={() => setShowPolicies(true)}>
              Terms
            </button>{' '}
            and{' '}
            <button type="button" onClick={() => setShowPolicies(true)}>
              Privacy Policy
            </button>
          </p>
        </div>
      </form>

      <Sheet open={showPolicies} title="Terms and privacy" onClose={() => setShowPolicies(false)}>
        <Policies />
      </Sheet>
    </main>
  )
}

function CheckIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 12.5l5 5L20 6.5" />
    </svg>
  )
}
