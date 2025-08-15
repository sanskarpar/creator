'use client'

import { useState } from 'react'
// For password hashing
import { auth, db } from '../../firebase'
import { signInWithEmailAndPassword, RecaptchaVerifier, signInWithPhoneNumber, ConfirmationResult } from 'firebase/auth'
import { collection, query, where, getDocs } from 'firebase/firestore'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function SignInPage() {
  const router = useRouter();
  const [tab, setTab] = useState<'email' | 'mobile'>('email')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [countryCode, setCountryCode] = useState('+91');
  const [mobile, setMobile] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [otp, setOtp] = useState('')
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null)
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [errorMsg, setErrorMsg] = useState('');

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      // Lookup user by username in Firestore
      const usersRef = collection(db, 'users');
      const q = query(usersRef, where('username', '==', username));
      const querySnapshot = await getDocs(q);
      if (querySnapshot.empty) {
        setErrorMsg('No user found with that username.');
        return;
      }
      // Assume first match
      const userData = querySnapshot.docs[0].data();
      if (!userData.password) {
        setErrorMsg('No password found for this username.');
        return;
      }
      // Hash entered password
      let hashedPassword = '';
      if (typeof window !== 'undefined') {
        const encoder = new TextEncoder();
        const data = encoder.encode(password);
        const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
        hashedPassword = Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('');
      }
      if (userData.password !== hashedPassword) {
        setErrorMsg('Incorrect password.');
        return;
      }
      // Success: set localStorage and redirect
      if (typeof window !== 'undefined') {
        localStorage.setItem('loggedIn', 'true');
        localStorage.setItem('uid', querySnapshot.docs[0].id);
        localStorage.setItem('username', userData.username);
      }
      router.push('/');
    } catch (error: any) {
      setErrorMsg(error.message);
    }
  }

  const setupRecaptcha = () => {
    // If recaptchaVerifier exists, reset it
    if ((window as any).recaptchaVerifier) {
      try {
        (window as any).recaptchaVerifier.clear();
      } catch {}
      (window as any).recaptchaVerifier = null;
    }
    (window as any).recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
      size: 'invisible',
      callback: (response: any) => {},
    })
  }

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setupRecaptcha();
    const appVerifier = (window as any).recaptchaVerifier;
    // Validate mobile number format (E.164)
    const fullMobile = countryCode + mobile.replace(/^0+/, '');
    const e164Regex = /^\+[1-9]\d{1,14}$/;
    if (!e164Regex.test(fullMobile)) {
      setErrorMsg('Please enter a valid mobile number.');
      return;
    }
    try {
      const confirmation = await signInWithPhoneNumber(auth, fullMobile, appVerifier);
      setConfirmationResult(confirmation);
      setOtpSent(true);
    } catch (error: any) {
      setErrorMsg(error.message);
    }
  }  

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg('');
    if (!confirmationResult) return
    try {
      await confirmationResult.confirm(otp)
      // Save logged in state and redirect
      if (typeof window !== 'undefined') {
        localStorage.setItem('loggedIn', 'true');
        localStorage.setItem('username', mobile);
      }
      router.push('/');
    } catch (error: any) {
      setErrorMsg('Invalid OTP. Please try again.');
    }
  }

  // Update OTP value when digits change
  const handleOtpChange = (value: string, idx: number) => {
    if (!/^\d?$/.test(value)) return; // Only allow single digit
    const newDigits = [...otpDigits];
    newDigits[idx] = value;
    setOtpDigits(newDigits);
    setOtp(newDigits.join(''));
    // Auto-focus next box if filled
    if (value && idx < 5) {
      const nextInput = document.getElementById(`otp-box-${idx + 1}`);
      if (nextInput) (nextInput as HTMLInputElement).focus();
    }
    // Auto-focus previous box if deleted
    if (!value && idx > 0) {
      const prevInput = document.getElementById(`otp-box-${idx - 1}`);
      if (prevInput) (prevInput as HTMLInputElement).focus();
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

      {/* Right side - Login form with tabs */}
      <div className="flex-[0.7] bg-gray-50 flex items-center justify-center px-8">
        <div className="w-full max-w-sm space-y-8">
          {/* Inline error message */}
          {errorMsg && (
            <div className="mb-2 text-center text-red-600 text-sm font-medium">{errorMsg}</div>
          )}
          <div>
            <h2 className="text-3xl font-bold text-gray-900 mb-8">Login</h2>
            {/* Tabs */}
            <div className="flex mb-6">
              <button
                className={`flex-1 py-2 font-medium border-b-2 transition-colors ${tab === 'email' ? 'border-black text-black' : 'border-gray-300 text-gray-500'}`}
                onClick={() => { setTab('email'); setOtpSent(false); }}
                type="button"
              >
                Username & Password
              </button>
              <button
                className={`flex-1 py-2 font-medium border-b-2 transition-colors ${tab === 'mobile' ? 'border-black text-black' : 'border-gray-300 text-gray-500'}`}
                onClick={() => { setTab('mobile'); }}
                type="button"
              >
                Mobile & OTP
              </button>
            </div>
          </div>

          {/* Email Sign In Tab */}
          {tab === 'email' && (
            <form onSubmit={handleEmailSignIn} className="space-y-6">
              <div>
                <input
                  type="text"
                  placeholder="Username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full px-0 py-3 text-gray-900 placeholder-gray-500 bg-transparent border-0 border-b-2 border-gray-300 focus:border-black focus:outline-none focus:ring-0 transition-colors"
                  required
                />
              </div>
              <div>
                <input
                  type="password"
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-0 py-3 text-gray-900 placeholder-gray-500 bg-transparent border-0 border-b-2 border-gray-300 focus:border-black focus:outline-none focus:ring-0 transition-colors"
                  required
                />
              </div>
              <div className="pt-4">
                <button
                  type="submit"
                  className="w-full py-3 px-4 bg-black text-white font-medium hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-2 transition-colors"
                >
                  Login with Username
                </button>
              </div>
            </form>
          )}

          {/* Mobile OTP Sign In Tab */}
          {tab === 'mobile' && (
            <form onSubmit={otpSent ? handleVerifyOtp : handleSendOtp} className="space-y-6">
              <div className="flex gap-2 items-center">
                <select
                  value={countryCode}
                  onChange={e => setCountryCode(e.target.value)}
                  className="px-2 py-3 border-b-2 border-gray-300 bg-transparent text-black focus:border-black focus:outline-none"
                  disabled={otpSent}
                  style={{ minWidth: '120px' }}
                >
                  {require('../../countryOptions').countryOptions.map((opt: { value: string; flag: string }) => (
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
                      id={`otp-box-${idx}`}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={e => handleOtpChange(e.target.value, idx)}
                      className="w-12 h-12 text-center text-2xl border-2 border-black text-black focus:border-black focus:outline-none transition-colors bg-white"
                      style={{ fontFamily: '"Albert Sans", sans-serif' }}
                      autoFocus={idx === 0}
                    />
                  ))}
                </div>
              )}
              <div id="recaptcha-container"></div>
              <div className="pt-4">
                <button
                  type="submit"
                  className="w-full py-3 px-4 bg-black text-white font-medium hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-2 transition-colors"
                >
                  {otpSent ? 'Verify OTP & Login' : 'Send OTP'}
                </button>
              </div>
            </form>
          )}

          <div className="text-center">
            <span className="text-gray-600">Don't have an account? </span>
            <Link 
              href="/signup" 
              className="text-black hover:underline font-medium"
            >
              Sign Up
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}