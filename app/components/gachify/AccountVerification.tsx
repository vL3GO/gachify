import { useEffect, useRef, useState } from 'react';
import { verifyAccount, type GameKey, type GameProfile } from '../../lib/gachify';

export function AccountVerification({game, uid, server, onVerified}: {game: GameKey; uid: string; server: string; onVerified?: (profile: GameProfile | null) => void}) {
  const [profile, setProfile] = useState<GameProfile | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => {
    controller.current?.abort(); controller.current=null; setProfile(null); setError(''); setLoading(false); onVerified?.(null);
    return () => {controller.current?.abort();controller.current=null;};
    // A new account must invalidate any previous confirmation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game, uid, server]);
  useEffect(()=>{if(!profile)return;const timer=setTimeout(()=>{setProfile(null);onVerified?.(null);setError('انتهت صلاحية التحقق. تحقق من الحساب مرة أخرى.');},Math.max(0,60000-(Date.now()-profile.verifiedAt)));return()=>clearTimeout(timer);},[profile,onVerified]);
  async function verify() {
    controller.current?.abort(); const request = new AbortController(); controller.current = request;
    const timeout = setTimeout(() => request.abort(), 65000);
    setLoading(true); setError('');
    try {
      const result = await verifyAccount(game,uid,server,request.signal);
      if (request.signal.aborted) return;
      setProfile(result); onVerified?.(result);
    } catch (error) { if (!request.signal.aborted) setError(error instanceof Error ? error.message : 'تعذر التحقق.'); else if (controller.current === request) setError('انتهت مهلة التحقق. حاول مجددًا.'); }
    finally { clearTimeout(timeout); if (controller.current === request) setLoading(false); }
  }
  return <section className="gachify-account-verification"><button type="button" className="gq-check" disabled={loading || !uid || !server} onClick={verify}>{loading ? 'جاري التحقق من الحساب والسيرفر…' : 'تحقق من الحساب'}</button>
    <div role="status" aria-live="polite">{error && <p className="gq-error">{error}</p>}{profile && <div className="gachify-profile-card gr-server-profile"><div><strong>{profile.username}</strong><p><bdi>{profile.uid}</bdi> · {profile.server}{profile.level ? ` · المستوى ${profile.level}` : ''}</p></div><span>✓ تم التحقق</span></div>}</div>
  </section>;
}
