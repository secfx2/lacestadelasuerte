'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useMemo, useState } from 'react';
import Icon from '../../components/Icon';
import FoodImg from '../../components/FoodImg';
import { Bar, Check, PageSkeleton, MacroLine, Sheet, useToast } from '../../components/ui';
import ProductImg, { StoreChip } from '../../components/ProductImg';
import { useAppState, useHydrated, update } from '../../lib/store';
import { NIGHT_SNACK } from '../../lib/recipes';
import { mealFor, recipeMacrosFor, dayMacrosFor, mealChange } from '../../lib/plan';
import { slotsFor } from '../../lib/sleep';
import SuppChips from '../../components/SuppChips';
import { workoutForDay } from '../../lib/coach';
import { buildShoppingList, shoppingText, STORE_PLAN, CATEGORY_EMOJI, PANTRY_NOTE } from '../../lib/shopping';
import { DAY_NAMES, DAY_SHORT, todayISO, weekdayIdx, mondayOf, addDays } from '../../lib/dates';
import { DAILY_TARGETS } from '../../lib/program';

export default function DietaPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Dieta />
    </Suspense>
  );
}

function Dieta() {
  const params = useSearchParams();
  const router = useRouter();
  const hydrated = useHydrated();
  const tab = params.get('tab') || 'menu';
  const todayIdx = hydrated ? weekdayIdx(todayISO()) : 0;
  const dayIdx = params.get('dia') != null ? Number(params.get('dia')) : todayIdx;
  const go = (q) => router.replace(`/dieta?${new URLSearchParams(q).toString()}`, { scroll: false });

  if (!hydrated) return <PageSkeleton />;

  return (
    <>
      <header className="page-head">
        <div>
          <div className="eyebrow">~2.300 kcal entreno · ~2.100 descanso · 190-210 g proteína</div>
          <h1>Dieta</h1>
          <p className="sub">Sin verdura slimy ni crujiente: toda va triturada, en crema o escondida.</p>
        </div>
      </header>

      <div className="tabs" style={{ marginBottom: 16 }}>
        {[
          ['menu', 'Menú'],
          ['compra', 'Compra'],
          ['reglas', 'Reglas'],
        ].map(([k, l]) => (
          <button key={k} className={`tab${tab === k ? ' on' : ''}`} onClick={() => go({ tab: k, ...(k === 'menu' ? { dia: dayIdx } : {}) })}>
            {l}
          </button>
        ))}
      </div>

      {tab === 'menu' && <Menu dayIdx={dayIdx} todayIdx={todayIdx} onDay={(i) => go({ tab: 'menu', dia: i })} />}
      {tab === 'compra' && <Shopping />}
      {tab === 'reglas' && <Rules />}
    </>
  );
}

function Menu({ dayIdx, todayIdx, onDay }) {
  const s = useAppState();
  // El día de ESTA semana que estás mirando (así salen los cambios de tu asesor y las horas ajustadas)
  const iso = addDays(mondayOf(todayISO()), dayIdx);
  const tot = dayMacrosFor(s, iso);
  const isToday = dayIdx === todayIdx;
  const eaten = s.days[iso]?.meals || {};
  const slots = slotsFor(s, iso);
  const rest = !!workoutForDay(s, iso).rest;
  return (
    <>
      <div className="chips" style={{ marginBottom: 14 }}>
        {DAY_SHORT.map((d, i) => (
          <button key={d} className={`chip${i === dayIdx ? ' on' : ''}${i === todayIdx ? ' today' : ''}`} onClick={() => onDay(i)}>
            {DAY_NAMES[i]}
            {i === todayIdx ? ' · hoy' : ''}
          </button>
        ))}
      </div>

      <div className="card" style={{ marginBottom: 14 }}>
        <div className="spread">
          <div>
            <div className="small muted">Total {DAY_NAMES[dayIdx].toLowerCase()}</div>
            <MacroLine m={tot} />
          </div>
          <span className={`pill ${dayIdx === 6 ? 'cyan' : dayIdx === 5 ? 'amber' : 'lime'}`}>
            {dayIdx === 6 ? 'Descanso' : dayIdx === 5 ? 'Cena libre' : 'Entreno'}
          </span>
        </div>
        <div style={{ marginTop: 10 }}>
          <Bar pct={tot.p / 220} />
          <div className="tiny muted" style={{ marginTop: 5 }}>
            Proteína {tot.p} g · Fibra {tot.fib} g (objetivo 30 g)
          </div>
        </div>
      </div>

      <div className="stack">
        {slots.map((sl) => {
          const r = mealFor(s, iso, sl.key);
          const m = recipeMacrosFor(r);
          const changed = mealChange(s, iso, sl.key);
          return (
            <div key={sl.key} className="stack" style={{ gap: 6 }}>
            <Link href={`/receta/${r.id}?slot=${sl.key}&d=${iso}`} className="card flush row" style={{ gap: 0, alignItems: 'stretch' }}>
              <FoodImg recipe={r} style={{ width: 108, minHeight: 108, flex: 'none' }} sizes="120px" />
              <div className="grow" style={{ padding: '12px 14px' }}>
                <div className="spread">
                  <span className="tiny muted" style={{ fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    {sl.emoji} {sl.label} · {sl.time}
                  </span>
                  {eaten[sl.key] && <span className="pill lime">✓</span>}
                </div>
                <div style={{ fontWeight: 650, marginTop: 4, lineHeight: 1.25 }}>{r.name}</div>
                {changed && <div className="tiny" style={{ color: 'var(--lime)', marginTop: 2 }}>✨ {changed === 'dia' ? 'Cambiada solo este día' : 'Cambiada por tu asesor'}</div>}
                <div style={{ marginTop: 6 }}>
                  <MacroLine m={m} compact />
                </div>
              </div>
            </Link>
            <SuppChips s={s} iso={iso} slot={sl.key} rest={rest} style={{ padding: '0 4px' }} />
            </div>
          );
        })}
        <div className="card" style={{ padding: '10px 12px' }}>
          <SuppChips s={s} iso={iso} slot="noche" label="Al acostarte" />
        </div>
      </div>

      {dayIdx === 5 && (
        <div className="hint warn" style={{ marginTop: 14 }}>
          <Icon name="info" size={18} />
          <span>
            <b>Cena libre controlada.</b> Si sales a cenar en vez de la hamburguesa: elige 1 plato principal con proteína, sin entrante frito, postre o 2 cervezas (no las dos cosas). Mañana vuelves al plan sin compensar.
          </span>
        </div>
      )}
      {dayIdx === 6 && (
        <div className="hint" style={{ marginTop: 14 }}>
          <Icon name="info" size={18} />
          <span>Día de descanso: misma proteína, menos hidratos (la merienda cambia). ~2.100 kcal.</span>
        </div>
      )}
      <div className="hint" style={{ marginTop: 10 }}>
        <Icon name="moon" size={18} />
        <span>
          <b>{NIGHT_SNACK.name}:</b> {NIGHT_SNACK.text}
        </span>
      </div>
      <p className="tiny faint" style={{ marginTop: 12 }}>
        Agua: {String(DAILY_TARGETS.waterMl / 1000).replace('.', ',')} L al día (la leche, los batidos y las cremas suman aparte). Pesa la comida en crudo las 2 primeras semanas; luego ya lo harás a ojo.
      </p>
    </>
  );
}

function Shopping() {
  const s = useAppState();
  const [toast, showToast] = useToast();
  const [view, setView] = useState(null); // producto ampliado
  const week = mondayOf(todayISO());
  const checked = s.shopping[week] || {};
  const groups = useMemo(() => buildShoppingList(s, week), [s.custom, week]);
  const toggle = (k) =>
    update((d) => {
      d.shopping[week] = { ...(d.shopping[week] || {}), [k]: !d.shopping[week]?.[k] };
    });
  const total = groups.reduce((a, g) => a + g.items.length, 0);
  const done = groups.reduce((a, g) => a + g.items.filter((it) => checked[it.k]).length, 0);
  const share = async () => {
    const text = shoppingText(groups, checked);
    try {
      if (navigator.share) await navigator.share({ title: 'Compra de la semana', text });
      else {
        await navigator.clipboard.writeText(text);
        showToast('Lista copiada 📋');
      }
    } catch {
      try {
        await navigator.clipboard.writeText(text);
        showToast('Lista copiada 📋');
      } catch {
        showToast('No se pudo copiar');
      }
    }
  };
  const reset = () => update((d) => (d.shopping[week] = {}));
  return (
    <>
      {toast}
      <div className="card" style={{ marginBottom: 14 }}>
        <div className="spread">
          <div>
            <h3>Compra semanal</h3>
            <p className="small muted">Para los 7 días del menú (1 persona). Redondeado hacia arriba.</p>
          </div>
          <span className="pill lime num">
            {done}/{total}
          </span>
        </div>
        <div style={{ marginTop: 10 }}>
          <Bar pct={done / total} />
        </div>
        <div className="row wrap" style={{ marginTop: 12 }}>
          <button className="btn sm primary" onClick={share}>
            <Icon name="cart" size={15} /> Copiar / compartir lo que falta
          </button>
          {done > 0 && (
            <button className="btn sm ghost" onClick={reset}>
              Desmarcar todo
            </button>
          )}
        </div>
      </div>

      <div className="card accent-amber" style={{ marginBottom: 14, background: 'linear-gradient(150deg,#2a1f0e 0%,var(--card) 60%)', borderColor: 'rgba(255,181,71,0.18)' }}>
        <div className="tile-label" style={{ color: 'var(--amber)' }}>
          <Icon name="cart" size={14} /> Dónde comprar
        </div>
        <h3 style={{ marginTop: 6 }}>Todo en {STORE_PLAN.main} ✓</h3>
        <p className="small muted" style={{ marginTop: 4 }}>{STORE_PLAN.why}</p>
        <ul className="ul small" style={{ marginTop: 10 }}>
          {STORE_PLAN.alternatives.map((a) => (
            <li key={a.name}>
              <b>{a.name}:</b> <span className="muted">{a.text}</span>
            </li>
          ))}
        </ul>
        <details style={{ marginTop: 10 }}>
          <summary className="small muted" style={{ cursor: 'pointer' }}>
            Trucos para comprar mejor
          </summary>
          <ul className="ul small" style={{ marginTop: 8 }}>
            {STORE_PLAN.tips.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </details>
      </div>

      <div className="stack">
        {groups.map((g) => (
          <div key={g.cat} className="card">
            <div className="section-title" style={{ margin: '0 0 4px' }}>
              {CATEGORY_EMOJI[g.cat]} {g.cat}
            </div>
            <div className="list">
              {g.items.map((it) => (
                <div key={it.k} className="list-item" style={{ padding: '9px 0' }}>
                  <Check on={checked[it.k]} round onClick={() => toggle(it.k)} label="Comprado" />
                  <button
                    onClick={() => setView({ ...it, cat: g.cat })}
                    style={{ background: 'none', border: 0, padding: 0, opacity: checked[it.k] ? 0.45 : 1 }}
                    aria-label={`Ver foto de ${it.name}`}
                  >
                    <ProductImg k={it.k} cat={g.cat} size={52} />
                  </button>
                  <div className="grow" style={{ opacity: checked[it.k] ? 0.5 : 1, minWidth: 0 }}>
                    <div style={{ textDecoration: checked[it.k] ? 'line-through' : 'none', fontWeight: 550, lineHeight: 1.25 }}>{it.name}</div>
                    <div className="row wrap" style={{ gap: 6, marginTop: 4 }}>
                      <StoreChip store={it.store} />
                      {it.hint && <span className="tiny muted">{it.hint}</span>}
                    </div>
                  </div>
                  <span className="num small" style={{ whiteSpace: 'nowrap', fontWeight: 600 }}>{it.qty}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
        <div className="card soft small muted">{PANTRY_NOTE}</div>
        <p className="tiny faint">Fotos de referencia generadas con IA: te dicen qué tipo de producto buscar, no la marca exacta.</p>
      </div>

      <Sheet open={!!view} onClose={() => setView(null)} title={view?.name || ''}>
        {view && (
          <div className="stack" style={{ gap: 12 }}>
            <ProductImg k={view.k} cat={view.cat} size={'100%'} rounded={20} sizes="(max-width: 760px) 100vw, 600px" style={{ width: '100%', height: 'auto', aspectRatio: '1 / 1', maxHeight: 420 }} />
            <div className="spread">
              <StoreChip store={view.store} />
              <span className="num" style={{ fontWeight: 700, fontSize: 18 }}>{view.qty}</span>
            </div>
            {view.hint && <p className="muted">{view.hint}</p>}
            <button
              className={`btn block ${checked[view.k] ? '' : 'primary'}`}
              onClick={() => {
                toggle(view.k);
                setView(null);
              }}
            >
              <Icon name="check" size={16} stroke={2.4} /> {checked[view.k] ? 'Desmarcar' : 'Marcar como comprado'}
            </button>
          </div>
        )}
      </Sheet>
    </>
  );
}

function Rules() {
  return (
    <div className="stack">
      <div className="card">
        <h3>🥷 Verdura escondida (sin texturas raras)</h3>
        <ul className="ul" style={{ marginTop: 10 }}>
          <li>
            <b>Sofrito triturado:</b> cebolla y zanahoria pochadas y pasadas por la batidora con el tomate triturado en el curry, la boloñesa y el arroz. Sabor sí, tropezones no (y nada de pimiento).
          </li>
          <li>
            <b>Cremas lisas tipo velouté:</b> calabaza, calabacín con quesito, zanahoria. Nada de trozos.
          </li>
          <li>
            <b>Espinaca congelada en batidos:</b> con whey de chocolate, cacao y avena no se nota nada.
          </li>
          <li>
            <b>Tomate, solo el triturado de bote</b> (salsas, pizza, curry) y un poco de tomate frito (con el atún). Nada de tomate natural, gazpacho ni salmorejo.
          </li>
          <li>
            <b>Pan en casi todas las comidas:</b> 30-60 g de pan integral o de barra para mojar o acompañar. Ya está contado en las calorías (por eso las raciones de arroz, pasta y patata son algo más pequeñas).
          </li>
          <li>
            <b>Sin fruta suelta:</b> como no te gusta, las vitaminas vienen de las cremas, la espinaca escondida, el tomate triturado y la vitamina C. La fibra, de la avena, el pan integral, la patata y el cacao puro (sin legumbre ni fruta te quedas algo corto: de ahí el psyllium). No hace falta forzarte. Si algún día te apetece: un vaso pequeño (200 ml) de zumo de naranja o piña natural sin pulpa, una manzana o melocotón en su jugo (no en almíbar).
          </li>
          <li>
            <b>Seguro:</b> vitamina C + psyllium cada día (ver Suplementos).
          </li>
        </ul>
      </div>
      <div className="card">
        <h3>🔁 Intercambios (si algo no te apetece)</h3>
        <ul className="ul" style={{ marginTop: 10 }}>
          <li>
            <b>Proteína:</b> 150 g pollo = 150 g pavo o ternera magra = 200 g pescado blanco = 140 g atún al natural = 1 huevo + 250 ml claras.
          </li>
          <li>
            <b>Hidratos:</b> 80 g arroz o pasta (crudo) = 350 g patata = 150 g pan = 100 g avena = 9 tortitas de arroz.
          </li>
          <li>
            <b>Grasa:</b> 10 ml aceite = 15 g frutos secos = 15 g chocolate 85% = 30 g queso curado.
          </li>
          <li>
            Cambiar recetas de día entre sí está bien. Lo importante es el total del día.
          </li>
        </ul>
      </div>
      <div className="card">
        <h3>🍽️ Comer fuera</h3>
        <ul className="ul" style={{ marginTop: 10 }}>
          <li>Plato a la plancha (pollo, ternera, pescado) + patata/arroz. Salsas aparte.</li>
          <li>Menú del día: primero de crema o sopa (o pasta/arroz sin pimiento), segundo plancha con pan, postre yogur o café.</li>
          <li>Hamburguesería: burger sencilla sin bacon ni salsas, y patatas compartidas.</li>
          <li>Alcohol: si bebes, cerveza 0,0 o 1-2 copas máximo. El alcohol frena la quema de grasa e hincha la cara.</li>
        </ul>
      </div>
      <div className="card">
        <h3>😤 Si tienes hambre</h3>
        <ul className="ul" style={{ marginTop: 10 }}>
          <li>Agua con gas, café solo o té antes de picar.</li>
          <li>Queso batido 0% con canela: 100 kcal y llena muchísimo.</li>
          <li>Más crema de calabaza o calabacín: mucho volumen, pocas calorías.</li>
          <li>Duerme más: dormir poco dispara el hambre al día siguiente.</li>
          <li>Hambre leve a media tarde es normal en definición. Hambre brutal todo el día = avisa a la app (pesos) y subimos calorías.</li>
        </ul>
      </div>
    </div>
  );
}
