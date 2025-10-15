import React from "react";

export default function Hero() {
  return (
    <header className="grid gap-3">
      <h1 className="mb-[-1rem] text-[clamp(2rem,3vw,2.4rem)] font-semibold">
        Oral Cancer Predictor
      </h1>
      <p className="m-0 text-[color:var(--text-muted)] text-[0.9rem]">
        Upload an oral cavity image for cancer detection analysis.
      </p>
    </header>
  );
}
