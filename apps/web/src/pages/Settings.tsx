import { useEffect, useState, type FormEvent } from 'react';
import { Bell, BellRing, Building2, Check, ChevronRight, KeyRound, Laptop, LockKeyhole, LogOut, Mail, ShieldCheck, UserCog, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { errorMessage } from '@/lib/utils';
import { Alert, Button, Field, Input, useToast } from '@/components/ui';

type Preferences = { in_app_notifications: boolean; application_updates: boolean; supervision_updates: boolean; system_announcements: boolean };
const DEFAULT_PREFERENCES: Preferences = { in_app_notifications: true, application_updates: true, supervision_updates: true, system_announcements: true };
const preferenceOptions = [
  { key: 'application_updates' as const, title: 'Applications and opportunities', description: 'Application status, shortlisting, offers and recruitment activity.', icon: Mail, tone: 'blue' },
  { key: 'supervision_updates' as const, title: 'Internship supervision', description: 'Weekly reports, supervisor requests, evaluations and final grades.', icon: UserCog, tone: 'violet' },
  { key: 'system_announcements' as const, title: 'System announcements', description: 'Important notices and service updates from the SIMS team.', icon: BellRing, tone: 'amber' },
];
const roleLabel = (role: string) => role.split('_').map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(' ');

export function SettingsPage() {
  const { profile, updatePassword } = useAuth();
  const { toast } = useToast();
  const [preferences, setPreferences] = useState<Preferences>(DEFAULT_PREFERENCES);
  const [loadingPreferences, setLoadingPreferences] = useState(true);
  const [savingPreference, setSavingPreference] = useState(false);
  const [preferencesError, setPreferencesError] = useState('');
  const [password, setPassword] = useState({ next: '', confirm: '' });
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [signingOutOthers, setSigningOutOthers] = useState(false);
  const [securityError, setSecurityError] = useState('');
  const [displayPreferences, setDisplayPreferences] = useState({ compact: false, reduceMotion: false });
  const [displayPreferencesSaved, setDisplayPreferencesSaved] = useState(false);

  useEffect(() => {
    if (!profile?.id) return;
    try {
      const saved = window.localStorage.getItem(`sims-display-preferences:${profile.id}`);
      if (saved) setDisplayPreferences({ compact: false, reduceMotion: false, ...JSON.parse(saved) });
    } catch {
      // Keep accessible defaults when browser storage is unavailable or invalid.
    }
  }, [profile?.id]);

  const updateDisplayPreferences = (next: typeof displayPreferences) => {
    setDisplayPreferences(next);
    if (!profile) {
      setDisplayPreferencesSaved(false);
      return;
    }
    setDisplayPreferencesSaved(false);
    try {
      window.localStorage.setItem(`sims-display-preferences:${profile.id}`, JSON.stringify(next));
      setDisplayPreferencesSaved(true);
    } catch {
      setDisplayPreferencesSaved(false);
    }
  };

  useEffect(() => {
    if (!profile) return;
    let cancelled = false;
    const load = async () => {
      setLoadingPreferences(true);
      setPreferencesError('');
      const { data, error } = await supabase.from('profiles').select('notification_preferences').eq('id', profile.id).maybeSingle();
      if (cancelled) return;
      if (error) setPreferencesError(error.message);
      else if (data?.notification_preferences) setPreferences({ ...DEFAULT_PREFERENCES, ...data.notification_preferences });
      setLoadingPreferences(false);
    };
    void load();
    return () => { cancelled = true; };
  }, [profile?.id]);

  if (!profile) return null;

  const savePreferences = async (next: Preferences) => {
    const previous = preferences;
    setPreferences(next);
    setSavingPreference(true);
    setPreferencesError('');
    try {
      const { error } = await supabase.from('profiles').update({ notification_preferences: next }).eq('id', profile.id);
      if (error) throw error;
      toast({ title: 'Notification preferences saved', tone: 'success' });
    } catch (caught) {
      setPreferences(previous);
      setPreferencesError(errorMessage(caught));
    } finally { setSavingPreference(false); }
  };

  const changePassword = async (event: FormEvent) => {
    event.preventDefault();
    setPasswordError('');
    if (password.next.length < 8) return setPasswordError('Use at least 8 characters for your new password.');
    if (password.next !== password.confirm) return setPasswordError('The passwords do not match.');
    setSavingPassword(true);
    try {
      await updatePassword(password.next);
      setPassword({ next: '', confirm: '' });
      toast({ title: 'Password updated successfully', tone: 'success' });
    } catch (caught) { setPasswordError(errorMessage(caught)); }
    finally { setSavingPassword(false); }
  };

  const signOutOtherSessions = async () => {
    setSigningOutOthers(true);
    setSecurityError('');
    try {
      const { error } = await supabase.auth.signOut({ scope: 'others' });
      if (error) throw error;
      toast({ title: 'Other sessions signed out', description: 'This device remains signed in.', tone: 'success' });
    } catch (caught) { setSecurityError(errorMessage(caught)); }
    finally { setSigningOutOthers(false); }
  };

  const workspace = profile.university?.name ?? profile.company?.name ?? 'Platform administration';
  const initials = (profile.full_name || profile.email || 'S').split(/[\\s@._-]+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('');

  return (
    <div className={`${profile.role === "student" ? "settings-page account-settings-page student-portal-page" : profile.role === "coordinator" ? "settings-page account-settings-page coordinator-workspace" : "settings-page account-settings-page admin-settings-page"}${displayPreferences.compact ? " is-compact" : ""}${displayPreferences.reduceMotion ? " is-reduced-motion" : ""}`}>
      <style>{`
        .settings-page{max-width:1160px;margin:0 auto;padding-bottom:36px;color:var(--text,#102C4D)}
        .settings-hero{position:relative;overflow:hidden;display:flex;align-items:flex-end;justify-content:space-between;gap:24px;padding:30px 32px;margin-bottom:24px;border:1px solid var(--border,#DCE2E7);border-radius:22px;background:linear-gradient(115deg,#F7FAFC,#F7FAFC 58%,#F7FAFC)}
        .settings-hero:after{content:"";position:absolute;width:250px;height:250px;border-radius:50%;right:7%;top:-175px;background:rgba(99,130,230,.12);pointer-events:none}
        .settings-eyebrow{display:flex;align-items:center;gap:8px;color:#E3E8EC;font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase}
        .settings-hero h1{margin:10px 0 7px;font-size:clamp(25px,3vw,34px);letter-spacing:-.04em;line-height:1.12;color:#FFFFFF}
        .settings-hero p{max-width:560px;margin:0;color:#687684;font-size:14px;line-height:1.65}
        .settings-hero-mark{position:relative;z-index:1;display:grid;place-items:center;width:66px;height:66px;flex:0 0 66px;border:1px solid #DCE2E7;border-radius:19px;background:#ffffffc9;color:#102C4D}
        .settings-layout{display:grid;grid-template-columns:minmax(0,1fr) 286px;gap:22px;align-items:start}
        .settings-main{display:grid;gap:20px;min-width:0}
        .settings-card,.settings-aside-card{border:1px solid var(--border,#DCE2E7);border-radius:18px;background:var(--surface,#fff);box-shadow:0 3px 14px rgba(15,23,42,.035)}
        .settings-card{padding:23px}
        .settings-card-head{display:flex;align-items:flex-start;gap:13px;margin-bottom:21px}
        .settings-icon{display:grid;place-items:center;width:42px;height:42px;flex:0 0 42px;border-radius:13px;background:#EEF1F3;color:#102C4D}
        .settings-card-head h2{margin:1px 0 5px;font-size:16px;font-weight:750;color:var(--text,#102C4D)}
        .settings-card-head p{margin:0;color:var(--muted,#687684);font-size:13px;line-height:1.55}
        .settings-master{display:flex;align-items:center;justify-content:space-between;gap:18px;padding:17px 18px;border:1px solid #DCE2E7;border-radius:14px;background:#F7FAFC;margin-bottom:13px}
        .settings-master-copy,.settings-row-copy,.settings-session-copy{display:flex;align-items:center;gap:12px;min-width:0}
        .settings-master-symbol{display:grid;place-items:center;width:38px;height:38px;border-radius:11px;background:#EEF1F3;color:#102C4D;flex:0 0 38px}
        .settings-row{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:15px 4px;border-bottom:1px solid var(--border,#edf0f5)}
        .settings-row:last-child{border-bottom:0;padding-bottom:2px}
        .settings-row-copy strong,.settings-master-copy strong{display:block;font-size:13px;font-weight:700;color:var(--text,#102C4D)}
        .settings-row-copy small,.settings-master-copy small{display:block;margin-top:4px;color:var(--muted,#687684);font-size:12px;line-height:1.5}
        .settings-row-icon{display:grid;place-items:center;width:35px;height:35px;flex:0 0 35px;border-radius:10px}
        .settings-row-icon.blue{background:#EEF1F3;color:#102C4D}.settings-row-icon.violet{background:#EEF1F3;color:#102C4D}.settings-row-icon.amber{background:#F4F9D7;color:#102C4D}
        .settings-switch{position:relative;width:42px;height:24px;flex:0 0 42px}
        .settings-switch input{position:absolute;opacity:0;width:1px;height:1px}
        .settings-switch span{position:absolute;inset:0;border-radius:20px;background:#C8D0D7;transition:background .18s;cursor:pointer}
        .settings-switch span:before{content:"";position:absolute;width:18px;height:18px;left:3px;top:3px;border-radius:50%;background:#fff;box-shadow:0 1px 3px #0003;transition:transform .18s}
        .settings-switch input:checked+span{background:#102C4D}.settings-switch input:checked+span:before{transform:translateX(18px)}
        .settings-switch input:focus-visible+span{outline:3px solid #102C4D40;outline-offset:2px}.settings-switch input:disabled+span{opacity:.45;cursor:not-allowed}
        .settings-security-grid{display:grid;grid-template-columns:1fr 1fr;gap:15px}
        .settings-form-actions{display:flex;align-items:center;justify-content:space-between;gap:14px;margin-top:18px}
        .settings-form-actions small{color:var(--muted,#687684);font-size:12px}
        .settings-session{display:flex;align-items:center;justify-content:space-between;gap:18px;margin-top:22px;padding:17px 0 0;border-top:1px solid var(--border,#edf0f5)}
        .settings-session-copy strong{display:block;font-size:13px}.settings-session-copy small{display:block;margin-top:4px;color:var(--muted,#687684);font-size:12px}
        .settings-aside{display:grid;gap:16px;position:sticky;top:18px}
        .settings-profile{padding:21px}.settings-avatar{display:grid;place-items:center;width:54px;height:54px;border-radius:17px;background:linear-gradient(135deg,#EEF1F3,#EEF1F3);color:#102C4D;font-weight:800;font-size:18px;margin-bottom:14px}
        .settings-profile h3{margin:0 0 4px;font-size:15px;font-weight:750}.settings-profile>p{margin:0;color:var(--muted,#687684);font-size:12px;overflow-wrap:anywhere}
        .settings-role{display:inline-flex;margin-top:13px;padding:6px 9px;border-radius:8px;background:#EEF1F3;color:#102C4D;font-size:11px;font-weight:700}
        .settings-meta{display:grid;gap:13px;margin-top:19px;padding-top:17px;border-top:1px solid var(--border,#edf0f5)}
        .settings-meta-item{display:flex;gap:10px;align-items:flex-start;color:#687684}.settings-meta-item svg{margin-top:1px;flex:0 0 auto;color:#687684}
        .settings-meta-item small{display:block;font-size:10px;color:#7D8994;text-transform:uppercase;letter-spacing:.07em;font-weight:700}
        .settings-meta-item strong{display:block;margin-top:3px;font-size:12px;font-weight:650;color:var(--text,#394958);overflow-wrap:anywhere}
        .settings-aside-card{padding:18px}.settings-help-title{display:flex;align-items:center;gap:9px;font-size:13px;font-weight:750;margin-bottom:8px}
        .settings-aside-card p{margin:0;color:var(--muted,#687684);font-size:12px;line-height:1.6}
        .settings-profile-link{display:inline-flex;align-items:center;gap:5px;margin-top:13px;color:#102C4D;font-size:12px;font-weight:700;text-decoration:none}.settings-profile-link:hover{text-decoration:underline}
        @media(max-width:900px){.settings-layout{grid-template-columns:1fr}.settings-aside{position:static;grid-template-columns:1fr 1fr}.settings-profile{grid-row:span 2}}
        @media(max-width:620px){.settings-hero{padding:23px 20px;border-radius:17px}.settings-hero-mark{width:48px;height:48px;flex-basis:48px}.settings-card{padding:18px}.settings-aside{grid-template-columns:1fr}.settings-profile{grid-row:auto}.settings-security-grid{grid-template-columns:1fr}.settings-session{align-items:flex-start;flex-direction:column}.settings-form-actions{align-items:flex-start;flex-direction:column}}
        @media(prefers-reduced-motion:reduce){.settings-switch span,.settings-switch span:before{transition:none}}
        /* Unified settings workspace for every SIMS account role. */
        .account-settings-page{width:100%;max-width:none!important;margin:0!important;padding:0 0 48px!important;display:grid;gap:26px}
        .account-settings-page .settings-hero{min-height:205px;align-items:center;padding:38px 44px;margin:0;border:1px solid #102C4D;border-radius:6px 30px 30px 30px;background:#102C4D;color:#fff;box-shadow:none}
        .account-settings-page .settings-hero:after{width:340px;height:340px;right:8%;top:-220px;background:rgba(245,184,46,.12)}
        .account-settings-page .settings-eyebrow{color:#DBFF00}
        .account-settings-page .settings-hero h1{font-size:clamp(30px,3.4vw,42px);color:#fff}
        .account-settings-page .settings-hero p{max-width:680px;color:rgba(255,255,255,.78);font-size:15px}
        .account-settings-page .settings-hero-mark{width:76px;height:76px;flex-basis:76px;border:1px solid rgba(255,255,255,.2);border-radius:20px;background:rgba(255,255,255,.08);color:#DBFF00}
        .account-settings-page .settings-layout{grid-template-columns:minmax(0,1fr) 320px;gap:26px}
        .account-settings-page .settings-main{gap:22px}
        .account-settings-page .settings-card,.account-settings-page .settings-aside-card{border:1px solid #DCE2E7;border-radius:18px;background:#fff;box-shadow:0 5px 20px rgba(10,61,58,.045)}
        .account-settings-page .settings-card{padding:30px}
        .account-settings-page .settings-card-head{gap:16px;margin-bottom:25px}
        .account-settings-page .settings-icon{width:48px;height:48px;flex-basis:48px;border-radius:14px;background:#EEF1F3;color:#102C4D}
        .account-settings-page .settings-card-head h2{font-size:19px;color:#102C4D}
        .account-settings-page .settings-card-head p{font-size:14px}
        .account-settings-page .settings-master{padding:20px 22px;border-color:#DCE2E7;border-radius:14px;background:#F7FAFC}
        .account-settings-page .settings-master-symbol{width:44px;height:44px;flex-basis:44px;background:#E9EDF0;color:#102C4D}
        .account-settings-page .settings-row{padding:18px 4px}
        .account-settings-page .settings-row-copy strong,.account-settings-page .settings-master-copy strong{font-size:14px;color:#102C4D}
        .account-settings-page .settings-row-copy small,.account-settings-page .settings-master-copy small{font-size:13px;line-height:1.55}
        .account-settings-page .settings-row-icon{width:40px;height:40px;flex-basis:40px;background:#EEF1F3;color:#102C4D}
        .account-settings-page .settings-row-icon.violet,.account-settings-page .settings-row-icon.amber{background:#EEF1F3;color:#102C4D}
        .account-settings-page .settings-switch input:checked+span{background:#102C4D}
        .account-settings-page .settings-switch input:focus-visible+span{outline:3px solid #DBFF00;outline-offset:3px}
        .account-settings-page .settings-security-grid{gap:18px}
        .account-settings-page .settings-security-grid input{min-height:48px}
        .account-settings-page .settings-form-actions{margin-top:22px}
        .account-settings-page .settings-aside{gap:18px}
        .account-settings-page .settings-profile{padding:25px}
        .account-settings-page .settings-avatar{width:62px;height:62px;border-radius:18px;background:#102C4D;color:#DBFF00;font-size:20px}
        .account-settings-page .settings-profile h3{font-size:17px;color:#102C4D}
        .account-settings-page .settings-role{background:#EEF1F3;color:#102C4D}
        .account-settings-page .settings-aside-card{padding:22px}
        .account-settings-page .settings-help-title{font-size:14px;color:#102C4D}
        .account-settings-page .settings-help-title svg{color:#102C4D}
        .account-settings-page .settings-profile-link{color:#102C4D}
        .account-settings-page .settings-display-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
        .account-settings-page .settings-display-option{display:flex;align-items:flex-start;justify-content:space-between;gap:14px;padding:18px;border:1px solid #DCE2E7;border-radius:14px;background:#F7FAFC}
        .account-settings-page .settings-display-option strong{display:block;color:#102C4D;font-size:14px}
        .account-settings-page .settings-display-option small{display:block;margin-top:5px;color:#687684;font-size:12px;line-height:1.5}
        .account-settings-page .settings-local-note{margin:14px 0 0;color:#687684;font-size:12px}
        .account-settings-page .settings-notifications-card{padding:32px}
        .account-settings-page .settings-notifications-head{align-items:flex-start;margin-bottom:28px}
        .account-settings-page .settings-notifications-heading{min-width:0}
        .account-settings-page .settings-section-kicker{display:block;margin:0 0 7px;color:#102C4D;font-size:10px;font-weight:800;letter-spacing:.13em}
        .account-settings-page .settings-notifications-heading h2{margin:0 0 7px;font-size:22px;line-height:1.25}
        .account-settings-page .settings-notifications-heading p{max-width:650px;font-size:14px;line-height:1.65}
        .account-settings-page .settings-notifications-master{align-items:center;min-height:100px;margin-bottom:28px;padding:22px 24px;background:#F7FAFC;border-color:#DCE2E7}
        .account-settings-page .settings-notifications-master .settings-master-copy{align-items:flex-start;max-width:calc(100% - 64px)}
        .account-settings-page .settings-notifications-master .settings-master-copy>div:last-child{min-width:0}
        .account-settings-page .settings-notifications-master .settings-master-copy small{max-width:560px;line-height:1.6}
        .account-settings-page .settings-notification-group-head{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;margin-bottom:13px}
        .account-settings-page .settings-notification-group-head strong{display:block;color:#102C4D;font-size:15px;font-weight:750}
        .account-settings-page .settings-notification-group-head small{display:block;margin-top:4px;color:#687684;font-size:12px}
        .account-settings-page .settings-notification-group-head>span{flex:0 0 auto;padding:6px 10px;border-radius:999px;background:#EEF1F3;color:#102C4D;font-size:11px;font-weight:750}
        .account-settings-page .settings-notification-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
        .account-settings-page .settings-notification-option{display:flex;min-width:0;min-height:205px;flex-direction:column;align-items:flex-start;padding:18px;border:1px solid #DCE2E7;border-radius:15px;background:#fff;transition:border-color .18s,background .18s}
        .account-settings-page .settings-notification-option:hover{border-color:#B8C1C9;background:#FFFFFF}
        .account-settings-page .settings-notification-option-top{display:flex;width:100%;align-items:center;justify-content:space-between;gap:10px;margin-bottom:18px}
        .account-settings-page .settings-notification-option>strong{color:#102C4D;font-size:14px;line-height:1.4}
        .account-settings-page .settings-notification-option>small{display:block;margin-top:7px;color:#687684;font-size:12px;line-height:1.6}
        .account-settings-page .settings-notification-state{margin-top:auto;padding-top:16px;color:#74808A;font-size:10px;font-weight:800;letter-spacing:.07em;text-transform:uppercase}
        .account-settings-page .settings-notification-state.is-on{color:#102C4D}
        .account-settings-page .settings-notification-option[data-disabled="true"]{opacity:.55;background:#F7FAFC}
        .account-settings-page .settings-notification-footer{display:flex;justify-content:flex-end;margin-top:16px;color:#687684;font-size:11px}
        .account-settings-page.is-compact .settings-card{padding:22px}
        .account-settings-page.is-compact .settings-row{padding:12px 4px}
        .account-settings-page.is-reduced-motion *{scroll-behavior:auto!important;transition:none!important;animation:none!important}
        @media(max-width:900px){.account-settings-page .settings-layout{grid-template-columns:1fr}.account-settings-page .settings-aside{grid-template-columns:repeat(2,minmax(0,1fr))}}
        @media(max-width:620px){.account-settings-page .settings-hero{min-height:0;padding:27px 23px}.account-settings-page .settings-hero-mark{width:52px;height:52px;flex-basis:52px}.account-settings-page .settings-card{padding:20px}.account-settings-page .settings-aside{grid-template-columns:1fr}.account-settings-page .settings-display-options{grid-template-columns:1fr}.account-settings-page .settings-notifications-card{padding:20px}.account-settings-page .settings-notifications-head{gap:12px;margin-bottom:20px}.account-settings-page .settings-notifications-heading h2{font-size:19px}.account-settings-page .settings-notifications-master{align-items:flex-start;padding:17px}.account-settings-page .settings-notification-group-head{align-items:flex-start;flex-direction:column;gap:9px}.account-settings-page .settings-notification-grid{grid-template-columns:1fr}.account-settings-page .settings-notification-option{min-height:0}.account-settings-page .settings-notification-option-top{margin-bottom:12px}.account-settings-page .settings-notification-state{padding-top:12px}.account-settings-page .settings-notification-footer{justify-content:flex-start}}
      `}</style>

      <header className="settings-hero">
        <div>
          <div className="settings-eyebrow"><UserRound size={14} /> Account centre</div>
          <h1>Settings</h1>
          <p>Manage your preferences, protect your account and keep your SIMS workspace working the way you need it.</p>
        </div>
        <div className="settings-hero-mark" aria-hidden="true"><UserCog size={30} /></div>
      </header>

      <div className="settings-layout">
        <section className="settings-main">
          <section className="settings-card settings-notifications-card" aria-labelledby="settings-notifications-title">
            <div className="settings-card-head settings-notifications-head">
              <div className="settings-icon"><Bell size={20} /></div>
              <div className="settings-notifications-heading">
                <span className="settings-section-kicker">STAY INFORMED</span>
                <h2 id="settings-notifications-title">Notification preferences</h2>
                <p>Choose which updates SIMS sends to your notification centre. You can change these preferences at any time.</p>
              </div>
            </div>
            {preferencesError ? <Alert tone="danger">{preferencesError}</Alert> : null}
            {loadingPreferences ? <p role="status">Loading your notification preferences…</p> : <>
              <div className="settings-master settings-notifications-master">
                <div className="settings-master-copy"><div className="settings-master-symbol"><BellRing size={18} /></div><div><strong>In-app notifications</strong><small>Turn optional SIMS notifications on or off. Essential account and security messages may still be delivered.</small></div></div>
                <label className="settings-switch"><input type="checkbox" aria-label="Enable all in-app notifications" checked={preferences.in_app_notifications} disabled={savingPreference} onChange={(event) => void savePreferences({ ...preferences, in_app_notifications: event.target.checked })} /><span /></label>
              </div>
              <div className="settings-notification-group-head">
                <div><strong>Choose your updates</strong><small>Manage each type of notification separately.</small></div>
                <span>{preferenceOptions.filter((option) => preferences[option.key]).length} of {preferenceOptions.length} enabled</span>
              </div>
              <div className="settings-notification-grid" aria-label="Notification types">
                {preferenceOptions.map((option) => {
                  const Icon = option.icon;
                  return <div className="settings-notification-option" key={option.key} data-disabled={!preferences.in_app_notifications}>
                    <div className="settings-notification-option-top">
                      <div className={`settings-row-icon ${option.tone}`}><Icon size={18} /></div>
                      <label className="settings-switch"><input type="checkbox" aria-label={`Enable ${option.title.toLowerCase()}`} checked={preferences[option.key]} disabled={savingPreference || !preferences.in_app_notifications} onChange={(event) => void savePreferences({ ...preferences, [option.key]: event.target.checked })} /><span /></label>
                    </div>
                    <strong>{option.title}</strong>
                    <small>{option.description}</small>
                    <span className={`settings-notification-state${preferences[option.key] && preferences.in_app_notifications ? ' is-on' : ''}`}>{preferences[option.key] && preferences.in_app_notifications ? 'Enabled' : 'Paused'}</span>
                  </div>;
                })}
              </div>
              <div className="settings-notification-footer" aria-live="polite">
                {savingPreference ? <span>Saving your changes…</span> : <span>Changes are saved to your SIMS account automatically.</span>}
              </div>
            </>}
          </section>

          <section className="settings-card" aria-labelledby="settings-display-title">
            <div className="settings-card-head"><div className="settings-icon"><Laptop size={20} /></div><div><h2 id="settings-display-title">Workspace preferences</h2><p>Adjust how SIMS looks and behaves on this device. These choices are saved for your account in this browser.</p></div></div>
            <div className="settings-display-options">
              <div className="settings-display-option"><div><strong>Compact workspace</strong><small>Reduce spacing in cards and lists to fit more information on screen.</small></div><label className="settings-switch"><input type="checkbox" aria-label="Use compact workspace" checked={displayPreferences.compact} onChange={(event) => updateDisplayPreferences({ ...displayPreferences, compact: event.target.checked })} /><span /></label></div>
              <div className="settings-display-option"><div><strong>Reduce motion</strong><small>Turn off decorative transitions and animations throughout this settings workspace.</small></div><label className="settings-switch"><input type="checkbox" aria-label="Reduce motion" checked={displayPreferences.reduceMotion} onChange={(event) => updateDisplayPreferences({ ...displayPreferences, reduceMotion: event.target.checked })} /><span /></label></div>
            </div>
            <p className="settings-local-note" role="status">{displayPreferencesSaved ? 'Preferences saved on this device.' : 'Changes are saved automatically when browser storage is available.'}</p>
          </section>

          <section className="settings-card" aria-labelledby="settings-security-title">
            <div className="settings-card-head"><div className="settings-icon"><ShieldCheck size={20} /></div><div><h2 id="settings-security-title">Security and password</h2><p>Use a strong password and review where your account is signed in.</p></div></div>
            <form onSubmit={changePassword}>
              {passwordError ? <Alert tone="danger">{passwordError}</Alert> : null}
              <div className="settings-security-grid">
                <Field label="New password" htmlFor="settings-new-password" required><Input id="settings-new-password" type="password" autoComplete="new-password" minLength={8} value={password.next} onChange={(event) => setPassword((current) => ({ ...current, next: event.target.value }))} placeholder="At least 8 characters" /></Field>
                <Field label="Confirm new password" htmlFor="settings-confirm-password" required><Input id="settings-confirm-password" type="password" autoComplete="new-password" minLength={8} value={password.confirm} onChange={(event) => setPassword((current) => ({ ...current, confirm: event.target.value }))} placeholder="Enter password again" /></Field>
              </div>
              <div className="settings-form-actions"><small>Choose a password you do not use on other websites.</small><Button type="submit" loading={savingPassword}><KeyRound size={15} /> Update password</Button></div>
            </form>
            <div className="settings-session">
              <div className="settings-session-copy"><div className="settings-row-icon blue"><Laptop size={17} /></div><div><strong>Other active sessions</strong><small>Sign out other devices while keeping this one connected.</small></div></div>
              <Button variant="secondary" onClick={() => void signOutOtherSessions()} loading={signingOutOthers}><LogOut size={15} /> Sign out others</Button>
            </div>
            {securityError ? <div style={{ marginTop: 14 }}><Alert tone="danger">{securityError}</Alert></div> : null}
          </section>
        </section>

        <aside className="settings-aside">
          <section className="settings-aside-card settings-profile">
            <div className="settings-avatar" aria-hidden="true">{initials || 'S'}</div>
            <h3>{profile.full_name || 'SIMS account'}</h3><p>{profile.email}</p>
            <span className="settings-role">{roleLabel(profile.role)}</span>
            <div className="settings-meta">
              <div className="settings-meta-item"><Building2 size={15} /><span><small>Workspace</small><strong>{workspace}</strong></span></div>
              <div className="settings-meta-item"><LockKeyhole size={15} /><span><small>Account access</small><strong>Authenticated account</strong></span></div>
            </div>
            <Link to="/profile" className="settings-profile-link">Manage profile details <ChevronRight size={14} /></Link>
          </section>
          <section className="settings-aside-card"><div className="settings-help-title"><ShieldCheck size={17} /> Your account, your control</div><p>Notification choices apply to optional SIMS updates. Essential account and security functions remain available.</p></section>
          <section className="settings-aside-card"><div className="settings-help-title"><Check size={17} /> Need to update your details?</div><p>Your name and organisation details are maintained in your profile and may be managed by your workspace administrator.</p><Link to="/profile" className="settings-profile-link">Open profile <ChevronRight size={14} /></Link></section>
        </aside>
      </div>
    </div>
  );
}
