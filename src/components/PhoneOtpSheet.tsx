import { useState } from 'react';
import { ArrowLeft, LockKeyhole, Phone } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

interface Props {
  phoneHint?: string;
  requiredPhone?: string;
  onAuthenticated: (phone: string, userId: string) => void;
  onClose: () => void;
}

function normalizePhone(value: string) {
  const digits = value.replace(/\D/g, '');
  const national = digits.startsWith('91') && digits.length === 12 ? digits.slice(2) : digits;
  return national.length === 10 ? `+91${national}` : '';
}

export default function PhoneOtpSheet({ phoneHint = '', requiredPhone, onAuthenticated, onClose }: Props) {
  const [phone, setPhone] = useState(phoneHint);
  const [otp, setOtp] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function sendOtp(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    const formattedPhone = normalizePhone(phone);
    if (!formattedPhone) {
      setError('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (requiredPhone && formattedPhone.slice(-10) !== requiredPhone) {
      setError('Verify the mobile number registered to this farmer profile.');
      return;
    }
    if (!isSupabaseConfigured) {
      onAuthenticated(formattedPhone.slice(-10), `local:${formattedPhone.slice(-10)}`);
      return;
    }
    setBusy(true);
    try {
      const { error: sendError } = await supabase.auth.signInWithOtp({ phone: formattedPhone });
      if (sendError) throw sendError;
      setPhone(formattedPhone);
      setSent(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not send the verification code.');
    } finally {
      setBusy(false);
    }
  }

  async function verifyOtp(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    const formattedPhone = normalizePhone(phone);
    if (!formattedPhone || !/^\d{6}$/.test(otp)) {
      setError('Enter the six-digit verification code sent to your phone.');
      return;
    }
    setBusy(true);
    try {
      const { data, error: verifyError } = await supabase.auth.verifyOtp({
        phone: formattedPhone,
        token: otp,
        type: 'sms',
      });
      if (verifyError) throw verifyError;
      if (!data.user || !data.session) throw new Error('Verification did not create an authenticated session.');
      onAuthenticated(formattedPhone.slice(-10), data.user.id);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not verify the code.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/55 sm:items-center sm:p-4">
      <section aria-labelledby="otp-title" aria-modal="true" className="w-full max-w-md rounded-t-3xl bg-white p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-3xl" role="dialog">
        <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-green-50 text-green-800"><LockKeyhole className="h-6 w-6" /></div>
        <h2 className="text-center text-xl font-extrabold text-stone-900" id="otp-title">{sent ? 'Verify your mobile number' : 'Continue with mobile'}</h2>
        <p className="mt-1 text-center text-sm text-stone-500">{sent ? `Enter the SMS code sent to ${phone}` : 'A one-time password keeps farm listings and saved farms tied to you.'}</p>
        {!isSupabaseConfigured && <p className="mt-4 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-900">Supabase is not configured. You can continue with local device storage; SMS verification becomes available after adding the Supabase environment variables.</p>}
        <form className="mt-5 space-y-3" onSubmit={(event) => void (sent ? verifyOtp(event) : sendOtp(event))}>
          {!sent ? (
            <label className="block text-xs font-bold text-stone-600">Mobile number
              <span className="mt-1.5 flex overflow-hidden rounded-xl border border-stone-200 bg-stone-50">
                <span className="flex items-center gap-1 border-r border-stone-200 px-3 text-sm font-bold text-stone-700"><Phone className="h-4 w-4" />+91</span>
                <input autoComplete="tel-national" autoFocus className="min-w-0 flex-1 bg-transparent px-3 py-3 text-sm outline-none" inputMode="numeric" maxLength={10} onChange={(event) => setPhone(event.target.value.replace(/\D/g, '').slice(-10))} placeholder="10-digit number" required value={phone.replace(/\D/g, '').slice(-10)} />
              </span>
            </label>
          ) : (
            <label className="block text-xs font-bold text-stone-600">6-digit OTP
              <input autoComplete="one-time-code" autoFocus className="mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-3 text-center text-lg tracking-[0.4em] outline-none focus:border-green-600" inputMode="numeric" maxLength={6} onChange={(event) => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))} required value={otp} />
            </label>
          )}
          {error && <p className="rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-800" role="alert">{error}</p>}
          <button className="w-full rounded-xl bg-[#174b2b] px-4 py-3 text-sm font-extrabold text-white disabled:opacity-50" disabled={busy} type="submit">{busy ? 'Please wait…' : sent ? 'Verify and continue' : isSupabaseConfigured ? 'Send OTP' : 'Continue locally'}</button>
        </form>
        <div className="mt-3 flex items-center justify-between">
          {sent ? <button className="inline-flex items-center gap-1 text-xs font-bold text-green-800" onClick={() => { setSent(false); setOtp(''); setError(''); }} type="button"><ArrowLeft className="h-3.5 w-3.5" />Change number</button> : <span />}
          <button className="text-xs font-semibold text-stone-500" onClick={onClose} type="button">Cancel</button>
        </div>
      </section>
    </div>
  );
}
