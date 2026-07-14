import { useState } from "react";
import { Copy, Check, Loader2, Search } from "lucide-react";

const TIERS = [
  { key: "low", label: "Budget", note: "Gets the job done" },
  { key: "mid", label: "Mid-Range", note: "Best value" },
  { key: "best", label: "Premium", note: "Top of the line" },
];

export default function CarPlayFinder() {
  const [tag, setTag] = useState("");
  const [year, setYear] = useState("");
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [trim, setTrim] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);

  const affiliate = (keywords) => {
    const q = encodeURIComponent(keywords);
    const t = tag.trim();
    return `https://www.amazon.com/s?k=${q}${t ? `&tag=${encodeURIComponent(t)}` : ""}`;
  };

  const run = async () => {
    if (!year || !make.trim() || !model.trim()) {
      setErr("Enter year, make, and model.");
      return;
    }
    setErr("");
    setLoading(true);
    setResult(null);
    setCopied(false);

    const vehicle = `${year} ${make.trim()} ${model.trim()}${trim.trim() ? ` ${trim.trim()}` : ""}`;

    const prompt = `You are an expert car audio installer. For a ${vehicle}, recommend Apple CarPlay head units.

First determine the factory radio situation: single-DIN, double-DIN, or an integrated/non-standard dash that needs a specific dash kit or a "floating screen" style unit.

Then give exactly three real, currently-sold aftermarket head units at three price tiers. Use real brands and real model numbers (Pioneer, Kenwood, Sony, Alpine, ATOTO, Boss, JVC, etc.). Do not invent model numbers.

Also list the install parts needed (dash kit, wiring harness, antenna adapter, steering wheel control interface) with real part numbers where you can (Metra, Scosche, Axxess, PAC, iDatalink Maestro).

Respond with ONLY a JSON object, no markdown fences, no preamble:
{
  "fit": "one sentence on the factory radio size and what's needed to fit an aftermarket unit",
  "warning": "one short caution if this car has a tricky dash (amplified system, integrated climate controls, fiber optic, etc.) or empty string if straightforward",
  "units": [
    {
      "tier": "low",
      "name": "Brand Model-Number",
      "price": "approx price like $199",
      "screen": "e.g. 6.8\\" touchscreen",
      "carplay": "Wired or Wireless",
      "why": "one sentence on who this is for",
      "specs": ["3 to 4 short bullet specs"],
      "searchKeywords": "exact brand + model number for an Amazon search"
    },
    { "tier": "mid", ... same shape },
    { "tier": "best", ... same shape }
  ],
  "installParts": [
    { "part": "Dash Kit", "detail": "brand + part number", "searchKeywords": "amazon search terms" },
    { "part": "Wiring Harness", "detail": "...", "searchKeywords": "..." },
    { "part": "Antenna Adapter", "detail": "...", "searchKeywords": "..." },
    { "part": "Steering Wheel Controls", "detail": "...", "searchKeywords": "..." }
  ]
}`;

    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-6",
          max_tokens: 1000,
          messages: [{ role: "user", content: prompt }],
        }),
      });
      const data = await res.json();
      const raw = data.content
        .filter((b) => b.type === "text")
        .map((b) => b.text)
        .join("")
        .replace(/```json|```/g, "")
        .trim();
      setResult({ vehicle, ...JSON.parse(raw) });
    } catch {
      setErr("Couldn't build the list. Try again.");
    }
    setLoading(false);
  };

  const buildMessage = () => {
    if (!result) return "";
    const lines = [];
    lines.push(`APPLE CARPLAY OPTIONS — ${result.vehicle.toUpperCase()}`);
    lines.push("");
    lines.push(result.fit);
    if (result.warning) lines.push(`Heads up: ${result.warning}`);
    lines.push("");

    result.units.forEach((u) => {
      const t = TIERS.find((x) => x.key === u.tier);
      lines.push(`${(t?.label || u.tier).toUpperCase()} — ${u.price}`);
      lines.push(u.name);
      lines.push(`${u.screen} | ${u.carplay} CarPlay`);
      u.specs?.forEach((s) => lines.push(`- ${s}`));
      lines.push(u.why);
      lines.push(affiliate(u.searchKeywords));
      lines.push("");
    });

    lines.push("PARTS YOU'LL ALSO NEED");
    result.installParts?.forEach((p) => {
      lines.push(`${p.part}: ${p.detail}`);
      lines.push(affiliate(p.searchKeywords));
    });
    return lines.join("\n");
  };

  const copy = async () => {
    await navigator.clipboard.writeText(buildMessage());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const inputCls =
    "w-full bg-zinc-900 border border-zinc-700 rounded px-3 py-2.5 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 transition";

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 p-4 sm:p-8">
      <div className="max-w-3xl mx-auto">
        <header className="mb-8 border-b border-zinc-800 pb-6">
          <h1 className="text-3xl font-bold tracking-tight">
            CarPlay Unit Finder
          </h1>
          <p className="text-zinc-400 mt-1 text-sm">
            Enter a vehicle, get three tiered head unit options with your
            affiliate links, ready to paste into a chat.
          </p>
        </header>

        <div className="bg-zinc-900/50 border border-zinc-800 rounded-lg p-5 mb-6">
          <label className="block text-xs uppercase tracking-wider text-zinc-500 mb-1.5">
            Amazon Associates Tag
          </label>
          <input
            className={inputCls + " mb-5"}
            placeholder="yourtag-20"
            value={tag}
            onChange={(e) => setTag(e.target.value)}
          />

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs uppercase tracking-wider text-zinc-500 mb-1.5">
                Year
              </label>
              <input
                className={inputCls}
                placeholder="2001"
                value={year}
                onChange={(e) => setYear(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-zinc-500 mb-1.5">
                Make
              </label>
              <input
                className={inputCls}
                placeholder="Acura"
                value={make}
                onChange={(e) => setMake(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-zinc-500 mb-1.5">
                Model
              </label>
              <input
                className={inputCls}
                placeholder="Integra"
                value={model}
                onChange={(e) => setModel(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-zinc-500 mb-1.5">
                Trim <span className="normal-case">(optional)</span>
              </label>
              <input
                className={inputCls}
                placeholder="GS-R"
                value={trim}
                onChange={(e) => setTrim(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && run()}
              />
            </div>
          </div>

          <button
            onClick={run}
            disabled={loading}
            className="mt-5 w-full bg-cyan-400 hover:bg-cyan-300 disabled:bg-zinc-700 disabled:text-zinc-500 text-zinc-950 font-semibold rounded px-4 py-3 flex items-center justify-center gap-2 transition"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Finding units...
              </>
            ) : (
              <>
                <Search className="w-4 h-4" /> Find head units
              </>
            )}
          </button>

          {err && <p className="text-red-400 text-sm mt-3">{err}</p>}
          {!tag.trim() && (
            <p className="text-amber-400/80 text-xs mt-3">
              No affiliate tag entered — links will be generated without one.
            </p>
          )}
        </div>

        {result && (
          <>
            <div className="bg-zinc-900/50 border border-zinc-800 rounded-lg p-5 mb-6">
              <div className="text-sm text-zinc-300">{result.fit}</div>
              {result.warning && (
                <div className="mt-3 text-sm text-amber-300 bg-amber-950/40 border border-amber-900/50 rounded px-3 py-2">
                  {result.warning}
                </div>
              )}
            </div>

            <div className="space-y-3 mb-6">
              {result.units.map((u) => {
                const t = TIERS.find((x) => x.key === u.tier);
                return (
                  <div
                    key={u.tier}
                    className="bg-zinc-900/50 border border-zinc-800 rounded-lg p-5"
                  >
                    <div className="flex items-baseline justify-between mb-2">
                      <span className="text-xs uppercase tracking-widest text-cyan-400 font-semibold">
                        {t?.label} · {t?.note}
                      </span>
                      <span className="text-lg font-bold">{u.price}</span>
                    </div>
                    <h3 className="text-lg font-semibold">{u.name}</h3>
                    <p className="text-sm text-zinc-400 mt-0.5">
                      {u.screen} · {u.carplay} CarPlay
                    </p>
                    <ul className="mt-3 space-y-1">
                      {u.specs?.map((s, i) => (
                        <li key={i} className="text-sm text-zinc-300">
                          <span className="text-cyan-400 mr-2">·</span>
                          {s}
                        </li>
                      ))}
                    </ul>
                    <p className="text-sm text-zinc-400 mt-3 italic">{u.why}</p>
                    <a
                      href={affiliate(u.searchKeywords)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-block mt-3 text-sm text-cyan-400 hover:text-cyan-300 underline underline-offset-4"
                    >
                      View on Amazon →
                    </a>
                  </div>
                );
              })}
            </div>

            <div className="bg-zinc-900/50 border border-zinc-800 rounded-lg p-5 mb-6">
              <h3 className="text-xs uppercase tracking-widest text-zinc-500 font-semibold mb-3">
                Install parts
              </h3>
              <div className="space-y-2">
                {result.installParts?.map((p, i) => (
                  <div key={i} className="flex flex-wrap gap-x-2 text-sm">
                    <span className="text-zinc-500 w-40 shrink-0">
                      {p.part}
                    </span>
                    <span className="text-zinc-300 flex-1">{p.detail}</span>
                    <a
                      href={affiliate(p.searchKeywords)}
                      target="_blank"
                      rel="noreferrer"
                      className="text-cyan-400 hover:text-cyan-300"
                    >
                      Search
                    </a>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-zinc-900/50 border border-zinc-800 rounded-lg p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs uppercase tracking-widest text-zinc-500 font-semibold">
                  Message to send
                </h3>
                <button
                  onClick={copy}
                  className="flex items-center gap-1.5 text-sm bg-cyan-400 hover:bg-cyan-300 text-zinc-950 font-semibold rounded px-3 py-1.5 transition"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> Copy
                    </>
                  )}
                </button>
              </div>
              <pre className="text-xs text-zinc-300 whitespace-pre-wrap font-mono bg-zinc-950 border border-zinc-800 rounded p-4 max-h-96 overflow-y-auto">
                {buildMessage()}
              </pre>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
