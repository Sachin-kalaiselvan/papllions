import { createFileRoute } from "@tanstack/react-router";
import { AnimatePresence, animate, motion } from "framer-motion";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { PageHero } from "@/components/site/PageHero";
import { ease } from "@/components/site/Reveal";
import { WA_CONSENT, sendEnquiry, utmFromUrl } from "@/lib/leads";

export const Route = createFileRoute("/cost-estimator")({
  head: () => ({
    meta: [
      { title: "Interior Cost Estimator, Bengaluru — Papillon Interiors" },
      { name: "description", content: "Get a ballpark for your home interiors in four taps. 2, 3, 4 BHK and villas in Bengaluru." },
      { property: "og:title", content: "What will your interiors cost? — Papillon Interiors" },
      { property: "og:description", content: "Four taps, a realistic range, and a room-wise breakdown on WhatsApp." },
      { property: "og:type", content: "website" },
    ],
  }),
  component: Estimator,
});

// ballpark ranges in lakhs, [low, high]. papillon to confirm these before ads go live
const RATES: Record<string, Record<string, Record<string, [number, number]>>> = {
  "2 BHK": { full: { essential: [8, 11], premium: [12, 17], luxe: [18, 25] },
             kw: { essential: [4, 6], premium: [6, 9], luxe: [9, 13] },
             kitchen: { essential: [2, 3], premium: [3.5, 5], luxe: [5.5, 8] } },
  "3 BHK": { full: { essential: [11, 15], premium: [15, 22], luxe: [23, 32] },
             kw: { essential: [5, 7], premium: [7.5, 11], luxe: [11, 16] },
             kitchen: { essential: [2.5, 3.5], premium: [4, 5.5], luxe: [6, 9] } },
  "4 BHK": { full: { essential: [16, 21], premium: [22, 30], luxe: [31, 45] },
             kw: { essential: [6.5, 9], premium: [9.5, 14], luxe: [14, 20] },
             kitchen: { essential: [3, 4], premium: [4.5, 6.5], luxe: [7, 10] } },
  Villa: { full: { essential: [22, 30], premium: [30, 45], luxe: [45, 70] },
           kw: { essential: [9, 12], premium: [12, 18], luxe: [18, 28] },
           kitchen: { essential: [3.5, 5], premium: [5.5, 8], luxe: [8, 12] } },
};

const HOMES = [
  { k: "2 BHK", sub: "around 1,000–1,250 sq ft" }, { k: "3 BHK", sub: "around 1,400–1,900 sq ft" },
  { k: "4 BHK", sub: "around 2,200 sq ft and up" }, { k: "Villa", sub: "independent house or villa" },
];
const SCOPES = [
  { k: "full", label: "Complete home", sub: "Kitchen, wardrobes, living, ceilings, lighting, paint", form: "Complete home interiors" },
  { k: "kw", label: "Kitchen + wardrobes", sub: "The big storage pieces, done properly", form: "Kitchen and wardrobes" },
  { k: "kitchen", label: "Just the kitchen", sub: "Modular kitchen with appliances fitted", form: "Modular kitchen" },
];
const FINISH = [
  { k: "essential", label: "Essential", sub: "Laminate finishes, clean and practical" },
  { k: "premium", label: "Premium", sub: "Acrylic and PU, soft-close hardware throughout" },
  { k: "luxe", label: "Luxe", sub: "Veneer, bespoke pieces, statement lighting" },
];
const POSSESSION = [
  { k: "Already have the keys", v: "Already received" }, { k: "Within 3 months", v: "Within 3 months" },
  { k: "3 to 6 months", v: "3–6 months" }, { k: "Later than that", v: "6–12 months" },
];

const fmt = (n: number) => (n >= 100 ? `₹${(n / 100).toFixed(2)} Cr` : `₹${Number.isInteger(n) ? n : n.toFixed(1)} L`);

function Count({ to }: { to: number }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    const c = animate(v, to, { duration: 0.9, ease, onUpdate: (x) => setV(x) });
    return () => c.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [to]);
  return <>{fmt(Math.round(v * 2) / 2)}</>;
}

function Estimator() {
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [home, setHome] = useState("");
  const [scope, setScope] = useState("");
  const [finish, setFinish] = useState("");
  const [poss, setPoss] = useState("");

  const range = useMemo<[number, number] | null>(
    () => (home && scope && finish ? RATES[home]?.[scope]?.[finish] ?? null : null), [home, scope, finish]);

  const go = (n: number) => { setDir(n > step ? 1 : -1); setStep(n); };
  const choose = (set: (v: string) => void, v: string) => { set(v); setTimeout(() => go(step + 1), 220); };

  const questions = [
    { q: "What's the home?", body: <Options cols={2} items={HOMES.map((h) => ({ k: h.k, label: h.k, sub: h.sub }))} value={home} onPick={(v) => choose(setHome, v)} /> },
    { q: "What are we doing?", body: <Options items={SCOPES} value={scope} onPick={(v) => choose(setScope, v)} /> },
    { q: "Pick a finish.", body: <Options items={FINISH} value={finish} onPick={(v) => choose(setFinish, v)} /> },
    { q: "When do you get the keys?", body: <Options cols={2} items={POSSESSION.map((p) => ({ k: p.k, label: p.k }))} value={poss} onPick={(v) => choose(setPoss, v)} /> },
  ];

  return (
    <>
      <PageHero eyebrow="Cost estimator" title="What will it cost?" intro="Four taps for an honest ballpark. The room-wise breakdown comes to you on WhatsApp." />
      <section className="container-lux grid gap-16 py-20 md:grid-cols-12 md:py-28">
        <aside className="md:col-span-4">
          <p className="eyebrow text-gold">Your home</p>
          <ul className="mt-6 space-y-5 font-display text-2xl">
            {[["Home", home], ["Scope", SCOPES.find((s) => s.k === scope)?.label], ["Finish", FINISH.find((s) => s.k === finish)?.label], ["Keys", poss]].map(([l, v]) => (
              <li key={l} className="flex items-baseline justify-between gap-4 border-b border-stone pb-4">
                <span className="eyebrow text-muted-foreground">{l}</span>
                <AnimatePresence mode="wait">
                  <motion.span key={v || "-"} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.35, ease }} className={v ? "" : "text-muted-foreground/50"}>{v || "—"}</motion.span>
                </AnimatePresence>
              </li>
            ))}
          </ul>
          <div className="mt-8 h-px w-full bg-stone">
            <motion.div className="h-px bg-gold" animate={{ width: `${Math.min(step, 4) * 25}%` }} transition={{ duration: 0.6, ease }} />
          </div>
        </aside>

        <div className="relative min-h-[460px] overflow-hidden md:col-span-7 md:col-start-6">
          <AnimatePresence mode="wait" custom={dir}>
            {step < 4 ? (
              <motion.div key={step} custom={dir} initial={{ opacity: 0, x: 40 * dir }} animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -40 * dir }} transition={{ duration: 0.5, ease }}>
                <p className="eyebrow text-muted-foreground">Step {step + 1} of 4</p>
                <h2 className="mt-4 text-4xl md:text-5xl">{questions[step]?.q}</h2>
                <div className="mt-10">{questions[step]?.body}</div>
                {step > 0 && <button type="button" onClick={() => go(step - 1)} className="eyebrow mt-8 text-muted-foreground hover:text-charcoal">← Back</button>}
              </motion.div>
            ) : (
              <motion.div key="result" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease }}>
                <Result range={range!} home={home} scope={scope} finish={finish} poss={poss} onRestart={() => go(0)} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>
    </>
  );
}

function Options({ items, value, onPick, cols = 1 }: { items: { k: string; label: string; sub?: string }[]; value: string; onPick: (k: string) => void; cols?: number }) {
  return (
    <div className={`grid gap-3 ${cols === 2 ? "sm:grid-cols-2" : ""}`}>
      {items.map((it, i) => {
        const on = value === it.k;
        return (
          <motion.button type="button" key={it.k} onClick={() => onPick(it.k)}
            initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease, delay: 0.06 * i }}
            whileHover={{ y: -3 }} whileTap={{ scale: 0.98 }}
            className={`group flex min-h-20 flex-col items-start justify-center border px-6 py-5 text-left transition-colors ${
              on ? "border-bottle bg-bottle text-ivory" : "border-input bg-ivory hover:border-gold"}`}>
            <span className="font-display text-2xl">{it.label}</span>
            {it.sub && <span className={`mt-1 text-sm ${on ? "text-ivory/70" : "text-muted-foreground"}`}>{it.sub}</span>}
          </motion.button>
        );
      })}
    </div>
  );
}

function Result({ range, home, scope, finish, poss, onRestart }: { range: [number, number]; home: string; scope: string; finish: string; poss: string; onRestart: () => void }) {
  const [f, setF] = useState({ name: "", phone: "", project: "", locality: "", company_website: "" });
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [msg, setMsg] = useState("");
  const sc = SCOPES.find((s) => s.k === scope)!;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (f.name.trim().length < 2 || f.phone.trim().length < 8) { setMsg("Name and mobile number, please."); return; }
    if (!consent) { setMsg("Tick the box so we can send it on WhatsApp."); return; }
    setState("sending"); setMsg("");
    try {
      await sendEnquiry({
        ...f, configuration: home, scope: sc.form, budget: `${range[0]}-${range[1]} lakhs`,
        possession: POSSESSION.find((p) => p.k === poss)?.v ?? "",
        message: `Cost estimator: ${home}, ${sc.label}, ${finish} finish. Shown ${fmt(range[0])} to ${fmt(range[1])}.`,
        utm: utmFromUrl({ utm_content: "cost-estimator" }),
      });
      setState("done");
    } catch (err) {
      setState("idle");
      setMsg((err as Error).message === "invalid phone number" ? "Please check the mobile number." : "That didn't go through. Try again in a moment.");
    }
  }

  if (state === "done") {
    return (
      <div className="border border-gold/60 bg-stone p-8 md:p-12" role="status">
        <motion.span className="gold-rule block" initial={{ width: 0 }} animate={{ width: 64 }} transition={{ duration: 0.8, ease }} />
        <h2 className="mt-6 text-4xl">On its way, {f.name.split(" ")[0]}.</h2>
        <p className="mt-4 leading-relaxed text-muted-foreground">Check WhatsApp in a minute. If the numbers work for you, you can pick a time for a free consultation right from there.</p>
      </div>
    );
  }

  return (
    <div>
      <p className="eyebrow text-muted-foreground">{home} · {sc.label} · {FINISH.find((x) => x.k === finish)?.label}</p>
      <p className="mt-5 font-display text-5xl leading-none tabular-nums md:text-7xl">
        <Count to={range[0]} /> <span className="text-3xl italic text-muted-foreground md:text-4xl">to</span> <Count to={range[1]} />
      </p>
      <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground">
        Ballpark for Bengaluru, including materials, fitting and GST. Your real quote depends on the floor plan and the choices you make with the designer.
      </p>

      <form noValidate onSubmit={submit} className="mt-12 border-t border-stone pt-10">
        <p className="eyebrow text-gold">Get the room-wise breakdown on WhatsApp</p>
        <div className="mt-6 grid gap-x-8 gap-y-6 sm:grid-cols-2">
          <In label="Full name" v={f.name} on={(v) => setF({ ...f, name: v })} auto="name" />
          <In label="Mobile number" v={f.phone} on={(v) => setF({ ...f, phone: v })} auto="tel" type="tel" />
          <In label="Apartment / project (optional)" v={f.project} on={(v) => setF({ ...f, project: v })} />
          <In label="Locality" v={f.locality} on={(v) => setF({ ...f, locality: v })} placeholder="e.g. Sarjapur Road" />
          <input className="absolute -left-[9999px] h-0 w-0 opacity-0" tabIndex={-1} autoComplete="off" aria-hidden
            value={f.company_website} onChange={(e) => setF({ ...f, company_website: e.target.value })} />
        </div>
        <label className="mt-6 flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-muted-foreground">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 accent-[var(--bottle)]" />
          <span>{WA_CONSENT}</span>
        </label>
        {msg && <p role="alert" className="mt-4 text-sm text-destructive">{msg}</p>}
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
          <button type="submit" disabled={state === "sending"} className="btn-lux btn-green disabled:opacity-60">
            {state === "sending" ? "Sending…" : "Send it to my WhatsApp"}
          </button>
          <button type="button" onClick={onRestart} className="eyebrow text-muted-foreground hover:text-charcoal sm:ml-4">Start over</button>
        </div>
      </form>
    </div>
  );
}

function In({ label, v, on, auto, type = "text", placeholder }: { label: string; v: string; on: (v: string) => void; auto?: string; type?: string; placeholder?: string }) {
  return (
    <div>
      <label className="eyebrow text-muted-foreground">{label}
        <input type={type} value={v} onChange={(e) => on(e.target.value)} autoComplete={auto} placeholder={placeholder} className="field-lux" />
      </label>
    </div>
  );
}
