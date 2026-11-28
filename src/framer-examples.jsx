import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Button } from './graphite/react/index.js';
import { copy } from './details.js';

const EASES = [
  { id: 'sharp', label: 'ease-out חד', value: [0.15, 1, 0.3, 1] },
  { id: 'soft', label: 'ease-out רך', value: [0.25, 1, 0.35, 1] },
  { id: 'linear', label: 'לינארי', value: [0, 0, 1, 1] },
];
const snap = (n, step, min, max) => {
  const v = Math.round(n / step) * step;
  return Math.min(max, Math.max(min, Number(v.toFixed(2))));
};
const SPLITS = [
  { id: 'words', label: 'מילים' },
  { id: 'chars', label: 'אותיות' },
  { id: 'lines', label: 'שורות' },
];
const DIRECTIONS = [
  { id: 'up', label: 'מלמטה' },
  { id: 'down', label: 'מלמעלה' },
  { id: 'right', label: 'מימין' },
  { id: 'left', label: 'משמאל' },
];

const offset = (direction, distance, unit) => {
  const d = `${distance}${unit}`;
  if (direction === 'down') return { y: `-${d}` };
  if (direction === 'right') return { x: d };
  if (direction === 'left') return { x: `-${d}` };
  return { y: d };
};

function piecesOf(text, split) {
  if (split === 'chars') return [...text];
  if (split === 'lines') {
    const lines = text.split(/\n/).map((line) => line.trim()).filter(Boolean);
    return lines.length ? lines : [text];
  }
  const words = text.trim().split(/\s+/).filter(Boolean);
  return words.length ? words : [text];
}

function Headline({ text, split, stagger, duration, distance, direction, ease, rtl }) {
  const pieces = piecesOf(text, split);
  const from = offset(direction, distance, '%');
  return (
    <motion.p
      className="fm-line"
      dir={rtl ? 'rtl' : 'ltr'}
      lang={rtl ? 'he' : 'en'}
      aria-label={text}
      initial="hidden"
      animate="show"
      variants={{ hidden: {}, show: { transition: { staggerChildren: stagger / 1000, delayChildren: 0.04 } } }}
    >
      {pieces.map((piece, i) => (
        <span className={split === 'lines' ? 'fm-mask fm-mask-line' : 'fm-mask'} key={i}>
          <motion.span
            aria-hidden
            variants={{
              hidden: { ...from, opacity: 0 },
              show: { x: 0, y: 0, opacity: 1, transition: { duration: duration / 1000, ease } },
            }}
          >{piece === ' ' ? '\u00a0' : piece}</motion.span>
        </span>
      ))}
    </motion.p>
  );
}

function TileMove({ duration, distance, direction, ease }) {
  return (
    <motion.article
      className="fm-tile"
      initial={{ ...offset(direction, distance, 'px'), opacity: 0 }}
      animate={{ x: 0, y: 0, opacity: 1 }}
      transition={{ duration: duration / 1000, ease }}
    >
      <strong>טייל</strong>
      <span>נכנס לכאן</span>
    </motion.article>
  );
}

const SAVE_KEY = 'ds-motion-saves';
const readSaves = () => {
  try {
    const list = JSON.parse(localStorage.getItem(SAVE_KEY) || '[]');
    return Array.isArray(list) ? list : [];
  } catch { return []; }
};

const STOPS = {
  stagger: [0, 20, 30, 40, 50, 70, 100],
  duration: [200, 300, 400, 600, 800],
  tile: [8, 16, 24, 32, 48, 80],
  distance: [50, 80, 100, 110],
};

function Curve({ curve, onChange, onDone }) {
  const ref = useRef(null);
  const drag = useRef(0);
  const [x1, y1, x2, y2] = curve;
  const x0 = 36;
  const y0 = 112;
  const w = 88;
  const X = (t) => x0 + t * w;
  const Y = (t) => y0 - t * w;
  const fromEvent = (e) => {
    const box = ref.current.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * 160;
    const py = -28 + ((e.clientY - box.top) / box.height) * 192;
    return {
      x: snap((px - x0) / w, 0.05, 0, 1),
      y: snap((y0 - py) / w, 0.05, -0.5, 1.5),
    };
  };
  const down = (which) => (e) => {
    e.preventDefault();
    drag.current = which;
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e) => {
    if (!drag.current) return;
    const p = fromEvent(e);
    onChange(drag.current === 1 ? [p.x, p.y, x2, y2] : [x1, y1, p.x, p.y]);
  };
  const up = () => { if (drag.current) onDone(); drag.current = 0; };
  const grid = [0, 0.25, 0.5, 0.75, 1];
  return (
    <svg
      className="fm-curve"
      viewBox="0 -28 160 192"
      ref={ref}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    >
      <rect className="fm-axis" x={x0} y={Y(1)} width={w} height={w} />
      {grid.map((g) => (
        <path key={g} className="fm-grid" d={`M ${X(g)} ${Y(0)} V ${Y(1)} M ${X(0)} ${Y(g)} H ${X(1)}`} />
      ))}
      <path className="fm-handle-line" d={`M ${X(0)} ${Y(0)} L ${X(x1)} ${Y(y1)} M ${X(1)} ${Y(1)} L ${X(x2)} ${Y(y2)}`} />
      <path className="fm-bezier" d={`M ${X(0)} ${Y(0)} C ${X(x1)} ${Y(y1)}, ${X(x2)} ${Y(y2)}, ${X(1)} ${Y(1)}`} />
      <circle className="fm-end" cx={X(0)} cy={Y(0)} r="3.5" />
      <circle className="fm-end" cx={X(1)} cy={Y(1)} r="3.5" />
      <circle className="fm-handle" cx={X(x1)} cy={Y(y1)} r="7" onPointerDown={down(1)} />
      <circle className="fm-handle" cx={X(x2)} cy={Y(y2)} r="7" onPointerDown={down(2)} />
    </svg>
  );
}

function Field({ label, value, unit, stops, onChange, onDone }) {
  const index = Math.max(0, stops.indexOf(value));
  const pick = (i) => onChange(stops[i]);
  return (
    <div className="fm-row">
      <span className="fm-key">{label}</span>
      <span className="fm-scrub">
        <span className="fm-rail" />
        {stops.map((stop, i) => (
          <button
            type="button"
            key={stop}
            className={stop === value ? 'is-on' : ''}
            style={{ insetInlineStart: `${(i / (stops.length - 1)) * 100}%` }}
            onClick={() => { pick(i); onDone(); }}
            aria-label={`${label} ${stop}${unit}`}
          />
        ))}
        <input type="range" min={0} max={stops.length - 1} step={1} value={index} aria-label={label} onChange={(e) => pick(Number(e.target.value))} onPointerUp={onDone} onKeyUp={onDone} />
      </span>
      <span className="fm-num">{value}<span>{unit}</span></span>
    </div>
  );
}

function Choice({ label, options, value, onChange }) {
  return (
    <div className="fm-row">
      <span className="fm-key">{label}</span>
      <span className="fm-vals">
        {options.map((opt) => (
          <button type="button" key={opt.id} className={opt.id === value ? 'is-on' : ''} aria-pressed={opt.id === value} onClick={() => onChange(opt.id)}>{opt.label}</button>
        ))}
      </span>
    </div>
  );
}

export function FramerExamples() {
  const reduced = !!useReducedMotion();
  const [mode, setMode] = useState('tile');
  const [text, setText] = useState('הכותרת נכנסת מכאן');
  const [split, setSplit] = useState('words');
  const [tileDistance, setTileDistance] = useState(32);
  const [stagger, setStagger] = useState(50);
  const [duration, setDuration] = useState(600);
  const [distance, setDistance] = useState(110);
  const [direction, setDirection] = useState('up');
  const [easeId, setEaseId] = useState('sharp');
  const [curve, setCurve] = useState(EASES[0].value);
  const [run, setRun] = useState(0);
  const [name, setName] = useState('');
  const [saves, setSaves] = useState(readSaves);
  useEffect(() => { localStorage.setItem(SAVE_KEY, JSON.stringify(saves)); }, [saves]);
  const splitLabel = SPLITS.find((s) => s.id === split).label;
  const dirLabel = DIRECTIONS.find((d) => d.id === direction).label;
  const rtl = /[\u0590-\u05FF]/.test(text);
  const sentence = useMemo(() => (
    mode === 'tile'
      ? `טייל נכנס ${dirLabel}, ${tileDistance}px, במשך ${duration}ms, cubic-bezier(${curve.join(', ')}).`
      : `כותרת לפי ${splitLabel}. כל חלק נכנס ${dirLabel}, ${stagger}ms אחרי הקודם, במשך ${duration}ms, מרחק ${distance}%, cubic-bezier(${curve.join(', ')}).`
  ), [mode, splitLabel, dirLabel, stagger, duration, distance, tileDistance, curve]);
  const play = () => setRun((n) => n + 1);
  const snapshot = { mode, text, split, tileDistance, stagger, duration, distance, direction, easeId, curve, sentence };
  const save = () => {
    const label = name.trim() || sentence;
    setSaves((list) => [{ id: Date.now(), name: label, ...snapshot }, ...list].slice(0, 12));
    setName('');
  };
  const openSave = (item) => {
    setMode(item.mode === 'headline' ? 'headline' : 'tile');
    setText(item.text || '');
    setSplit(SPLITS.some((s) => s.id === item.split) ? item.split : 'words');
    setTileDistance(STOPS.tile.includes(item.tileDistance) ? item.tileDistance : 32);
    setStagger(STOPS.stagger.includes(item.stagger) ? item.stagger : 50);
    setDuration(STOPS.duration.includes(item.duration) ? item.duration : 600);
    setDistance(STOPS.distance.includes(item.distance) ? item.distance : 110);
    setDirection(DIRECTIONS.some((d) => d.id === item.direction) ? item.direction : 'up');
    setEaseId(item.easeId || '');
    setCurve(Array.isArray(item.curve) && item.curve.length === 4 ? item.curve : EASES[0].value);
    setRun((n) => n + 1);
  };

  return (
    <main id="main" className="fm-page">
      <header className="page-head">
        <h1>{mode === 'tile' ? 'איך טייל נכנס' : 'אנימציית כותרת'}</h1>
        <p className="lede" dir="rtl">משנים ערך, ואז הפעל שוב. המשפט למטה הוא מה שמועתק.</p>
      </header>
      <div className="fm-stage" key={reduced ? 'still' : run}>
        {reduced
          ? (mode === 'tile' ? <article className="fm-tile"><strong>טייל</strong><span>נכנס לכאן</span></article> : <p className="fm-line" dir={rtl ? 'rtl' : 'ltr'}>{text}</p>)
          : mode === 'tile'
            ? <TileMove duration={duration} distance={tileDistance} direction={direction} ease={curve} />
            : <Headline text={text} split={split} stagger={stagger} duration={duration} distance={distance} direction={direction} ease={curve} rtl={rtl} />}
      </div>
      {mode === 'headline' ? (
        <label className="fm-text">
          <span>הכותרת</span>
          <textarea rows={2} value={text} onChange={(e) => setText(e.target.value)} />
        </label>
      ) : null}
      <div className="fm-graph" dir="rtl">
        <Curve curve={curve} onDone={play} onChange={(next) => { setCurve(next); setEaseId(EASES.find((item) => item.value.join() === next.join())?.id || ''); }} />
        <Choice label="עקומה" options={EASES} value={easeId} onChange={(id) => { setEaseId(id); setCurve(EASES.find((item) => item.id === id).value); play(); }} />
      </div>
      <div className="fm-inspector" dir="rtl">
        <Choice label="מה זז" options={[{ id: 'tile', label: 'טייל' }, { id: 'headline', label: 'כותרת' }]} value={mode} onChange={(id) => { setMode(id); play(); }} />
        {mode === 'headline' ? <Choice label="פיצול" options={SPLITS} value={split} onChange={(id) => { setSplit(id); play(); }} /> : null}
        <Choice label="כיוון" options={DIRECTIONS} value={direction} onChange={(id) => { setDirection(id); play(); }} />
        {mode === 'headline' ? <Field label="השהייה" value={stagger} unit="ms" stops={STOPS.stagger} onChange={setStagger} onDone={play} /> : null}
        <Field label="משך" value={duration} unit="ms" stops={STOPS.duration} onChange={setDuration} onDone={play} />
        {mode === 'tile'
          ? <Field label="מרחק" value={tileDistance} unit="px" stops={STOPS.tile} onChange={setTileDistance} onDone={play} />
          : <Field label="מרחק" value={distance} unit="%" stops={STOPS.distance} onChange={setDistance} onDone={play} />}
      </div>
      <div className="fm-acts">
        <p className="fm-copyline" dir="rtl">{sentence}</p>
        <Button variant="soft" size="sm" onClick={(e) => copy(sentence, e.currentTarget)}>Copy this</Button>
        <Button variant="ghost" size="sm" onClick={play} disabled={reduced}>הפעל שוב</Button>
      </div>
      <form className="fm-save" dir="rtl" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="שם לשמירה" aria-label="שם לשמירה" />
        <Button variant="soft" size="sm" type="submit">שמור</Button>
      </form>
      {saves.length ? (
        <ul className="fm-saved" dir="rtl">
          {saves.map((item) => (
            <li key={item.id}>
              <button type="button" onClick={() => openSave(item)}>{item.name}</button>
              <button type="button" aria-label="מחק" onClick={() => setSaves((list) => list.filter((s) => s.id !== item.id))}>×</button>
            </li>
          ))}
        </ul>
      ) : null}
      {reduced ? <p className="fm-he">המערכת ביקשה פחות תנועה, אז הכותרת נשארת במקום.</p> : null}
    </main>
  );
}
