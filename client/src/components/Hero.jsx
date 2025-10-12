import React from "react";

const modes = [
  { id: "text", label: "Predict from Text" },
  { id: "image", label: "Predict from Image" },
];

export default function Hero({ activeView, onSelect }) {
  const baseBtn =
    "rounded-full font-semibold text-[0.95rem] px-[18px] py-3 text-[color:var(--text-muted)] hover:text-[color:var(--text)] transition-colors";
  const activeBtn =
    "bg-[color:var(--surface)] text-[color:var(--text)] shadow-[inset_0_1px_0_rgba(255,255,255,0.07)]";

  return (
    <header className="grid gap-3">
      <h1 className="mb-[-1rem] text-[clamp(2rem,3vw,2.4rem)] font-semibold">Oral Cancer Predictor</h1>
      <p className="m-0 text-[color:var(--text-muted)] text-[0.9rem]">
        Screen oral cancer risk using patient data or upload an image for analysis.
      </p>

      <div className="mt-6 bg-[color:var(--card)] rounded-full border border-[color:var(--border)] p-1 grid grid-cols-2 gap-1">
        {modes.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            className={`${baseBtn} ${activeView === id ? activeBtn : ""}`}
            onClick={() => onSelect(id)}
          >
            {label}
          </button>
        ))}
      </div>
    </header>
  );
}
