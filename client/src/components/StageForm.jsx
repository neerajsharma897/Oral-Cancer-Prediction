import React, { useMemo, useState } from "react";

export default function StageForm({ initial, onBack }) {
  const [tumorSize, setTumorSize] = useState("");
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState(null);
  const [error, setError] = useState(null);

  const basePayload = useMemo(() => {
    if (!initial || !initial.derived) {
      return {};
    }
    return {
      age: initial.derived.age,
      gender: initial.derived.gender === 1 ? "Male" : "Female",
      tobacco_use: initial.derived.tobacco_use ? "Yes" : "No",
      alcohol_consumption: initial.derived.alcohol_consumption ? "Yes" : "No",
      hpv_infection: initial.derived.hpv_infection ? "Yes" : "No",
      betel_quid_use: initial.derived.betel_quid_use ? "Yes" : "No",
      sun_exposure: initial.derived.sun_exposure ? "Yes" : "No",
      oral_hygiene: initial.derived.poor_oral_hygiene ? "Yes" : "No",
      diet: initial.derived.diet_fruits_vegetables_intake,
      family_history: initial.derived.family_history_of_cancer ? "Yes" : "No",
      immune_system: initial.derived.compromised_immune_system ? "Yes" : "No",
      oral_lesions: initial.derived.oral_lesions ? "Yes" : "No",
      difficulty_swallowing: initial.derived.difficulty_swallowing ? "Yes" : "No",
      patches_in_mouth: initial.derived.white_or_red_patches_in_mouth ? "Yes" : "No",
    };
  }, [initial]);

  const handleSubmit = async () => {
    if (!tumorSize) {
      setError("Please provide a tumor size in cm.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const payload = {
        ...basePayload,
        tumor_size_cm: tumorSize,
      };
      const res = await fetch("http://localhost:5000/api/predict/stage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Stage prediction failed");
      }
      setResponse(data);
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="bg-[color:var(--card)] border border-[color:var(--border)] rounded-[20px] p-6 flex flex-col gap-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] w-full">
      <div className="flex justify-between items-start gap-4 flex-wrap">
        <div>
          <h2 className="m-0 text-[1.35rem] font-semibold">Cancer Stage Prediction</h2>
          <p className="mt-2 text-[0.9rem] text-[color:var(--text-muted)]">Estimate TNM stage based on prior responses and tumor size.</p>
        </div>
        <button
          className="bg-[oklch(0.19_0.02_250_/_0.6)] text-[color:var(--text)] border border-[color:var(--border)] px-[18px] py-2 rounded-full w-fit hover:border-[color:var(--accent)]"
          onClick={onBack}
        >
          ← Back
        </button>
      </div>

      <div className="grid gap-[18px] grid-cols-1 sm:grid-cols-[minmax(240px,1fr)]">
        <label className="flex flex-col gap-2 font-medium text-[color:var(--text)]">
          <span className="text-[0.85rem]">Tumor Size (cm)</span>
          <input
            className="w-full px-[14px] py-3 rounded-[14px] bg-[oklch(0.24_0.02_250_/_0.65)] border border-[color:var(--input-border)] text-[color:var(--text)] text-[1rem] focus:outline-none focus:border-[color:var(--accent)] focus:shadow-[0_0_0_3px_oklch(0.75_0.12_190_/_0.25)]"
            type="number"
            min="0"
            step="0.1"
            value={tumorSize}
            onChange={(event) => setTumorSize(event.target.value)}
            placeholder="e.g. 2.3"
          />
        </label>
      </div>

      <div className="flex gap-3">
        <button
          className="rounded-full font-semibold w-full py-[14px] text-[1rem] text-[color:oklch(0.16_0.02_250)] bg-[linear-gradient(120deg,var(--accent),var(--accent-muted))] transition-[transform,box-shadow,background] duration-150 hover:-translate-y-px hover:shadow-[0_20px_32px_oklch(0.62_0.12_190_/_0.35)] disabled:opacity-70 disabled:cursor-not-allowed"
          onClick={handleSubmit}
          disabled={loading}
        >
          {loading ? "Predicting..." : "Predict Stage"}
        </button>
      </div>

      {error && (
        <div className="rounded-[16px] px-4 py-3 font-semibold bg-[rgba(248,113,113,0.16)] border border-[rgba(248,113,113,0.5)] text-[#f87171]">
          {error}
        </div>
      )}

      {response && (
        <div className="mt-2 rounded-[18px] border border-[oklch(0.28_0.02_250_/_0.6)] bg-[oklch(0.19_0.02_250_/_0.75)] px-5 py-[18px] grid gap-3">
          <div className="rounded-[12px] border border-[color:var(--border)] bg-[color:var(--surface-soft)] px-4 py-3">
            <div className="flex justify-between items-center text-[0.95rem]">
              <span className="text-[color:var(--text)] font-bold]">Predicted Stage</span>
              <strong className="text-[color:var(--text)]">{response.stage}</strong>
            </div>
          </div>
          <div className="rounded-[12px] border border-[color:var(--border)] bg-[color:var(--surface-soft)] px-4 py-3">
            <div className="flex justify-between items-center text-[0.95rem]">
              <span className="text-[color:var(--text)] font-bold]">Probability</span>
              <strong className="text-[color:var(--text)]">{response.probability != null ? response.probability.toFixed(3) : "N/A"}</strong>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
