import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import type { LpMode } from '../lib/beta';
import { shrinkImage } from '../lib/images';
import { settingsPatch, BG_NAME, DEFAULT_MODULES, MODULE_SOON, DEFAULT_SETTINGS as D, DEFAULT_SURFACES, FONT_THEMES, FONT_CHOICES, DEFAULT_FONT_CUSTOM, fontStack, type Modules, DAY_TILES, DESCRIBES, INDUSTRIES, NIGHT_TILES, flipDayNight, isDay, withBackground, type AccountInfo, type Background, type BgMode, type BgSlots, type BrandSettings, LOGO_FONTS, logoFamily, type LogoFont } from '../lib/settings';
import { CLOSE_ICON, HeadIcon, SAVE_ICON, TRASH_ICON, useClickOff } from './Sheet';
import { FoldTabs } from './FoldTabs';
import { supabase } from '../lib/supabase';
import { PROJECT_FORM_ID, ProjectHeadContext, type ProjectHead } from './Projects';


/** V20-111 (Dan, Nov 12): Settings is a wide pop-out window with tabs across the top (like Timed launches and Tasks). */
export type SettingsTab = 'account' | 'appearance' | 'modules' | 'projects' | 'data' | 'privacy' | 'beta' | 'signout';
export const SETTINGS_TABS: { id: SettingsTab; label: string }[] = [
  { id: 'account', label: 'Account Information' },
  { id: 'appearance', label: 'Appearance' },
  { id: 'modules', label: 'Modules' },
  { id: 'projects', label: 'Projects' },
  { id: 'data', label: 'Data Management' },
  { id: 'privacy', label: 'Privacy Statement' },
  { id: 'beta', label: 'Beta Testers' },
  { id: 'signout', label: 'Sign Out' }
];

/** One thing you can do in Data Management (export, import, disconnect). */
export type DataAction = { label: string; hint: string; button: string; onClick: () => void; /** V20-198: section heading (Export, Import, Connections). */ group?: string };

type Props = {
  /** V20-359: the admin (Dan) sees ⚙ › Beta Testers. */
  admin?: boolean;
  /** V20-362: beta mode (Modules shows only the essentials). */
  beta?: boolean;
  lpMode?: LpMode;
  onLpMode?: (m: LpMode) => void;
  open: boolean;
  tab: SettingsTab;
  onTab: (t: SettingsTab) => void;
  settings: BrandSettings;
  onClose: () => void;
  /** V20-172: only what changed in the form since it last loaded or saved. */
  onSave: (patch: Partial<BrandSettings>) => Promise<void>;
  /** Present only when signed in to the cloud. Returns an error message, or null on success. */
  onSetPassword?: (password: string) => Promise<string | null>;
  /** True when the password is the one this account signs in with. */
  onCheckPassword?: (password: string) => Promise<boolean>;
  /** Emails a reset link to the sign-in email. Returns an error message, or null. */
  onSendReset?: () => Promise<string | null>;
  /** The sign-in email, when signed in. */
  email?: string | null;
  /** V20-129: your own background images in the tile slots, and how to change one. */
  bgSlots: BgSlots;
  onBgImage: (mode: BgMode, slot: number, image: string | null) => void;
  /** The Projects tab (moved here from the Tasks page's folder button). */
  projects: ReactNode;
  data: DataAction[];
  onSignOut?: () => void;
};

export function SettingsPanel({ admin = false, beta = false, lpMode = 'main', onLpMode, open, tab, onTab, settings, onClose, onSave, onSetPassword, onCheckPassword, onSendReset, email, projects, data, onSignOut, bgSlots, onBgImage }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(settings);
  const [pwOpen, setPwOpen] = useState(false);
  // V20-413 (Dan, Nov 19): an account that has only ever signed in with an email link has no password yet. Ask the
  // database (yes / no, nothing else) so the window can offer Set a password with no 'current password' box.
  const [hasPw, setHasPw] = useState<boolean | null>(null);
  useEffect(() => {
    if ((tab !== 'account' && !pwOpen) || !supabase) return;
    let live = true;
    void supabase.rpc('has_password').then(({ data, error }) => {
      if (live) setHasPw(error ? null : data === true);
    });
    return () => {
      live = false;
    };
  }, [tab, pwOpen]);
  const noPw = hasPw === false;
  const clickOff = useClickOff(onClose);

  // V20-119 (Dan, Nov 12): Account Information and Appearance save themselves, like the journal: 0.9 s after the
  // last change, and straight away when the window closes. No Save button.
  const dirty = useRef(false);
  const timer = useRef<number | undefined>(undefined);
  const latest = useRef(draft);
  latest.current = draft;
  const [saveState, setSaveState] = useState<'' | 'typing' | 'saved'>('');
  const saveRef = useRef(onSave);
  saveRef.current = onSave;
  // V20-172: the copy the form started from, so a save carries only what was changed here.
  const base = useRef(settings);
  const flush = () => {
    window.clearTimeout(timer.current);
    timer.current = undefined;
    if (!dirty.current) return;
    dirty.current = false;
    const d = { ...latest.current, logoUrl: latest.current.logoUrl?.trim() || null };
    const patch = settingsPatch(base.current, d);
    base.current = d;
    if (Object.keys(patch).length) void saveRef.current(patch);
    setSaveState('saved');
  };
  // A newer copy from the cloud or another device replaces the form only when nothing is waiting to save.
  useEffect(() => {
    if (!dirty.current) {
      setDraft(settings);
      base.current = settings;
    }
  }, [settings]);
  useEffect(() => {
    if (open) {
      setDraft(settings);
      base.current = settings;
      setSaveState('');
    } else flush();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  useEffect(() => () => flush(), []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      // V20-256: no focus ring on the × when it opens; the box takes the focus.
      if (document.activeElement?.closest('.sheet-tools')) d.focus();
    }
    if (!open && d.open) d.close();
  }, [open]);

  const queue = (fn: (d: BrandSettings) => BrandSettings) => {
    setDraft((d) => {
      const next = fn(d);
      latest.current = next;
      return next;
    });
    dirty.current = true;
    setSaveState('typing');
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(flush, 900);
  };
  // The day / night switch applies and saves at once (no 0.9 s wait).
  const saveNow = (fn: (d: BrandSettings) => BrandSettings) => {
    const next = fn(latest.current);
    latest.current = next;
    setDraft(next);
    dirty.current = true;
    flush();
  };
  const set = <K extends keyof BrandSettings>(k: K, v: BrandSettings[K]) => queue((d) => ({ ...d, [k]: v }));
  const acct = draft.account;
  const setAcct = <K extends keyof AccountInfo>(k: K, v: AccountInfo[K]) => queue((d) => ({ ...d, account: { ...d.account, [k]: v } }));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    flush();
  }


  // V20-167: a project open in Settings › Projects takes over the header.
  const [projectHead, setProjectHead] = useState<ProjectHead>(null);
  const [askDelete, setAskDelete] = useState(false);
  useEffect(() => setAskDelete(false), [projectHead]);
  useEffect(() => {
    if (tab !== 'projects') setProjectHead(null);
  }, [tab]);
  // Account Information and Appearance share one draft and one Save.
  const saves = !projectHead && (tab === 'account' || tab === 'appearance' || tab === 'modules');
  const tabs = admin ? SETTINGS_TABS : SETTINGS_TABS.filter((t) => t.id !== 'beta');
  const current = tabs.find((t) => t.id === tab) ?? tabs[0];

  return (
    <dialog ref={ref} tabIndex={-1} className="sheet sheet-settings" onClose={onClose} aria-labelledby="settings-title" {...clickOff}>
      <div className="sheet-head">
        <h2 id="settings-title">{projectHead ? projectHead.title : 'Settings'}</h2>
        {projectHead ? (
          <div className="sheet-tools">
            {projectHead.onDelete && (
              <button
                type="button"
                className={`icon-btn tool-btn tool-btn-danger${askDelete ? ' is-asking' : ''}`}
                aria-label={askDelete ? 'Tap again to delete' : 'Delete project'}
                title={askDelete ? 'Tap again to delete' : 'Delete'}
                onClick={() => (askDelete ? projectHead.onDelete?.() : setAskDelete(true))}
              >
                {askDelete ? <span className="ask-delete">Sure?</span> : <HeadIcon d={TRASH_ICON} />}
              </button>
            )}
            {projectHead.onEdit ? (
              // V20-211 (Dan, Nov 14): Edit is an icon like the × beside it.
              <button type="button" className="icon-btn tool-btn" aria-label="Edit project" title="Edit" onClick={projectHead.onEdit}>
                <HeadIcon d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4" />
              </button>
            ) : (
              <button type="button" className="icon-btn tool-btn tool-btn-go" aria-label="Save project" title="Save" onClick={() => (document.getElementById(PROJECT_FORM_ID) as HTMLFormElement | null)?.requestSubmit()}>
                <HeadIcon d={SAVE_ICON} />
              </button>
            )}
            <button type="button" className="icon-btn tool-btn" onClick={projectHead.onBack} aria-label="Back to projects" title="Back">
              <HeadIcon d={CLOSE_ICON} />
            </button>
          </div>
        ) : (
        <div className="sheet-tools">
          {saves && (
            <span className="journal-state settings-save-state" aria-live="polite">
              {saveState === 'typing' ? 'Saving…' : saveState === 'saved' ? 'Saved' : ''}
            </span>
          )}
          {/* V20-120 (Dan, Nov 12): day and night switch (sun | moon), beside where Save was. Each side goes to its own
              remembered background and saves straight away. */}
          <div className="daynight" role="group" aria-label="Day or night">
            <button type="button" className="daynight-btn" aria-pressed={isDay(draft.background)} aria-label="Day mode" title="Day mode" onClick={() => saveNow((d) => flipDayNight(d, true))}>
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
              </svg>
            </button>
            <button type="button" className="daynight-btn" aria-pressed={!isDay(draft.background)} aria-label="Night mode" title="Night mode" onClick={() => saveNow((d) => flipDayNight(d, false))}>
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
              </svg>
            </button>
          </div>
          {/* V20-121 (Dan, Nov 12): order is switch, Save, × (cancel). Save stays too. Everything already saves itself; Save saves now and closes the window. */}
          <button
            type="button"
            className="icon-btn tool-btn tool-btn-go"
            aria-label="Save and close"
            title="Save"
            onClick={() => {
              // V20-166 (Dan, Nov 13): with a project open in Settings › Projects, Save saves the project (and goes
              // back to the list) instead of closing.
              const projectForm = document.getElementById(PROJECT_FORM_ID) as HTMLFormElement | null;
              if (projectForm) {
                projectForm.requestSubmit();
                return;
              }
              dirty.current = true;
              flush();
              onClose();
            }}
          >
            <HeadIcon d={SAVE_ICON} />
          </button>
          <button type="button" className="icon-btn tool-btn" onClick={onClose} aria-label="Close settings" title="Close">
            <HeadIcon d={CLOSE_ICON} />
          </button>
        </div>
        )}
      </div>
      {!projectHead && <FoldTabs label="Settings" items={tabs} value={current.id} onPick={onTab} />}

      <div className="settings-body" role="tabpanel" aria-label={current.label}>
        <form id="settings-form" onSubmit={submit} hidden={!saves}>
          {tab === 'account' && (
            <>
              {/* V20-113 (Dan, Nov 12): who you are and your business, two to a row. */}
              <div className="settings-grid">
                <label className="field">
                  <span>Name</span>
                  <input value={draft.displayName} autoComplete="name" onChange={(e) => set('displayName', e.target.value)} />
                </label>
                <div className="field">
                  {/* V20-307 (Dan, Nov 17): the checkbox sits up on the label line, so every row is the same height. */}
                  <div className="field-label-row">
                    <label className="field-label" htmlFor="acct-alias">
                      Alias
                    </label>
                    <label className="check-line">
                      <input type="checkbox" checked={acct.hideRealName} onChange={(e) => setAcct('hideRealName', e.target.checked)} />
                      <span>Show alias instead</span>
                    </label>
                  </div>
                  <input id="acct-alias" value={acct.alias} onChange={(e) => setAcct('alias', e.target.value)} />
                </div>
                <label className="field">
                  <span>Business name</span>
                  <input value={acct.businessName} autoComplete="organization" onChange={(e) => setAcct('businessName', e.target.value)} />
                </label>
                <label className="field">
                  <span>Role</span>
                  <input value={acct.role} autoComplete="organization-title" placeholder="e.g. Founder" onChange={(e) => setAcct('role', e.target.value)} />
                </label>
                {/* V20-117: two drop-downs for data collection, each with Other (then a box to type it). */}
                <PickOther label="Industry" options={INDUSTRIES} value={acct.industry} other={acct.industryOther} onValue={(v) => setAcct('industry', v)} onOther={(v) => setAcct('industryOther', v)} />
                <PickOther label="What best describes you" options={DESCRIBES} value={acct.describes} other={acct.describesOther} onValue={(v) => setAcct('describes', v)} onOther={(v) => setAcct('describesOther', v)} />
                <label className="field">
                  <span>Sign-in email</span>
                  <input value={email ?? 'Not signed in'} readOnly aria-readonly="true" className="is-readonly" />
                </label>
                <div className="field">
                  {/* V20-118 (Dan, Nov 12): both emails sign in (and count for anything email-related later). V20-307: on the label line. */}
                  <div className="field-label-row">
                    <label className="field-label" htmlFor="acct-backup">
                      Backup email
                    </label>
                    <label className="check-line">
                      <input type="checkbox" checked={acct.linkEmails} disabled={!acct.backupEmail.trim()} onChange={(e) => setAcct('linkEmails', e.target.checked)} />
                      <span>Sign in with either</span>
                    </label>
                  </div>
                  <input id="acct-backup" type="email" value={acct.backupEmail} autoComplete="email" onChange={(e) => setAcct('backupEmail', e.target.value)} />
                </div>
                <label className="field">
                  <span>Birthday</span>
                  <input type="date" value={acct.birthday} autoComplete="bday" onChange={(e) => setAcct('birthday', e.target.value)} />
                </label>
                <label className="field">
                  <span>Business founded (if applicable)</span>
                  <input type="date" value={/^\d{4}-\d{2}-\d{2}$/.test(acct.businessFounded) ? acct.businessFounded : ''} onChange={(e) => setAcct('businessFounded', e.target.value)} />
                </label>
              </div>
              <label className="field">
                <span>Address</span>
                <input value={acct.street} autoComplete="street-address" placeholder="Street and number" onChange={(e) => setAcct('street', e.target.value)} />
              </label>
              <div className="settings-grid settings-grid-4">
                <label className="field">
                  <span>City</span>
                  <input value={acct.city} autoComplete="address-level2" onChange={(e) => setAcct('city', e.target.value)} />
                </label>
                <label className="field">
                  <span>Province / State</span>
                  <input value={acct.region} autoComplete="address-level1" onChange={(e) => setAcct('region', e.target.value)} />
                </label>
                <label className="field">
                  <span>Postal code</span>
                  <input value={acct.postalCode} autoComplete="postal-code" onChange={(e) => setAcct('postalCode', e.target.value.toUpperCase())} />
                </label>
                <label className="field">
                  <span>Country</span>
                  <input value={acct.country} autoComplete="country-name" onChange={(e) => setAcct('country', e.target.value)} />
                </label>
              </div>
            </>
          )}

          {/* V20-156 / V20-158 (Dan, Nov 12–13): MODULES, in sections, two to a row. Launch Page essentials are on by
              default; from Personal Alchemy down they're off by default. Ones still to be built are greyed out. */}
          {tab === 'modules' && (
            <>
              {(beta ? MODULE_GROUPS.slice(0, 1) : MODULE_GROUPS).map((g, gi) => (
                <div key={g.title} className="module-group">
                  {gi === 0 ? (
                    <SectionHead title={g.title} onRestore={() => saveNow((d) => ({ ...d, modules: DEFAULT_MODULES }))} />
                  ) : (
                    <h3 className="timed-title settings-section settings-section-gap">{g.title}</h3>
                  )}
                  <div className="module-grid">
                    {g.items.map(([k, label, hint]) => {
                      const soon = MODULE_SOON.includes(k);
                      // V20-312 (Dan, Nov 17): no section switch. Turning on any box in 26 Days or Records turns the
                      // section on (its page shows), with just that box on; turning the last one off turns it off.
                      return (
                        <ModuleSwitch
                          key={k}
                          label={label}
                          hint={soon ? 'Coming soon.' : hint}
                          on={!soon && (!g.master || draft.modules[g.master]) && draft.modules[k]}
                          disabled={soon}
                          onChange={(v) =>
                            saveNow((d) => {
                              const m = { ...d.modules };
                              if (g.master && v && !m[g.master]) for (const [x] of g.items) m[x] = false;
                              m[k] = v;
                              if (g.master) m[g.master] = g.items.some(([x]) => !MODULE_SOON.includes(x) && m[x]);
                              return { ...d, modules: m };
                            })
                          }
                        />
                      );
                    })}
                  </div>
                </div>
              ))}
              <p className="field-hint">Off hides a card from L4UNCH P4GE, or a page from the menu. Nothing in it is deleted; switch it back on and it's all there.</p>
            </>
          )}
          {tab === 'appearance' && (
            <>
              {/* V20-128 (Dan, Nov 12): Appearance is in sections; the first is BRAND (logo, headline, mantra). Same look as
                  the TIMED LAUNCHES heading: colour 2, its font and size. */}
              <SectionHead title="Brand" onRestore={() => saveNow((d) => ({ ...d, logoText: '', logoFont: 'hand', logoUrl: null, goal: D.goal, mantra: D.mantra }))} />
              {/* V20-124 (Dan's sketch, Nov 12): one logo box, 600 × 110. Type in it and your words show in the L4UNCH P4GE
                  lettering; Choose image beside it uploads a file into the same box instead. */}
              <LogoField
                text={draft.logoText}
                font={draft.logoFont}
                onFont={(v) => set('logoFont', v)}
                image={draft.logoUrl}
                onText={(v) => set('logoText', v)}
                onImage={(v) => set('logoUrl', v)}
              />
              <label className="field">
                <span>Headline (top bar)</span>
                <input value={draft.goal} onChange={(e) => set('goal', e.target.value)} />
              </label>
              <label className="field">
                <span>Mantra</span>
                <input value={draft.mantra} onChange={(e) => set('mantra', e.target.value)} />
              </label>


              {/* V20-129 (Dan, Nov 12): BACKGROUND, a row of five tiles for day and for night. Four backgrounds (any can be
                  swapped for your own image; deleting it brings the default back) and a colour. Picking one makes it that
                  mode's background. V20-141: each row ticks its own saved pick; only the sun / moon switch changes what shows. */}
              <SectionHead
                title="Background"
                onRestore={() => {
                  // V20-155 (Dan, Nov 12): restore also takes your images out, so every tile comes back.
                  (['day', 'night'] as const).forEach((m) => bgSlots[m].forEach((img, slot) => img && onBgImage(m, slot, null)));
                  saveNow((d) => {
                    const back = { ...d, dayBackground: D.dayBackground, nightBackground: D.nightBackground, dayColour: D.dayColour, nightColour: D.nightColour };
                    return { ...back, background: isDay(d.background) ? D.dayBackground : D.nightBackground };
                  });
                }}
              />
              {(['day', 'night'] as const).map((mode) => (
                <BgRow
                  key={mode}
                  mode={mode}
                  current={mode === 'day' ? draft.dayBackground : draft.nightBackground}
                  colour={mode === 'day' ? draft.dayColour : draft.nightColour}
                  palette={mode === 'day' ? [draft.dayPurple, draft.dayTeal, draft.dayGreen, draft.dayPink, '#f5f5dc', '#ffffff'] : [draft.accentPurple, draft.accentTeal, draft.accentGreen, draft.accentPink, '#0b0820', '#1a1338']}
                  slots={bgSlots[mode]}
                  onPick={(bg) => saveNow((d) => withBackground(d, bg))}
                  onColour={(hex) => saveNow((d) => withBackground(mode === 'day' ? { ...d, dayColour: hex } : { ...d, nightColour: hex }, `${mode}-colour`))}
                  onImage={(slot, image) => {
                    onBgImage(mode, slot, image);
                    const imgId = `${mode}-img-${slot}` as Background;
                    if (image) saveNow((d) => withBackground(d, imgId));
                    else if (latest.current.background === imgId || latest.current[mode === 'day' ? 'dayBackground' : 'nightBackground'] === imgId)
                      saveNow((d) => withBackground(d, (mode === 'day' ? DAY_TILES : NIGHT_TILES)[slot]));
                  }}
                />
              ))}

              {/* V20-130 (Dan, Nov 12): COLOURS, laid out like BACKGROUND: Day (light) and Night (dark), one tile per colour.
                  V20-144: MAIN COLOURS, Neutral first (the text colour), then Colour 1, Colour 2, Accent 1, Accent 2. */}
              <SectionHead
                title="Main colours"
                onRestore={() =>
                  saveNow((d) => ({
                    ...d,
                    dayNeutral: D.dayNeutral, dayPurple: D.dayPurple, dayTeal: D.dayTeal, dayGreen: D.dayGreen, dayPink: D.dayPink,
                    nightNeutral: D.nightNeutral, accentPurple: D.accentPurple, accentTeal: D.accentTeal, accentGreen: D.accentGreen, accentPink: D.accentPink
                  }))
                }
              />
              {(['day', 'night'] as const).map((mode) => {
                const keys = (mode === 'day' ? ['dayNeutral', 'dayPurple', 'dayTeal', 'dayGreen', 'dayPink'] : ['nightNeutral', 'accentPurple', 'accentTeal', 'accentGreen', 'accentPink']) as (keyof BrandSettings)[];
                return (
                  <div key={mode} className="field bg-row">
                    <div className="bg-row-head">
                      <span className="field-label">{mode === 'day' ? 'Day (light)' : 'Night (dark)'}</span>
                    </div>
                    <div className="bg-tiles">
                      {keys.map((k, i) => (
                        <ColourTile key={k} label={['Neutral', 'Colour 1', 'Colour 2', 'Accent 1', 'Accent 2'][i]} value={draft[k] as string} onChange={(v) => set(k, v as never)} />
                      ))}
                    </div>
                  </div>
                );
              })}
              <p className="field-hint">Neutral is the text colour. Colour 1 and Colour 2 run the app; Colour 1, Colour 2 and the two accents are the rocket colours. Tap a swatch to pick (the dropper picks from the screen), or paste a hex code.</p>
              {/* V20-146 (Dan, Nov 12): CARDS + HEADER, each mode's header and card colour and how solid each is. */}
              {/* V20-222 / V20-229 (Dan, Nov 14): three font blocks: ROBOT, SPACE, YOURS (name it, pick the three levels). */}
              <SectionHead title="Fonts" onRestore={() => saveNow((d) => ({ ...d, fontTheme: 'space', fontCustom: DEFAULT_FONT_CUSTOM }))} />
              <div className="font-themes" role="radiogroup" aria-label="Font theme">
                {[...FONT_THEMES, { id: 'yours' as const, name: draft.fontCustom.name.trim() || 'YOURS', head: draft.fontCustom.head, body: draft.fontCustom.body, mono: draft.fontCustom.mono }].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    role="radio"
                    aria-checked={draft.fontTheme === f.id}
                    className={`font-theme${draft.fontTheme === f.id ? ' is-on' : ''}`}
                    onClick={() => saveNow((d) => ({ ...d, fontTheme: f.id }))}
                  >
                    <span className="font-theme-name" style={{ fontFamily: fontStack(f.head) }}>{f.name}</span>
                    <span className="font-theme-body" style={{ fontFamily: fontStack(f.body) }}>{`${f.head} headings · ${f.body} text`}</span>
                    <span className="font-theme-mono" style={{ fontFamily: fontStack(f.mono) }}>9:30 PM · {f.mono.toUpperCase()}</span>
                  </button>
                ))}
              </div>
              {draft.fontTheme === 'yours' && (
                <div className="font-yours-edit">
                  <label className="field">
                    <span>Name</span>
                    <input value={draft.fontCustom.name} maxLength={16} onChange={(e) => set('fontCustom', { ...draft.fontCustom, name: e.target.value.toUpperCase() })} placeholder="YOURS" />
                  </label>
                  {([['head', 'Headings'], ['body', 'Text'], ['mono', 'Times and numbers']] as const).map(([k, label]) => (
                    <label key={k} className="field">
                      <span>{label}</span>
                      <select value={draft.fontCustom[k]} onChange={(e) => set('fontCustom', { ...draft.fontCustom, [k]: e.target.value })} style={{ fontFamily: fontStack(draft.fontCustom[k]) }}>
                        {FONT_CHOICES.map((c) => (
                          <option key={c.name} value={c.name}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  ))}
                </div>
              )}
              <SectionHead title="Cards + header" onRestore={() => saveNow((d) => ({ ...d, surfaces: DEFAULT_SURFACES }))} />
              {(['day', 'night'] as const).map((mode) => {
                const sf = draft.surfaces[mode];
                const put = (patch: Partial<typeof sf>) => set('surfaces', { ...draft.surfaces, [mode]: { ...sf, ...patch } });
                return (
                  <div key={mode} className="field bg-row">
                    <div className="bg-row-head">
                      <span className="field-label">{mode === 'day' ? 'Day (light)' : 'Night (dark)'}</span>
                    </div>
                    <div className="bg-tiles">
                      <ColourTile label="Header" value={sf.header} onChange={(v) => put({ header: v })} />
                      <SolidTile label="Adjust transparency" colour={sf.header} value={sf.headerSolid} onChange={(v) => put({ headerSolid: v })} />
                      <ColourTile label="Cards" value={sf.card} onChange={(v) => put({ card: v })} />
                      <SolidTile label="Adjust transparency" colour={sf.card} value={sf.cardSolid} onChange={(v) => put({ cardSolid: v })} />
                    </div>
                  </div>
                );
              })}
              <p className="field-hint">Transparency is how much of the background shows through: 0% is solid colour.</p>
            </>
          )}
        </form>

        {tab === 'account' && onSetPassword && (
          <div className="settings-action">
            <div>
              <p className="settings-action-title">Password</p>
              <p className="field-hint">{noPw ? 'You sign in with email links. Set a password to sign in with it on any device too.' : 'Change the password you sign in with on any device.'}</p>
            </div>
            <button type="button" className="btn btn-quiet" onClick={() => setPwOpen(true)}>
              {noPw ? 'Set a password' : 'Change password'}
            </button>
          </div>
        )}
        {onSetPassword && <PasswordDialog open={pwOpen} onClose={() => setPwOpen(false)} email={email ?? null} onSetPassword={onSetPassword} onCheckPassword={onCheckPassword} onSendReset={onSendReset} firstPassword={noPw} onPasswordSet={() => setHasPw(true)} />}


        {tab === 'projects' && <ProjectHeadContext.Provider value={setProjectHead}>{projects}</ProjectHeadContext.Provider>}

        {tab === 'data' && (
          <div className="settings-actions">
            {data.map((a, i) => (
              <Fragment key={a.label}>
              {a.group && a.group !== data[i - 1]?.group && <h3 className={`timed-title settings-section${i ? ' settings-section-gap' : ''}`}>{a.group}</h3>}
              <div className="settings-action">
                <div>
                  <p className="settings-action-title">{a.label}</p>
                  <p className="field-hint">{a.hint}</p>
                </div>
                <button type="button" className="btn btn-quiet" onClick={a.onClick}>
                  {a.button}
                </button>
              </div>
              </Fragment>
            ))}
          </div>
        )}

        {/* V20-169 (Nov 13): first draft of the privacy statement, for Dan to review. Not legal advice. Updated V20-352. */}
        {tab === 'privacy' && (
          <div className="privacy">
            {/* V20-366: STARDVST LTD, admin read-out, backups, leaked-password check, beta list (no Calendar). V20-352 (Dan, Nov 19): contact email, delete by email (30 days), beta tracking line, US storage, Resend,
                invite requests, rockets and the 18+ birthday check. Still a draft until a qualified check. */}
            <p className="privacy-draft">Last updated Nov 19, 2026</p>
            <h3 className="timed-title settings-section">Privacy statement</h3>
            <p>L4UNCH P4GE is a personal planner made by STARDVST LTD. This is what it keeps, where, and what you can do about it.</p>
            <h4>What we keep</h4>
            <ul>
              <li><strong>Your account:</strong> your sign-in email and password (the password is stored scrambled by our sign-in provider; we can't read it). New passwords are checked against lists of leaked passwords: only a scrambled fragment is sent, never the password.</li>
              <li><strong>What you tell us in Settings and setup:</strong> name, alias, business details, backup email, address, and your look (logo, backgrounds, colours). Your birthday, to confirm you're 18 or over.</li>
              <li>
                <strong>What you make:</strong>{' '}
                {beta
                  ? 'tasks and their steps, projects, rockets (the links you save), routines, and timed launches and how long they ran.'
                  : 'tasks and their steps, projects, rockets (the links you save), timed launches and how long they ran, routines, rituals, journal entries and check-ins, calendar events, and, if you use them, budget and records.'}
              </li>
              <li><strong>If you request an invite:</strong> your name, email and what you'd use it for. We email you at that address.</li>
              <li><strong>During the beta:</strong> how long setup takes and which days you open the app, so we can see if it's quick and useful. Never what's in your tasks.</li>
            </ul>
            <h4>Where it lives</h4>
            <ul>
              <li>In your account on our database (Supabase), locked so only you can read what's in it. During the beta, we can see your email, when you joined and signed in, how long setup took and which days you open the app, nothing else. Its servers are in the United States, so your data is stored outside Canada.</li>
              <li>Our database keeps daily backups for 7 days.</li>
              <li>A copy on each device you use, so the app opens offline. Signing out clears that copy.</li>
              <li>The app itself is served by Cloudflare. Sign-in emails are sent through Resend, which sees your email address to deliver them.</li>
            </ul>
            {!beta && (
              <>
                <h4>Google Calendar</h4>
                <p>Only if you connect it. We show your calendars on This Week and add events you ask us to. The Google sign-in stays in your browser. Disconnect any time in Data Management; your L4UNCH P4GE events stay.</p>
              </>
            )}
            <h4>What we don't do</h4>
            <ul>
              <li>We don't sell your data or show you ads.</li>
              <li>We don't share it with anyone, except the services above that run the app.</li>
            </ul>
            <h4>Your choices</h4>
            <ul>
              <li><strong>Export</strong> everything any time (Data Management › Export my data).</li>
              <li><strong>Delete</strong> your account and its data: email hello@l4unchp4ge.com and it's done within 30 days.</li>
            </ul>
            <p className="field-hint">Questions: hello@l4unchp4ge.com. If this statement changes, we'll tell you in the app.</p>
          </div>
        )}

        {admin && tab === 'beta' && <BetaTesters lpMode={lpMode} onLpMode={onLpMode} />}

        {tab === 'signout' && (
          <div className="settings-action">
            <div>
              <p className="settings-action-title">Sign out</p>
              <p className="field-hint">{email ? `Signed in as ${email}. ` : ''}Signing out clears this device's copy; everything stays saved in your account.</p>
            </div>
            <button type="button" className="btn btn-danger" onClick={onSignOut} disabled={!onSignOut}>
              Sign out
            </button>
          </div>
        )}
        {/* V20-170 (Dan, Nov 13): Delete account, greyed out until it's built. */}
        {tab === 'signout' && (
          <div className="settings-action is-disabled" aria-disabled="true">
            <div>
              <p className="settings-action-title">Delete account</p>
              <p className="field-hint">Coming soon. Removes your account and everything in it, for good.</p>
            </div>
            <button type="button" className="btn btn-danger" disabled>
              Delete account
            </button>
          </div>
        )}
      </div>
    </dialog>
  );
}

/**
 * V20-113 (Dan, Nov 12): Change password in its own pop-out window. Current password (checked first), the new one
 * twice, rules shown as you type, show / hide, and a reset link for when the current one is forgotten.
 */
function PasswordDialog({
  open,
  onClose,
  email,
  onSetPassword,
  onCheckPassword,
  onSendReset,
  firstPassword = false,
  onPasswordSet
}: {
  firstPassword?: boolean;
  onPasswordSet?: () => void;
  open: boolean;
  onClose: () => void;
  email: string | null;
  onSetPassword: (password: string) => Promise<string | null>;
  onCheckPassword?: (password: string) => Promise<boolean>;
  onSendReset?: () => Promise<string | null>;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [resetBusy, setResetBusy] = useState(false);
  const clickOff = useClickOff(onClose);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      // V20-256: no focus ring on the × when it opens; the box takes the focus.
      if (document.activeElement?.closest('.sheet-tools')) d.focus();
    }
    if (!open && d.open) d.close();
    if (open) {
      setCurrent('');
      setNext('');
      setAgain('');
      setShow(false);
      setStatus(null);
    }
  }, [open]);
  const rules = [
    { ok: next.length >= 8, text: 'At least 8 characters' },
    { ok: /[a-z]/.test(next) && /[A-Z]/.test(next), text: 'Upper and lower case letters' },
    { ok: /[0-9]/.test(next), text: 'A number' },
    { ok: /[^A-Za-z0-9]/.test(next), text: 'A symbol (! ? # …)' },
    ...(firstPassword ? [] : [{ ok: !!next && next !== current, text: 'Different from the current password' }])
  ];
  const matches = !!again && next === again;
  const ready = (firstPassword || !!current) && rules.every((r) => r.ok) && matches && !busy;
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!ready) return;
    setBusy(true);
    setStatus(null);
    if (!firstPassword && onCheckPassword && !(await onCheckPassword(current))) {
      setBusy(false);
      setStatus({ ok: false, text: 'That isn’t your current password.' });
      return;
    }
    const error = await onSetPassword(next);
    setBusy(false);
    if (error) return setStatus({ ok: false, text: `Password not changed: ${error}` });
    setStatus({ ok: true, text: firstPassword ? 'Password set. You can sign in with it on any device now.' : 'Password changed. Use the new one to sign in on any device.' });
    onPasswordSet?.();
    setCurrent('');
    setNext('');
    setAgain('');
  }
  const kind = show ? 'text' : 'password';
  return (
    <dialog ref={ref} tabIndex={-1} className="sheet sheet-password" onClose={onClose} aria-labelledby="pw-title" {...clickOff}>
      <form onSubmit={submit}>
        <div className="sheet-head">
          <h2 id="pw-title">{firstPassword ? 'Set a password' : 'Change password'}</h2>
          <div className="sheet-tools">
            <button type="submit" className="icon-btn tool-btn tool-btn-go" disabled={!ready} aria-label="Save new password" title="Save">
              <HeadIcon d={SAVE_ICON} />
            </button>
            <button type="button" className="icon-btn tool-btn" onClick={onClose} aria-label="Close" title="Close">
              <HeadIcon d={CLOSE_ICON} />
            </button>
          </div>
        </div>
        {email && <input type="email" value={email} autoComplete="username" readOnly hidden />}
        {!firstPassword && (
          <label className="field">
            <span>Current password</span>
            <input type={kind} required autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
          </label>
        )}
        <label className="field">
          <span>New password</span>
          <input type={kind} required autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
        </label>
        <ul className="pw-rules" aria-label="Password rules">
          {rules.map((r) => (
            <li key={r.text} className={r.ok ? 'is-ok' : undefined}>
              <span aria-hidden="true">{r.ok ? '✓' : '·'}</span> {r.text}
            </li>
          ))}
        </ul>
        <label className="field">
          <span>New password again</span>
          <input type={kind} required autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} />
        </label>
        {again && !matches && <p className="field-hint pw-bad">The two new passwords don’t match.</p>}
        <label className="check-line">
          <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />
          <span>Show passwords</span>
        </label>
        {onSendReset && email && !firstPassword && (
          <p className="field-hint">
            Forgot your current password?{' '}
            {/* V20-433 (Dan, Nov 20): no sign it worked, so it was tapped twice. Sending… while it goes, then a clear
                line right under the link; one tap only. */}
            <button
              type="button"
              className="link-btn link-btn-inline"
              disabled={resetBusy}
              onClick={async () => {
                if (resetBusy) return;
                setResetBusy(true);
                setStatus(null);
                const err = await onSendReset();
                setResetBusy(false);
                const wait = err && /after (\d+) seconds/i.exec(err)?.[1];
                setStatus(err ? { ok: false, text: wait ? `A reset link was just sent. Wait ${wait} seconds to send another.` : `Reset link not sent: ${err}` } : { ok: true, text: `Sent. Check ${email} for the reset link (it can take a minute).` });
              }}
            >
              {resetBusy ? 'Sending…' : 'Email me a reset link'}
            </button>
          </p>
        )}
        {status && (
          <p className={`account-status${status.ok ? '' : ' pw-bad'}`} role="status">
            {status.text}
          </p>
        )}
      </form>
    </dialog>
  );
}

/** V20-117: a drop-down whose last option, Other, opens a box to type your own. */
function PickOther({ label, options, value, other, onValue, onOther }: { label: string; options: string[]; value: string; other: string; onValue: (v: string) => void; onOther: (v: string) => void }) {
  return (
    <div className="field">
      <label className="field-label">
        {label}
        <select value={value} onChange={(e) => onValue(e.target.value)}>
          <option value="">Pick one</option>
          {options.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      </label>
      {value === 'Other' && <input aria-label={`${label}: other`} placeholder="Type yours" value={other} autoFocus onChange={(e) => onOther(e.target.value)} />}
    </div>
  );
}

/** V20-124: the logo box. Typed text previews in the hand lettering; an uploaded image fills the box instead. */
function LogoField({ text, font, onFont, image, onText, onImage }: { text: string; font: LogoFont; onFont: (v: LogoFont) => void; image: string | null; onText: (v: string) => void; onImage: (v: string | null) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return (
    <div className="field logo-field">
      <label className="field-label" htmlFor="logo-text">
        Logo
      </label>
      <div className="logo-row">
        <div className={`logo-box${image ? ' has-image' : ''}`}>
          {image ? (
            <img src={image} alt="Your logo" />
          ) : (
            <input id="logo-text" className={`logo-type logo-font-${font}`} style={{ fontFamily: logoFamily(font) }} value={text} placeholder="Type your logo" maxLength={24} spellCheck={false} onChange={(e) => onText(e.target.value)} />
          )}
        </div>
        <div className="logo-tools">
          <input
            ref={input}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/heic"
            hidden
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (!f) return;
              setBusy(true);
              setError('');
              try {
                onImage(await shrinkImage(f, { maxW: 1200, maxH: 220, type: 'image/png', trim: true }));
              } catch (err) {
                setError((err as Error).message);
              }
              setBusy(false);
            }}
          />
          <button type="button" className="btn btn-quiet image-pick-btn" disabled={busy} onClick={() => input.current?.click()}>
            {busy ? 'Reading…' : image ? 'Change image' : 'Choose image'}
          </button>
          {image && (
            <button type="button" className="btn btn-quiet image-pick-btn" onClick={() => onImage(null)}>
              Use text
            </button>
          )}
        </div>
      </div>
      {/* V20-372 (Dan, Nov 19): pick the typed logo's lettering. Each choice is shown in its own font. */}
      {!image && (
        <div className="logo-fonts" role="radiogroup" aria-label="Logo font">
          {LOGO_FONTS.map((f) => (
            <button key={f.id} type="button" role="radio" aria-checked={font === f.id} className={`logo-font-chip${font === f.id ? ' is-on' : ''}`} style={{ fontFamily: f.family }} onClick={() => onFont(f.id)}>
              {f.label}
            </button>
          ))}
        </div>
      )}
      <p className="field-hint">600 × 110 px at most: an image is trimmed and fitted inside it. Type your name or brand and pick its lettering, or upload an image (PNG keeps a see-through background). Leave it empty for the L4UNCH!P4GE logo.</p>
      {error && <p className="field-hint image-pick-error">{error}</p>}
    </div>
  );
}

/** V20-129: the preview picture for a built-in tile. */
const tilePreview = (id: string) => (id === 'night' ? '/backgrounds/starry.svg' : ['planets', 'vats', 'corridor', 'starship'].includes(id) ? `/backgrounds/${id}.svg` : `/backgrounds/previews/${id}.jpg`);

/**
 * V20-129: one mode's five tiles. Each shows a little screen with its name and a tick underneath. Add image asks which
 * of the four to replace, so the row stays at five; × on your image brings that tile's default back.
 */
function BgRow({ mode, current, colour, palette, slots, onPick, onColour, onImage }: {
  mode: BgMode;
  current: Background;
  colour: string;
  palette: string[];
  slots: (string | null)[];
  onPick: (b: Background) => void;
  onColour: (hex: string) => void;
  onImage: (slot: number, image: string | null) => void;
}) {
  const tiles = mode === 'day' ? DAY_TILES : NIGHT_TILES;
  const file = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const colourId = `${mode}-colour` as Background;
  return (
    <div className="field bg-row">
      <div className="bg-row-head">
        <span className="field-label">{mode === 'day' ? 'Day (light)' : 'Night (dark)'}</span>
        <input
          ref={file}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic"
          hidden
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (!f) return;
            setBusy(true);
            setError('');
            try {
              setPending(await shrinkImage(f, { maxW: 2560, maxH: 1600, type: 'image/jpeg', quality: 0.8 }));
            } catch (err) {
              setError((err as Error).message);
            }
            setBusy(false);
          }}
        />
        {pending ? (
          <span className="bg-replace-ask">
            Tap the tile your image replaces
            <button type="button" className="link-btn link-btn-inline" onClick={() => setPending(null)}>
              Cancel
            </button>
          </span>
        ) : (
          <button type="button" className="btn btn-quiet bg-add" disabled={busy} onClick={() => file.current?.click()}>
            {busy ? 'Reading…' : 'Add image'}
          </button>
        )}
      </div>
      <div className={`bg-tiles${pending ? ' is-replacing' : ''}`}>
        {tiles.map((t, slot) => {
          const img = slots[slot];
          const id = (img ? `${mode}-img-${slot}` : t) as Background;
          const on = current === id;
          // V20-154 (Dan, Nov 12): the defaults, Damascus and Synthwave (slot 0), can't be replaced by your image.
          const locked = slot === 0 && !img;
          const pick = () => {
            if (pending) {
              if (locked) return;
              onImage(slot, pending);
              setPending(null);
            } else onPick(id);
          };
          return (
            <div key={t} className={`bg-tile${on ? ' is-on' : ''}${locked ? ' is-locked' : ''}`}>
              <button type="button" className="bg-screen" onClick={pick} disabled={!!pending && locked} aria-label={pending ? `Replace ${img ? 'your image' : BG_NAME[t]}` : `Use ${img ? 'your image' : BG_NAME[t]}`}>
                <img src={img ?? tilePreview(t)} alt="" loading="lazy" />
                {pending && !locked && <span className="bg-replace">Replace</span>}
              </button>
              {img && !pending && (
                <button type="button" className="bg-remove" aria-label={`Remove your image (${BG_NAME[t]} comes back)`} title={`Remove (${BG_NAME[t]} comes back)`} onClick={() => onImage(slot, null)}>
                  ×
                </button>
              )}
              <label className="bg-name">
                <input type="radio" name={`bg-${mode}`} checked={on} onChange={pick} />
                <span>{img ? 'Your image' : BG_NAME[t]}</span>
              </label>
            </div>
          );
        })}
        <div className={`bg-tile${current === colourId ? ' is-on' : ''}`}>
          <button type="button" className="bg-screen bg-colour" style={{ background: colour }} onClick={() => !pending && onPick(colourId)} aria-label="Use a colour" disabled={!!pending} />
          <div className="bg-dots" role="group" aria-label="Colour">
            {palette.map((c) => (
              <button key={c} type="button" className={`bg-dot${c.toLowerCase() === colour.toLowerCase() ? ' is-on' : ''}`} style={{ background: c }} aria-label={`Colour ${c}`} onClick={() => onColour(c)} />
            ))}
            <label className="bg-dot bg-dot-pick" title="Any colour">
              +
              <input type="color" value={colour} onChange={(e) => onColour(e.target.value)} aria-label="Pick any colour" />
            </label>
          </div>
          <label className="bg-name">
            <input type="radio" name={`bg-${mode}`} checked={current === colourId} onChange={() => onPick(colourId)} />
            <span>Colour</span>
          </label>
        </div>
      </div>
      {error && <p className="field-hint image-pick-error">{error}</p>}
    </div>
  );
}

/** V20-130: one colour as a tile: a swatch shaped like the background tiles (tap to pick), its name, and the hex code. */
/** V20-158 (Dan, Nov 13): the module sections, two to a row. */
const MODULE_GROUPS: { title: string; master?: keyof Modules; items: [keyof Modules, string, string][] }[] = [
  {
    title: 'L4UNCH P4GE essentials',
    items: [
      ['rockets', 'Rockets', 'Timed launches and your rockets.'],
      ['routine', 'Routine', 'Your routine plan based on activity.'],
      ['tasks', 'Tasks', 'Due today, key tasks and the rest.'],
      ['week', 'This Week', 'The week calendar.']
    ]
  },
  {
    // V20-310 (Dan, Nov 17): the new layout. 26 Days is its own set: the page (quote + goal on top) and its sections.
    title: '26 Days',
    master: 'days26',
    items: [
      ['d26Nonneg', 'Non-negotiables', 'The daily checklist.'],
      ['d26Logging', 'Logging', 'H2O, food, activity, rest and vices.'],
      ['d26Rituals', 'Rituals', 'Rise to Shine, Gratitude, Recover.'],
      ['d26Summary', 'Tracking summary', 'The 26 days at a glance.']
    ]
  },
  {
    title: 'Growth',
    items: [
      ['journal', 'Personal Alchemy', 'Your journal and check-ins.'],
      ['goals', 'Goals', ''],
      ['milestones', 'Milestones', ''],
      ['kb', 'Knowledge B4SE', 'Course decks and cheat sheets.']
    ]
  },
  {
    // V20-220: Projects will be a Launch Page card, like Projects in Settings and the Planner.
    title: 'Projects',
    items: [
      ['projects', 'Projects', ''],
      ['planner', 'Planner', 'Decisions for a project: options, costs, dates.']
    ]
  },
  {
    title: 'Spending',
    items: [
      ['budget', 'Budget', 'The Budget page.'],
      ['trips', 'Trip Planner', '']
    ]
  },
  {
    title: 'Sales',
    items: [
      ['invoice', 'Invoicing', 'Make and send invoices.'],
      ['crm', 'CRM', '']
    ]
  },
  {
    title: 'Records',
    master: 'records',
    items: [
      ['recExpenses', 'Expenses', 'What was actually paid.'],
      ['recIncome', 'Income', 'Money in, and the year by month.'],
      ['recInvoices', 'Invoices', ''],
      ['recDraws', 'DRWs', 'Business withdrawals and e-transfers to you.']
    ]
  }
];

/** V20-156: one on / off box in MODULES. */
function ModuleSwitch({ label, hint, on, disabled, onChange }: { label: string; hint: string; on: boolean; disabled?: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className={`module-row${disabled ? ' is-disabled' : ''}${on ? ' is-on' : ''}`}>
      <div>
        <p className="module-name">{label}</p>
        <p className="field-hint">{hint}</p>
      </div>
      <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} className={`module-switch${on ? ' is-on' : ''}`} onClick={() => onChange(!on)}>
        <span />
      </button>
    </div>
  );
}

/** V20-149 (Dan, Nov 12): Restore default on each Appearance section. Asks once ("Sure?") before it resets. */
function SectionHead({ title, onRestore }: { title: string; onRestore: () => void }) {
  const [ask, setAsk] = useState(false);
  useEffect(() => {
    if (!ask) return;
    const t = setTimeout(() => setAsk(false), 3000);
    return () => clearTimeout(t);
  }, [ask]);
  return (
    <div className="settings-section-head">
      <h3 className="timed-title settings-section">{title}</h3>
      <button type="button" className={`restore-btn${ask ? ' is-asking' : ''}`} onClick={() => (ask ? (setAsk(false), onRestore()) : setAsk(true))}>
        {/* V20-390 (Dan, Nov 19): always two short lines, small, so it never crowds the heading. */}
        <span>{ask ? 'Sure?' : 'Restore'}</span>
        <span>{ask ? 'Restore' : 'default'}</span>
      </button>
    </div>
  );
}

/** V20-146: how solid a colour is (100 = solid, lower lets the background show through). */
function SolidTile({ label, colour, value, onChange }: { label: string; colour: string; value: number; onChange: (v: number) => void }) {
  return (
    <div className="bg-tile colour-tile">
      <span className="bg-screen colour-swatch solid-swatch">
        <span style={{ background: `color-mix(in srgb, ${colour} ${value}%, transparent)` }} />
      </span>
      <span className="bg-name colour-name solid-name">{label}</span>
      <span className="solid-row">
        <input className="solid-range" type="range" min={0} max={100} step={1} value={100 - value} onChange={(e) => onChange(100 - Number(e.target.value))} aria-label={`${label} (percent)`} />
        <small>{100 - value}%</small>
      </span>
    </div>
  );
}

function ColourTile({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [hex, setHex] = useState(value);
  useEffect(() => setHex(value), [value]);
  const commit = (raw: string) => {
    const v = raw.trim().replace(/^#?/, '#');
    if (/^#[0-9a-f]{6}$/i.test(v)) onChange(v.toLowerCase());
    else if (/^#[0-9a-f]{3}$/i.test(v)) onChange(`#${v.slice(1).split('').map((c) => c + c).join('')}`.toLowerCase());
    else setHex(value);
  };
  return (
    <div className="bg-tile colour-tile">
      <label className="bg-screen colour-swatch" style={{ background: value }} title={`Pick ${label}`}>
        <input type="color" value={value} onChange={(e) => onChange(e.target.value)} aria-label={`${label} colour`} />
      </label>
      <span className="bg-name colour-name">
        {label}
      </span>
      <input
        className="colour-hex"
        value={hex}
        spellCheck={false}
        maxLength={7}
        onChange={(e) => {
          setHex(e.target.value);
          if (/^#?[0-9a-f]{6}$/i.test(e.target.value.trim())) commit(e.target.value);
        }}
        onBlur={(e) => commit(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), commit((e.target as HTMLInputElement).value))}
        aria-label={`${label} hex code`}
      />
    </div>
  );
}



/**
 * V20-359 (Dan, Nov 19): ⚙ › Beta Testers, the admin's read-out. One row per account (joined, setup, how long setup
 * took, days opened) and the invite requests. Numbers only: the database answers just the admin (0069).
 */
type TesterRow = { email: string; joined: string; last_sign_in: string | null; setup: string; setup_seconds: number | null; days_opened: number; days_7: number; last_open: string | null; track?: 'launch' | 'books' | 'admin';
  /** V20-550: the gate columns (0079); missing on an older database, so each shows a dash. */
  setup_done_at?: string | null; routine_days?: number; launch_slots?: number; launch_slots_done?: number; runs_done?: number; run_days?: number; day7_at?: string | null; day14_at?: string | null };
type FeedbackRow = { id: string; email: string | null; kind: 'flag' | 'setup' | 'day7' | 'day14'; answers?: Record<string, string> | null; hangup: string | null; words: string | null; feeling: number | null; page: string | null; device: { type?: string; browser?: string; screen?: string } | null; app_build: string | null; setup_seconds: number | null; status: 'new' | 'seen' | 'fixed'; bug_ref: string | null; created_at: string };
const FEEL_FACE: Record<number, string> = { 1: '🤬', 2: '😬', 3: '😐', 4: '🙂', 5: '🥰' };
type InviteRow = { id: string; name: string; email: string; note: string | null; created_at: string; invited_at?: string | null };
/** V20-415 (Dan, Nov 19): Dan's own note on a tester (only he sees it). Saves itself when he clicks away. */
function TesterNote({ email, value, onSaved }: { email: string; value: string; onSaved: (email: string, note: string) => void }) {
  const [text, setText] = useState(value);
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  useEffect(() => setText(value), [value]);
  const save = async () => {
    if (!supabase || text === value) return;
    setState('saving');
    const { error } = await supabase.rpc('admin_set_tester_note', { p_email: email, p_note: text });
    if (error) return setState('error');
    onSaved(email.toLowerCase(), text);
    setState('saved');
  };
  return (
    <label className="tester-note">
      <span className="sr-only">Notes on {email}</span>
      <input type="text" maxLength={1000} placeholder="Notes (only you see these)" value={text} onChange={(e) => { setText(e.target.value); setState('idle'); }} onBlur={() => void save()} onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} />
      {state !== 'idle' && <small className={`tester-note-state${state === 'error' ? ' pw-bad' : ''}`}>{state === 'saving' ? 'Saving…' : state === 'saved' ? 'Saved' : 'Not saved'}</small>}
    </label>
  );
}

/**
 * V20-550 (Dan, Dec 16): each tester's beta gates on one line, read per tester, never as totals (Expansion #4).
 * Setup (alone in 10 min) · Routine days logged · one-time launches done of due · launch days · Day 7 · Day 14 fit.
 */
function TesterGates({ r, feedback }: { r: TesterRow; feedback: FeedbackRow[] }) {
  const d = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString('en-CA', { month: 'short', day: 'numeric' }) : '');
  const plus = (iso: string | null | undefined, n: number) => (iso ? new Date(new Date(iso).getTime() + n * 86_400_000).toISOString() : null);
  const n = (v?: number) => (v == null ? '—' : String(v));
  const d7 = feedback.find((f) => f.kind === 'day7');
  const d14 = feedback.find((f) => f.kind === 'day14');
  const setupOk = r.setup_seconds != null && r.setup_seconds <= 600;
  const pct = r.launch_slots ? Math.round(((r.launch_slots_done ?? 0) / r.launch_slots) * 100) : null;
  const chip = (label: string, value: string, tone: 'ok' | 'open' | 'none') => (
    <span className={`gate-chip is-${tone}`}>
      <b>{label}</b> {value}
    </span>
  );
  return (
    <div className="tester-gates" aria-label={`Beta gates for ${r.email}`}>
      {chip('Setup', r.setup_seconds == null ? 'not yet' : `${Math.max(1, Math.round(r.setup_seconds / 60))} min${setupOk ? '' : ' (over 10)'}`, r.setup_seconds == null ? 'none' : setupOk ? 'ok' : 'open')}
      {chip('Routine', `${n(r.routine_days)} days`, r.routine_days ? 'ok' : 'none')}
      {chip('Launches', r.launch_slots ? `${r.launch_slots_done ?? 0} of ${r.launch_slots} done${pct != null ? ` (${pct}%)` : ''}` : '—', r.launch_slots ? (pct != null && pct >= 60 ? 'ok' : 'open') : 'none')}
      {chip('Launch days', n(r.run_days), r.run_days ? 'ok' : 'none')}
      {chip('Day 7', d7 ? `answered ${d(d7.created_at)}` : r.day7_at ? `answered ${d(r.day7_at)}` : r.setup_done_at ? `due ${d(plus(r.setup_done_at, 7))}` : '—', d7 || r.day7_at ? 'ok' : 'none')}
      {chip('Fit', d14 ? (d14.hangup ?? 'answered') : r.day14_at ? 'answered' : r.setup_done_at ? `due ${d(plus(r.setup_done_at, 14))}` : '—', d14 ? (d14.answers?.fit === 'very' ? 'ok' : 'open') : 'none')}
    </div>
  );
}

function BetaTesters({ lpMode, onLpMode }: { lpMode: LpMode; onLpMode?: (m: LpMode) => void }) {
  const [rows, setRows] = useState<TesterRow[] | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const noteFor = (email: string) => notes[email.toLowerCase()] ?? '';
  const keepNote = (email: string, note: string) => setNotes((n) => ({ ...n, [email]: note }));
  const [invites, setInvites] = useState<InviteRow[]>([]);
  const [feedback, setFeedback] = useState<FeedbackRow[]>([]);
  // V20-447 (Dan, Nov 20): a chevron on each section (testers, invite requests, feedback) hides or shows it; remembered.
  const [shut, setShut] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem('lp.betaShut') ?? '{}') as Record<string, boolean>;
    } catch {
      return {};
    }
  });
  const toggle = (k: string) =>
    setShut((m) => {
      const next = { ...m, [k]: !m[k] };
      try {
        localStorage.setItem('lp.betaShut', JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  const Chev = ({ k, label }: { k: string; label: string }) => (
    <button type="button" className={`rockets-toggle beta-sec-toggle${shut[k] ? '' : ' is-open'}`} aria-expanded={!shut[k]} aria-label={`${shut[k] ? 'Show' : 'Hide'} ${label}`} title={shut[k] ? 'Show' : 'Hide'} onClick={() => toggle(k)}>
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M6 9l6 6 6-6" />
      </svg>
    </button>
  );
  const [err, setErr] = useState<string | null>(null);
  // V20-361: INVITE sends the request's person a sign-up email (server function, admin only).
  const [sending, setSending] = useState<string | null>(null);
  const [inviteMsg, setInviteMsg] = useState<Record<string, string>>({});
  const invite = async (i: InviteRow, resend = false) => {
    if (!supabase || sending) return;
    setSending(i.id);
    const { data, error } = await supabase.functions.invoke('invite-tester', { body: { requestId: i.id, resend } });
    setSending(null);
    let msg = '';
    if (error) {
      try {
        msg = ((await (error as { context?: Response }).context?.json()) as { error?: string })?.error ?? error.message;
      } catch {
        msg = error.message;
      }
    }
    if (msg) return setInviteMsg((m) => ({ ...m, [i.id]: msg }));
    const at = (data as { invited_at?: string })?.invited_at ?? new Date().toISOString();
    setInvites((list) => list.map((x) => (x.id === i.id ? { ...x, invited_at: at } : x)));
    setInviteMsg((m) => ({ ...m, [i.id]: `${resend ? 'A fresh invite went' : 'Invite sent'} to ${i.email}.` }));
  };
  // V20-443 (Dan, Nov 20): × takes a request off the list (and withdraws an invite nobody has opened yet).
  const removeRequest = async (i: InviteRow) => {
    if (!supabase || sending) return;
    const opened = rows?.some((t) => t.email.toLowerCase() === i.email.toLowerCase() && t.last_sign_in);
    const ask = i.invited_at && !opened
      ? `Withdraw ${i.name}'s invite and take them off the list? Their invite link stops working.`
      : `Take ${i.name} (${i.email}) off the list?${opened ? ' Their account stays.' : ''}`;
    if (!window.confirm(ask)) return;
    setSending(i.id);
    const { error } = await supabase.functions.invoke('invite-tester', { body: { requestId: i.id, remove: true } });
    setSending(null);
    if (error) {
      let msg = error.message;
      try {
        msg = ((await (error as { context?: Response }).context?.json()) as { error?: string })?.error ?? msg;
      } catch {
        /* keep msg */
      }
      return setInviteMsg((m) => ({ ...m, [i.id]: msg }));
    }
    setInvites((list) => list.filter((x) => x.id !== i.id));
  };
  // V20-453 (Dan, Nov 22): a tester's TRACK (Launch or Books), changed here; it takes effect at their next sign-in.
  const fnError = async (error: unknown) => {
    const e = error as { message?: string; context?: Response };
    try {
      return ((await e.context?.json()) as { error?: string })?.error ?? e.message ?? 'Something went wrong.';
    } catch {
      return e.message ?? 'Something went wrong.';
    }
  };
  const [trackBusy, setTrackBusy] = useState<string | null>(null);
  const [trackMsg, setTrackMsg] = useState<Record<string, string>>({});
  const changeTrack = async (email: string, track: 'launch' | 'books') => {
    if (!supabase) return;
    setTrackBusy(email);
    const { error } = await supabase.functions.invoke('invite-tester', { body: { setTrack: true, email, track } });
    setTrackBusy(null);
    if (error) {
      const msg = await fnError(error);
      return setTrackMsg((m) => ({ ...m, [email]: `Not changed: ${msg}` }));
    }
    setRows((list) => list?.map((x) => (x.email === email ? { ...x, track } : x)) ?? list);
    setTrackMsg((m) => ({ ...m, [email]: `Now on ${track === 'books' ? 'Books' : 'Launch'}. They see it next time they sign in.` }));
  };
  // V20-453 (Dan, Nov 22): PERSONAL INVITE. Straight to an email, with its track; no request needed.
  const [pEmail, setPEmail] = useState('');
  const [pName, setPName] = useState('');
  const [pTrack, setPTrack] = useState<'launch' | 'books'>('books');
  const [pBusy, setPBusy] = useState(false);
  const [pMsg, setPMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const personalInvite = async () => {
    if (!supabase || pBusy) return;
    const email = pEmail.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return setPMsg({ ok: false, text: 'That email doesn\'t look right.' });
    setPBusy(true);
    const { error } = await supabase.functions.invoke('invite-tester', { body: { email, name: pName.trim(), track: pTrack } });
    setPBusy(false);
    if (error) return setPMsg({ ok: false, text: await fnError(error) });
    setPMsg({ ok: true, text: `Invite sent to ${email} on the ${pTrack === 'books' ? 'Books' : 'Launch'} track.` });
    setPEmail('');
    setPName('');
    void load();
  };
  const load = async () => {
    if (!supabase) return setErr('No database connection.');
    setErr(null);
    const [a, b, n] = await Promise.all([supabase.rpc('admin_beta_overview'), supabase.rpc('admin_invite_requests'), supabase.rpc('admin_tester_notes')]);
    if (a.error || b.error) return setErr((a.error ?? b.error)!.message);
    setNotes(Object.fromEntries(((n.data ?? []) as { email: string; note: string }[]).map((x) => [x.email.toLowerCase(), x.note])));
    setRows((a.data ?? []) as TesterRow[]);
    setInvites((b.data ?? []) as InviteRow[]);
    // V20-446: beta feedback, newest first (only the admin can read it).
    const f = await supabase.from('feedback').select('*').order('created_at', { ascending: false }).limit(300);
    if (!f.error) setFeedback((f.data ?? []) as FeedbackRow[]);
  };
  const setFbStatus = async (id: string, status: FeedbackRow['status']) => {
    if (!supabase) return;
    setFeedback((l) => l.map((x) => (x.id === id ? { ...x, status } : x)));
    await supabase.from('feedback').update({ status }).eq('id', id);
  };
  useEffect(() => {
    void load();
  }, []);
  const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('en-CA', { month: 'short', day: 'numeric' }) : '—');
  const mins = (s: number | null) => (s == null ? '—' : `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s`);
  const setupLabel = (r: TesterRow) => (r.setup === 'done' ? 'Done' : r.setup === 'not started' ? 'Not started' : `Step ${r.setup} of 4`);
  return (
    <div className="beta-admin">
      <div className="beta-admin-head">
        <div className="beta-sec-title">
          <h3 className="timed-title settings-section">Beta testers</h3>
          <Chev k="testers" label="beta testers" />
        </div>
        <div className="beta-admin-tools">
          {/* V20-360 / V20-362 (Dan, Nov 19): MAIN / BETA switch for the Launch Page itself: Beta shows the lean
              version testers get (kept on this device). */}
          {/* V20-360 / V20-362 (Dan, Nov 19): MAIN / BETA switch for the Launch Page itself: Beta shows the lean
              version testers get (kept on this device). V20-453b (Dan, Nov 22): no Books preview here; the Books track
              is set on an account (FNTSY LVNG is the Books test account). */}
          <span className="beta-mode is-live" title="Flip your Launch Page between main (everything) and the lean beta testers get">
            <span className={`beta-mode-label${lpMode === 'main' ? ' is-on' : ''}`}>Main</span>
            <button
              type="button"
              role="switch"
              aria-checked={lpMode === 'beta'}
              aria-label="Launch Page: Main or Beta"
              className={`module-switch${lpMode === 'beta' ? ' is-on' : ''}`}
              onClick={() => onLpMode?.(lpMode === 'beta' ? 'main' : 'beta')}
            >
              <span />
            </button>
            <span className={`beta-mode-label${lpMode === 'beta' ? ' is-on' : ''}`}>Beta</span>
          </span>
          <button type="button" className="btn btn-quiet" onClick={() => void load()}>
            Refresh
          </button>
        </div>
      </div>
      <p className="field-hint">Only you see this. Numbers only: never what's in anyone's tasks. Setup goal: under 10 minutes.</p>
      {err && <p className="field-error">{err}</p>}
      {!shut.testers && !rows && !err && <p className="field-hint">Loading…</p>}
      {!shut.testers && rows && (
        <div className="beta-admin-scroll">
          <table className="beta-admin-table">
            <thead>
              <tr>
                <th>Email</th>
                <th>Joined</th>
                <th>Setup</th>
                <th>Setup time</th>
                <th>Days opened</th>
                <th>Last 7 days</th>
                <th>Last in</th>
                <th>Track</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <Fragment key={r.email}>
                  <tr className="tester-row">
                    <td>{r.email}</td>
                    <td>{day(r.joined)}</td>
                    <td>{setupLabel(r)}</td>
                    <td className={r.setup_seconds != null && r.setup_seconds > 600 ? 'is-over' : undefined}>{mins(r.setup_seconds)}</td>
                    <td>{r.days_opened}</td>
                    <td>{r.days_7}</td>
                    <td>{day(r.last_open ?? r.last_sign_in)}</td>
                    <td>
                      {r.track === 'admin' ? (
                        <span className="field-hint">You</span>
                      ) : (
                        <select className="track-pick" aria-label={`Track for ${r.email}`} value={r.track ?? 'launch'} disabled={trackBusy === r.email} onChange={(e) => void changeTrack(r.email, e.target.value as 'launch' | 'books')}>
                          <option value="launch">Launch</option>
                          <option value="books">Books</option>
                        </select>
                      )}
                    </td>
                  </tr>
                  <tr className="tester-note-row">
                    <td colSpan={8}>
                      <TesterGates r={r} feedback={feedback.filter((f) => (f.email ?? '').toLowerCase() === r.email.toLowerCase())} />
                      {trackMsg[r.email] && <span className="field-hint tester-track-msg">{trackMsg[r.email]}</span>}
                      <TesterNote email={r.email} value={noteFor(r.email)} onSaved={keepNote} />
                    </td>
                  </tr>
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="beta-sec-title">
        <h3 className="timed-title settings-section">Personal invite</h3>
        <Chev k="personal" label="personal invite" />
      </div>
      {!shut.personal && (
        <form
          className="personal-invite"
          onSubmit={(e) => {
            e.preventDefault();
            void personalInvite();
          }}
        >
          <label className="field">
            <span>Name</span>
            <input value={pName} onChange={(e) => setPName(e.target.value)} placeholder="Optional" autoComplete="off" />
          </label>
          <label className="field">
            <span>Email</span>
            <input type="email" required value={pEmail} onChange={(e) => { setPEmail(e.target.value); setPMsg(null); }} placeholder="name@example.com" autoComplete="off" />
          </label>
          <div className="field">
            <span>Track</span>
            <div className="beta-mode beta-mode-3" role="radiogroup" aria-label="Track">
              {([['launch', 'Launch'], ['books', 'Books']] as const).map(([t, label]) => (
                <button key={t} type="button" role="radio" aria-checked={pTrack === t} className={`fb-status beta-mode-pick${pTrack === t ? ' is-on' : ''}`} onClick={() => setPTrack(t)}>
                  {label}
                </button>
              ))}
            </div>
          </div>
          <button type="submit" className="btn personal-invite-send" disabled={pBusy}>
            {pBusy ? 'Sending…' : 'Send invite'}
          </button>
          {pMsg && <p className={`field-hint personal-invite-msg${pMsg.ok ? '' : ' pw-bad'}`}>{pMsg.text}</p>}
        </form>
      )}
      <div className="beta-sec-title">
        <h3 className="timed-title settings-section">Invite requests ({invites.length})</h3>
        <Chev k="invites" label="invite requests" />
      </div>
      {shut.invites ? null : invites.length === 0 ? (
        <p className="field-hint">None yet.</p>
      ) : (
        <ul className="beta-admin-invites">
          {invites.map((i) => (
            <li key={i.id} className="beta-invite-row">
              {/* V20-437 (Dan, Nov 20): name, then email · asked date on one line (no stray dots), the note, your notes box. */}
              <div className="beta-invite-body">
                <b className="beta-invite-name">{i.name}</b>
                <span className="beta-invite-meta">
                  <a href={`mailto:${i.email}`}>{i.email}</a> · asked {day(i.created_at)}
                </span>
                {i.note ? <span className="field-hint beta-invite-note">{i.note}</span> : null}
                {inviteMsg[i.id] && <span className="field-hint beta-invite-msg">{inviteMsg[i.id]}</span>}
                <TesterNote email={i.email} value={noteFor(i.email)} onSaved={keepNote} />
              </div>
              {/* V20-443b (Dan, Nov 20): INVITED <date> on top; under it the pill (RESEND or INVITE) with the × beside it. */}
              <div className="beta-invite-side">
                {i.invited_at && <span className="beta-invited">Invited {day(i.invited_at)}</span>}
                <div className="beta-invite-acts">
                  {!i.invited_at ? (
                    <button type="button" className="btn" disabled={sending === i.id} onClick={() => void invite(i)}>
                      {sending === i.id ? 'Sending…' : 'Invite'}
                    </button>
                  ) : (
                    // V20-441: RESEND until they've signed in (a fresh one-time link).
                    !rows?.some((t) => t.email.toLowerCase() === i.email.toLowerCase() && t.last_sign_in) && (
                      <button type="button" className="btn btn-quiet beta-resend" disabled={sending === i.id} onClick={() => void invite(i, true)}>
                        {sending === i.id ? 'Sending…' : 'Resend'}
                      </button>
                    )
                  )}
                  <button type="button" className="icon-btn beta-remove" aria-label={`Take ${i.name} off the list`} title={i.invited_at ? 'Withdraw the invite and take off the list' : 'Take off the list'} disabled={sending === i.id} onClick={() => void removeRequest(i)}>
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12" /></svg>
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      {/* V20-446 (Dan, Nov 20): what testers sent from the Feedback flag and "How was setup?". */}
      <div className="beta-sec-title">
        <h3 className="timed-title settings-section">Feedback ({feedback.filter((x) => x.status === 'new').length} new)</h3>
        <Chev k="feedback" label="feedback" />
      </div>
      {shut.feedback ? null : feedback.length === 0 ? (
        <p className="field-hint">None yet.</p>
      ) : (
        <ul className="beta-feedback">
          {feedback.map((f) => (
            <li key={f.id} className={`beta-feedback-row is-${f.status}`}>
              <div className="beta-feedback-body">
                <div className="beta-feedback-top">
                  {f.feeling ? <span className="beta-feedback-face" title={`Feeling ${f.feeling} of 5`}>{FEEL_FACE[f.feeling]}</span> : null}
                  <b>{f.kind === 'setup' ? 'Setup' : f.kind === 'day14' ? `Day 14 fit: ${f.hangup ?? '—'}` : f.hangup ?? 'Feedback'}</b>
                  {f.kind === 'setup' && f.hangup ? <span> · {f.hangup}</span> : null}
                </div>
                {f.words && <p className="beta-feedback-words">{f.words}</p>}
                <span className="field-hint">
                  {f.email ?? 'someone'} · {day(f.created_at)} {new Date(f.created_at).toLocaleTimeString('en-CA', { hour: 'numeric', minute: '2-digit' })}
                  {f.page ? ` · ${f.page}` : ''}
                  {f.device ? ` · ${[f.device.type, f.device.browser, f.device.screen].filter(Boolean).join(' ')}` : ''}
                  {f.kind === 'setup' && f.setup_seconds != null ? ` · setup ${mins(f.setup_seconds)}` : ''}
                  {f.app_build ? ` · build ${f.app_build}` : ''}
                  {f.bug_ref ? ` · ${f.bug_ref}` : ''}
                </span>
              </div>
              <div className="beta-feedback-status" role="radiogroup" aria-label="Status">
                {(['new', 'seen', 'fixed'] as const).map((st) => (
                  <button key={st} type="button" role="radio" aria-checked={f.status === st} className={`fb-status${f.status === st ? ' is-on' : ''}`} onClick={() => void setFbStatus(f.id, st)}>
                    {st}
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
