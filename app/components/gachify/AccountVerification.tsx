import { useCallback, useEffect, useRef, useState } from 'react';
import { GAMES, verifyAccount, type GameKey, type GameProfile } from '../../lib/gachify';

export function AccountVerification({game, uid, server, onVerified, automatic=false, category=false, guide=false, onContinue}: {game: GameKey; uid: string; server: string; onVerified?: (profile: GameProfile | null) => void; automatic?:boolean; category?:boolean; guide?:boolean; onContinue?:()=>void}) {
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
  const verify=useCallback(async () => {
    controller.current?.abort(); const request = new AbortController(); controller.current = request;
    const timeout = setTimeout(() => request.abort(), 65000);
    setLoading(true); setError('');
    try {
      const result = await verifyAccount(game,uid,server,request.signal);
      if (request.signal.aborted) return;
      setProfile(result); onVerified?.(result);
    } catch (error) { if (!request.signal.aborted) setError(error instanceof TypeError ? 'تعذر الاتصال بخدمة التحقق. حاول مجددًا.' : error instanceof Error ? error.message : 'تعذر التحقق.'); else if (controller.current === request) setError('انتهت مهلة التحقق. حاول مجددًا.'); }
    finally { clearTimeout(timeout); if (controller.current === request) setLoading(false); }
  },[game,uid,server,onVerified]);
  useEffect(()=>{
    if(!automatic||!server||!(game==='marvel'?/^\d{1,20}$/:/^\d{9,10}$/).test(uid))return;
    const timer=setTimeout(()=>void verify(),500);
    return()=>clearTimeout(timer);
  },[automatic,game,uid,server,verify]);
  return <section className={`gachify-account-verification ${automatic?'gf-automatic-verification':''} ${category?'gf-category-verification':''}`}>
    {(category||guide)&&<details className="gf-uid-guide"><summary>وين ألقى UID؟</summary><div><strong>{GAMES.find(item=>item.key===game)?.name}</strong><p className="gf-uid-example">مكان رقم الحساب <bdi>UID 800123456</bdi></p><ol><li>{game==='genshin'?'افتح قائمة بايمون من داخل اللعبة.':game==='hsr'?'افتح قائمة الهاتف داخل اللعبة.':'افتح القائمة الرئيسية داخل اللعبة.'}</li><li>ابحث عن UID في بيانات ملفك الشخصي أو أسفل شاشة اللعب.</li><li>انسخ الرقم واختر نفس سيرفر حسابك.</li></ol><small>الرقم الموضح مثال فقط. استخدم UID حسابك أنت، وليس اسم اللاعب.</small></div></details>}
    {(!automatic||error)&&<button type="button" className="gq-check" disabled={loading || !uid || !server} onClick={()=>void verify()}>{loading ? 'جاري التحقق من الحساب والسيرفر…' : 'تحقق من الحساب'}</button>}
    <div role="status" aria-live="polite">{automatic&&loading&&<p>جاري التحقق من الحساب والسيرفر…</p>}{error && <p className="gq-error">{error}</p>}{profile && <div className="gachify-profile-card gr-server-profile"><div><strong>{profile.username}</strong><p><bdi>{profile.uid}</bdi> · {profile.server}{profile.level ? ` · المستوى ${profile.level}` : ''}</p></div><span>✓ تم التحقق</span></div>}</div>
    {profile&&onContinue&&<button type="button" className="gf-account-continue" onClick={onContinue}>متابعة الشراء ←</button>}
  </section>;
}
