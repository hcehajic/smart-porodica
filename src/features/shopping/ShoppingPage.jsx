import * as React from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, errorMessage, toast } from '../../lib/api';
import { useSession, useTable } from '../../lib/session';
import { Avatar, Empty, Field, Icon, Sheet } from '../../ui/kit';

export const CATEGORY_KEYWORDS = [
  [
    'Voće i povrće',
    'banan.jabuk.krušk.paradajz.krastav.luk.krompir.mrkv.paprik.salat.limun.naranč.narandž.grožđ.jagod.kupus.tikvic.blitv.špinat.avokad.mandarin.kivi.voće.povrće.peršun.bijeli luk'.split(
      '.',
    ),
  ],
  [
    'Mliječno',
    ['mlijek', 'jogurt', 'sir', 'kajmak', 'pavlak', 'vrhnj', 'maslac', 'puter', 'kefir', 'jaja', 'mileram', 'feta'],
  ],
  ['Pekara', ['hljeb', 'kruh', 'pecivo', 'kifl', 'somun', 'lepinj', 'tost', 'burek', 'pita', 'kroasan']],
  [
    'Meso i riba',
    [
      'meso',
      'piletin',
      'pileć',
      'junet',
      'teletin',
      'mljeven',
      'sudžuk',
      'suho meso',
      'riba',
      'tuna',
      'kobasic',
      'ćevap',
      'hrenovk',
      'šunk',
      'pršut',
      'pašteta',
    ],
  ],
  [
    'Namirnice',
    'brašn.šećer.so.sol .ulje.riž.tjestenin.makaron.špaget.kafa.kahva.čaj.kakao.med.džem.ajvar.konzerv.grah.leća.začin.biber.vegeta.kvasac.prašak.ocat.sirće.žitarice.zob.pahuljic.kečap.majonez.senf'.split(
      '.',
    ),
  ],
  ['Pića', ['voda', 'sok', 'cola', 'pivo', 'vino', 'mineraln', 'kisel']],
  [
    'Slatkiši i grickalice',
    ['čokolad', 'keks', 'bombon', 'čips', 'smoki', 'grickal', 'sladoled', 'napolitank', 'kroki'],
  ],
  [
    'Beba i higijena',
    [
      'pelen',
      'vlažn',
      'maramic',
      'pasta za zube',
      'četkic',
      'šampon',
      'sapun',
      'gel',
      'dezodorans',
      'uložak',
      'ulošc',
      'toalet',
      'wc papir',
      'papirn',
      'krema',
      'bebi',
      'kašic',
      'formul',
      'adapt',
    ],
  ],
  [
    'Kućna hemija',
    [
      'deterdžent',
      'omekšiva',
      'sredstvo',
      'jelen',
      'domestos',
      'kesa',
      'kese',
      'folij',
      'spužv',
      'krpa',
      'tablete za suđe',
      'sijalic',
      'baterij',
    ],
  ],
  [
    'Apoteka',
    ['sirup', 'tablet', 'lijek', 'flaster', 'vitamin', 'brufen', 'paracetamol', 'kapi', 'zavoj', 'toplomjer'],
  ],
];

export const CATEGORIES = [...CATEGORY_KEYWORDS.map((e) => e[0]), 'Ostalo'];

export const COMMON_ITEMS = ['Mlijeko', 'Hljeb', 'Jaja', 'Banane', 'Kafa', 'Sir', 'Jogurt', 'Voda'];

export const HISTORY_KEY = 'gnijezdo-shop-history';

export function guessCategory(e, name) {
  let n = ` ${e.toLowerCase()} `;
  for (let [e, t] of CATEGORY_KEYWORDS) {
    if (t.some((e) => n.includes(e))) {
      return e;
    }
  }
  if (name.toLowerCase().includes('apotek')) {
    return 'Apoteka';
  }
  if (name.toLowerCase().includes('pijac')) {
    return 'Voće i povrće';
  }
  return 'Ostalo';
}

export function loadHistory() {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) || '{}');
  } catch {
    return {};
  }
}

export function rememberItem(e) {
  let t = loadHistory();
  let n = e.trim();
  t[n] = (t[n] || 0) + 1;
  localStorage.setItem(HISTORY_KEY, JSON.stringify(t));
}

export function ShoppingPage() {
  let { family, members, me: me_1 } = useSession();
  let family_id = family.id;
  let [i, a] = useSearchParams();
  let { rows } = useTable('shopping_lists', family_id);
  let { rows: rows_1, setRows } = useTable('shopping_items', family_id);
  let l = React.useMemo(() => [...rows].sort((e, t) => e.position - t.position), [rows]);
  let [u, setU] = React.useState(null);
  let f = l.find((e) => e.id === u) ?? l[0];
  let [p, setP] = React.useState('');
  let [h, setH] = React.useState(false);
  let [v, setV] = React.useState(false);
  let [b, setB] = React.useState(null);
  let [S, setS] = React.useState('');
  let [w, setW] = React.useState([]);
  let eeRef = React.useRef(null);
  React.useEffect(() => {
    if (i.get('dodaj')) {
      eeRef.current?.focus();
      i.delete('dodaj');
      a(i, {
        replace: true,
      });
    }
  }, [i, a]);
  let E = rows_1.filter((e) => e.list_id === f?.id);
  let length = E.filter((e) => e.checked).length;
  let D = E.length - length;
  let ne = React.useMemo(() => {
    let map = new Map();
    for (let t of E) {
      if (!map.has(t.category)) {
        map.set(t.category, []);
      }
      map.get(t.category).push(t);
    }
    return [...map.entries()]
      .sort((e, t) => CATEGORIES.indexOf(e[0]) - CATEGORIES.indexOf(t[0]))
      .map(([e, t]) => [
        e,
        t.sort((e, t) => Number(e.checked) - Number(t.checked) || Number(t.urgent) - Number(e.urgent)),
      ]);
  }, [E]);
  let re = React.useMemo(() => {
    let e = new Set(E.filter((e) => !e.checked).map((e) => e.name.toLowerCase()));
    let t = loadHistory();
    let n = Object.entries(t)
      .sort((e, t) => t[1] - e[1])
      .map(([e]) => e);
    return [...new Set([...n, ...COMMON_ITEMS])].filter((t) => !e.has(t.toLowerCase())).slice(0, 6);
  }, [E]);
  let ie = members.filter((e) => e.user_id && e.id !== me_1.id);
  let [ae, setAe] = React.useState(null);
  React.useEffect(() => {
    if (v) {
      api.pushMembers(family_id).then(setAe);
    }
  }, [v, family_id]);
  async function se(e, urgent = h) {
    let i = e.trim();
    if (!i || !f) {
      return;
    }
    let a = i.match(/^(.*?)(?:\s+(x\s?\d+|\d+\s?(?:kg|g|l|kom|x)))?$/i);
    let o = a?.[1]?.trim() || i;
    let note = a?.[2]?.trim() || null;
    rememberItem(o);
    setP('');
    setH(false);
    try {
      let e = await api.insert('shopping_items', {
        family_id,
        list_id: f.id,
        name: o,
        note,
        urgent,
        category: guessCategory(o, f.name),
        added_by: me_1.id,
      });
      setRows((t) => {
        if (t.some((t) => t.id === e.id)) {
          return t;
        }
        return [...t, e];
      });
    } catch (error) {
      toast('Nije dodano', errorMessage(error));
    }
  }
  async function ce(e) {
    let t = !e.checked;
    setRows((n) =>
      n.map((n) => {
        if (n.id === e.id) {
          return {
            ...n,
            checked: t,
          };
        }
        return n;
      }),
    );
    await api
      .update('shopping_items', e.id, {
        checked: t,
        checked_at: t ? new Date().toISOString() : null,
      })
      .catch(() => {});
  }
  async function le(e) {
    setRows((t) => t.filter((t) => t.id !== e.id));
    await api.remove('shopping_items', e.id).catch(() => {});
  }
  async function ue() {
    let e = E.filter((e) => e.checked).map((e) => e.id);
    setRows((t) => t.filter((t) => !e.includes(t.id)));
    await Promise.all(e.map((e) => api.remove('shopping_items', e).catch(() => {})));
  }
  async function de() {
    if (!f) {
      return;
    }
    let e = w.map((e) => members.find((t) => t.id === e)?.name).filter(Boolean);
    let length = E.filter((e) => !e.checked && e.urgent).length;
    let a = await api.notify({
      family_id,
      to: w,
      title: `${me_1.name}: ${f.name}`,
      body: `${me_1.name} ti je poslao/la spisak (${D} ${D === 1 ? 'stavka' : 'stavki'})${length ? `, ${length} hitno` : ''}.`,
      url: '/kupovina',
    });
    setV(false);
    if (!api.demo) {
      switch (a) {
        case null:
          toast('Nije poslano', 'Provjeri internet pa pokušaj ponovo.');
          break;
        case 0:
          toast(
            'Obavijest nije stigla',
            `${e.join(', ')} još nema uključene notifikacije. Neka otvori Smart porodicu → Više → Notifikacije → Uključi.`,
          );
          break;
        default:
          toast('Poslano!', `${e.join(', ')} ${e.length > 1 ? 'su obaviješteni' : 'je obaviješten/a'}.`);
      }
    }
  }
  async function fe() {
    if (f) {
      await api.notify({
        family_id,
        title: 'Kupovina završena',
        body: `${me_1.name} je kupio/la sve sa spiska „${f.name}”.`,
        url: '/kupovina',
      });
      if (!api.demo) {
        toast('Javljeno!', 'Svi znaju da je kupovina gotova.');
      }
      ue();
    }
  }
  async function pe(e) {
    e.preventDefault();
    let t = S.trim();
    if (t) {
      try {
        if (b === 'new') {
          let e = await api.insert('shopping_lists', {
            family_id,
            name: t,
            position: l.length,
          });
          setU(e.id);
        } else {
          if (f) {
            await api.update('shopping_lists', f.id, {
              name: t,
            });
          }
        }
        setB(null);
      } catch (error) {
        toast('Greška', errorMessage(error));
      }
    }
  }
  async function me() {
    if (f && confirm(`Obrisati spisak „${f.name}” i sve stavke u njemu?`)) {
      await api.remove('shopping_lists', f.id);
      setU(null);
      setB(null);
    }
  }
  return (
    <div
      className="screen"
      style={{
        paddingBottom: 180,
      }}
    >
      <header className="topbar rise">
        <h1>Kupovina</h1>
        <div
          className="row"
          style={{
            gap: 6,
            background: 'var(--ok-bg)',
            color: 'var(--ok-fg)',
            fontSize: 12,
            fontWeight: 800,
            padding: '6px 10px',
            borderRadius: 999,
          }}
        >
          <span
            className="dot"
            style={{
              background: 'var(--ok)',
            }}
          />
          {' Uživo'}
        </div>
      </header>
      <div className="chips scroll rise d1">
        {l.map((e) => {
          let length = rows_1.filter((t) => t.list_id === e.id && !t.checked).length;
          return (
            <button key={e.id} className={`chip ${e.id === f?.id ? 'on' : ''}`} onClick={() => setU(e.id)}>
              {e.name}
              {' · '}
              {length}
            </button>
          );
        })}
        <button
          className="chip dashed"
          onClick={() => {
            setS('');
            setB('new');
          }}
          aria-label="Novi spisak"
        >
          <Icon name="plus" size={16} stroke={2.6} />
          {' Spisak'}
        </button>
        {f && (
          <button
            className="chip"
            onClick={() => {
              setS(f.name);
              setB('edit');
            }}
            aria-label="Uredi spisak"
          >
            <Icon name="edit" size={16} />
          </button>
        )}
      </div>
      <form
        className="addbar rise d1"
        onSubmit={(e) => {
          e.preventDefault();
          se(p);
        }}
      >
        <label className="box">
          <span className="sr-only">Dodaj stavku</span>
          <Icon name="plus" size={20} stroke={2.2} />
          <input
            ref={eeRef}
            value={p}
            onChange={(e) => setP(e.target.value)}
            placeholder="Dodaj stavku… (npr. Jaja x10)"
            enterKeyHint="done"
          />
          <button
            type="button"
            className="chip"
            onClick={() => setH(!h)}
            aria-pressed={h}
            style={{
              padding: '7px 10px',
              background: h ? 'var(--bad-bg)' : 'var(--bg)',
              color: h ? 'var(--bad-fg)' : 'var(--muted)',
            }}
          >
            hitno
          </button>
        </label>
        <button
          className="iconbtn violet"
          style={{
            width: 50,
            height: 50,
            borderRadius: 16,
          }}
          aria-label="Dodaj"
          disabled={!p.trim()}
        >
          <Icon name="check" stroke={2.6} />
        </button>
      </form>
      {re.length > 0 && (
        <div
          className="stack rise d2"
          style={{
            gap: 6,
          }}
        >
          <div className="label">Često kupujemo · dodirni za dodati</div>
          <div className="chips">
            {re.map((e) => (
              <button key={e} className="chip dashed" onClick={() => se(e, false)}>
                {'+ '}
                {e}
              </button>
            ))}
          </div>
        </div>
      )}
      {E.length === 0 ? (
        <Empty icon="bag" text="Spisak je prazan. Dodaj prvu stavku gore." />
      ) : (
        <div
          className="card rise d3"
          style={{
            padding: '10px 14px',
          }}
        >
          <div
            className="row"
            style={{
              gap: 10,
              paddingBottom: 4,
            }}
          >
            <div
              className="bar grow"
              style={{
                height: 8,
              }}
            >
              <div
                style={{
                  width: `${E.length ? (length / E.length) * 100 : 0}%`,
                  background: 'var(--ok)',
                }}
              />
            </div>
            <span
              style={{
                fontSize: 12,
                fontWeight: 800,
                color: 'var(--muted)',
              }}
            >
              {length}
              {' / '}
              {E.length}
              {' kupljeno'}
            </span>
          </div>
          {ne.map(([e, t]) => (
            <div key={e}>
              <div
                className="label"
                style={{
                  padding: '10px 0 2px',
                }}
              >
                {e}
              </div>
              {t.map((e) => (
                <div
                  key={e.id}
                  className="row slide"
                  style={{
                    minHeight: 44,
                    gap: 10,
                  }}
                >
                  <button
                    onClick={() => ce(e)}
                    className="row grow"
                    style={{
                      border: 0,
                      background: 'none',
                      padding: '4px 0',
                      textAlign: 'left',
                      gap: 12,
                    }}
                    aria-pressed={e.checked}
                  >
                    <span className={`box-check ${e.checked ? 'on pop' : ''}`}>
                      {e.checked && <Icon name="check" size={16} stroke={3} />}
                    </span>
                    <span
                      className={`grow ${e.checked ? 'done-text' : ''}`}
                      style={{
                        fontSize: 15,
                        fontWeight: 700,
                      }}
                    >
                      {e.name}
                    </span>
                    {e.note && <span className="pill none">{e.note}</span>}
                    {e.urgent && !e.checked && <span className="pill bad">hitno</span>}
                  </button>
                  {e.checked && (
                    <button
                      className="iconbtn"
                      style={{
                        width: 36,
                        height: 36,
                        background: 'transparent',
                        color: 'var(--muted)',
                      }}
                      onClick={() => le(e)}
                      aria-label={`Ukloni ${e.name}`}
                    >
                      <Icon name="x" size={18} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          ))}
          {length > 0 && (
            <button
              className="linkbtn"
              style={{
                marginTop: 6,
              }}
              onClick={ue}
            >
              Očisti kupljeno ({length})
            </button>
          )}
        </div>
      )}
      <div className="bottom-action">
        {D > 0 ? (
          <button
            className="btn primary big block"
            onClick={() => {
              setW(ie.map((e) => e.id).slice(0, 1));
              setV(true);
            }}
            disabled={ie.length === 0}
            style={{
              boxShadow: '0 10px 24px rgba(14,124,123,.35)',
            }}
          >
            {ie.length === 0 ? (
              'Pozovi člana da mu šalješ spisak'
            ) : (
              <>
                {'Pošalji spisak '}
                <Icon name="send" size={20} />
              </>
            )}
          </button>
        ) : E.length > 0 ? (
          <button className="btn ok big block pop" onClick={fe}>
            <Icon name="check" stroke={2.6} />
            {' Sve kupljeno · javi ostalima'}
          </button>
        ) : null}
      </div>
      <Sheet open={v} onClose={() => setV(false)} title="Kome šalješ spisak?">
        <div className="stack">
          {ie.map((e) => {
            let t = w.includes(e.id);
            return (
              <button
                key={e.id}
                className="card row"
                style={{
                  border: 0,
                  textAlign: 'left',
                  boxShadow: t ? '0 0 0 3px var(--violet)' : 'none',
                }}
                onClick={() => setW(t ? w.filter((t) => t !== e.id) : [...w, e.id])}
              >
                <Avatar m={e} size={40} />
                <span className="grow">
                  <span
                    style={{
                      display: 'block',
                      fontWeight: 800,
                    }}
                  >
                    {e.name}
                  </span>
                  {ae && (
                    <span
                      style={{
                        display: 'block',
                        fontSize: 12.5,
                        fontWeight: 700,
                        color: ae.includes(e.id) ? 'var(--ok-fg)' : 'var(--bad-fg)',
                      }}
                    >
                      {ae.includes(e.id) ? 'notifikacije uključene' : 'nema uključene notifikacije'}
                    </span>
                  )}
                </span>
                <span className={`box-check ${t ? 'on' : ''}`}>{t && <Icon name="check" size={16} stroke={3} />}</span>
              </button>
            );
          })}
        </div>
        <button className="btn primary big block" disabled={!w.length} onClick={de}>
          {'Pošalji · '}
          {D} {D === 1 ? 'stavka' : 'stavki'}
        </button>
      </Sheet>
      <Sheet open={b !== null} onClose={() => setB(null)} title={b === 'new' ? 'Novi spisak' : 'Uredi spisak'}>
        <form
          className="stack"
          style={{
            gap: 12,
          }}
          onSubmit={pe}
        >
          <Field label="Naziv">
            <input value={S} onChange={(e) => setS(e.target.value)} placeholder="npr. Za vikendicu" required />
          </Field>
          <button className="btn primary big block">Sačuvaj</button>
          {b === 'edit' && (
            <button type="button" className="btn danger block" onClick={me}>
              <Icon name="trash" size={18} />
              {' Obriši spisak'}
            </button>
          )}
        </form>
      </Sheet>
    </div>
  );
}
