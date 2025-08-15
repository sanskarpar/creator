'use client'

import { useState, useEffect, useRef } from 'react'
// For password hashing
import { auth, db } from '../../firebase'
import { doc, setDoc, collection } from 'firebase/firestore'
import { useRouter } from 'next/navigation'
import { RecaptchaVerifier, signInWithPhoneNumber, ConfirmationResult } from 'firebase/auth'
import Link from 'next/link'
import { countryOptions } from '../../countryOptions'

export default function SignUpPage() {
  const router = useRouter();
  const [loggedIn, setLoggedIn] = useState(false);
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [countryCode, setCountryCode] = useState('+91')
  const [mobile, setMobile] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', ''])
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')

  // Only mobile OTP sign up

  // Use ref to persist verifier instance
  const recaptchaVerifierRef = useRef<any>(null);
  useEffect(() => {
    if (typeof window !== 'undefined' && !recaptchaVerifierRef.current) {
      recaptchaVerifierRef.current = new RecaptchaVerifier(auth, 'recaptcha-container', {
        size: 'invisible',
        callback: (response: any) => {},
      });
    }
  }, []);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setStatus('')
    if (password !== confirmPassword) {
      setError('Passwords do not match')
      return
    }
    // Validate mobile number format (E.164)
    const fullMobile = countryCode + mobile.replace(/^0+/, '')
    const e164Regex = /^\+[1-9]\d{1,14}$/
    if (!e164Regex.test(fullMobile)) {
      setError('Please enter a valid mobile number.')
      return
    }
  const appVerifier = recaptchaVerifierRef.current;
    try {
      const confirmation = await signInWithPhoneNumber(auth, fullMobile, appVerifier)
      setConfirmationResult(confirmation)
      setOtpSent(true)
      setStatus('OTP sent to mobile!')
    } catch (err: any) {
      setError(err.message)
    }
  }

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setStatus('')
    if (!confirmationResult) {
      setError('OTP confirmation not found.')
      return
    }
    const otp = otpDigits.join('')
    if (otp.length !== 6) {
      setError('Please enter the 6-digit OTP.')
      return
    }
    try {
      const result = await confirmationResult.confirm(otp)
      if (result.user) {
        // Hash password before saving
        let hashedPassword = '';
        if (typeof window !== 'undefined') {
          const encoder = new TextEncoder();
          const data = encoder.encode(password);
          const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
          hashedPassword = Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('');
        }
        // Save user details in Firestore
        const userRef = doc(collection(db, 'users'), result.user.uid);
        await setDoc(userRef, {
          uid: result.user.uid,
          username,
          mobile: countryCode + mobile.replace(/^0+/, ''),
          password: hashedPassword,
          createdAt: new Date().toISOString(),
        });
        setStatus('Mobile verified and user signed up!');
        setLoggedIn(true);
        // Save logged-in state (localStorage)
        if (typeof window !== 'undefined') {
          localStorage.setItem('loggedIn', 'true');
          localStorage.setItem('uid', result.user.uid);
        }
        // Redirect to home
        setTimeout(() => {
          router.push('/');
        }, 1000);
      }
    } catch (err: any) {
      setError(err.message);
    }
  }

  return (
    <div className="min-h-screen flex" style={{ fontFamily: '"Albert Sans", sans-serif' }}>
      {/* Add font-face for Albert Sans */}
      <style jsx global>{`
        @import url('https://fonts.googleapis.com/css2?family=Albert+Sans:wght@400;700&display=swap');
        body {
          font-family: 'Albert Sans', sans-serif !important;
        }
      `}</style>
      {/* Left side - Logo section */}
      <div className="flex-[1.3] bg-black flex items-center justify-center">
        <div className="relative">
          {/* Logo placeholder with X pattern */}
          <div className="w-64 h-64 border border-gray-400 flex items-center justify-center relative">
            {/* X pattern lines */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-full h-px bg-gray-400 absolute rotate-45"></div>
              <div className="w-full h-px bg-gray-400 absolute -rotate-45"></div>
            </div>
            <span className="text-white text-3xl font-light tracking-wider z-10 bg-black px-4">
              LOGO
            </span>
          </div>
        </div>
      </div>

      {/* Right side - Signup form */}
      <div className="flex-[0.7] bg-gray-50 flex items-center justify-center px-8">
        <div className="w-full max-w-sm space-y-8">
          <div>
            <h2 className="text-3xl font-bold text-gray-900 mb-8">Sign Up</h2>
          </div>



          {/* Mobile OTP Registration (with username and password) */}
          <form onSubmit={otpSent ? handleVerifyOtp : handleSendOtp} className="space-y-6 mt-8">
            {status && (
              <div className="text-green-600 text-center text-sm">{status}</div>
            )}
            {error && (
              <div className="text-red-600 text-center text-sm">{error}</div>
            )}
            <div>
              <input
                type="text"
                placeholder="Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
          className="w-full px-0 py-3 text-black placeholder-gray-500 bg-transparent border-0 border-b-2 border-gray-300 focus:border-black focus:outline-none focus:ring-0 transition-colors"
                required
                disabled={otpSent}
              />
            </div>
            <div>
              <input
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
          className="w-full px-0 py-3 text-black placeholder-gray-500 bg-transparent border-0 border-b-2 border-gray-300 focus:border-black focus:outline-none focus:ring-0 transition-colors"
                required
                disabled={otpSent}
              />
            </div>
            <div>
              <input
                type="password"
                placeholder="Confirm Password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
          className="w-full px-0 py-3 text-black placeholder-gray-500 bg-transparent border-0 border-b-2 border-gray-300 focus:border-black focus:outline-none focus:ring-0 transition-colors"
                required
                disabled={otpSent}
              />
            </div>
            <div className="flex gap-2 items-center">
              <select
                value={countryCode}
                onChange={e => setCountryCode(e.target.value)}
                className="px-2 py-3 border-b-2 border-gray-300 bg-transparent text-black focus:border-black focus:outline-none"
                disabled={otpSent}
                style={{ minWidth: '120px' }}
              >
                {countryOptions.map((opt: { value: string; flag: string }) => (
                    <option key={opt.value + opt.flag} value={opt.value}>
                      {opt.flag + ' ' + opt.value}
                    </option>
                ))}
              </select>
              <input
                type="tel"
                placeholder="Mobile Number"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                className="flex-1 px-0 py-3 text-gray-900 placeholder-gray-500 bg-transparent border-0 border-b-2 border-gray-300 focus:border-black focus:outline-none focus:ring-0 transition-colors"
                required
                disabled={otpSent}
              />
            </div>
            {otpSent && (
              <div className="flex gap-2 justify-center">
                {otpDigits.map((digit, idx) => (
                  <input
                    key={idx}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={e => {
                      const val = e.target.value.replace(/[^0-9]/g, '')
                      const newDigits = [...otpDigits]
                      newDigits[idx] = val
                      setOtpDigits(newDigits)
                      // Auto-focus next box
                      if (val && idx < 5) {
                        const next = document.getElementById(`otp-box-${idx+1}`)
                        if (next) (next as HTMLInputElement).focus()
                      }
                    }}
                    id={`otp-box-${idx}`}
            className="w-10 h-12 text-center text-xl border border-gray-300 rounded focus:border-black focus:outline-none text-black bg-white"
                    required
                  />
                ))}
              </div>
            )}
            <div id="recaptcha-container"></div>
            <div className="pt-4">
              <button
                type="submit"
                className="w-full py-3 px-4 bg-black text-white font-medium hover:bg-gray-900 focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-2 transition-colors"
              >
                {otpSent ? 'Verify OTP' : 'Sign Up'}
              </button>
            </div>
          </form>


          <div className="text-center">
            <span className="text-gray-600">Already have an account? </span>
            <Link 
              href="/signin" 
              className="text-black hover:text-gray-900 hover:underline font-medium"
            >
              Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
                

