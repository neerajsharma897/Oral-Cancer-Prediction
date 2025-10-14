import React, { useState } from "react";

const defaultPayload = {
  age: "",
  gender: "",
  diet: "",
  tobacco_use: "No",
  alcohol_consumption: "No",
  hpv_infection: "No",
  betel_quid_use: "No",
  sun_exposure: "No",
  oral_hygiene: "No",
  family_history: "No",
  immune_system: "No",
  oral_lesions: "No",
  unexplained_bleeding: "No",
  difficulty_swallowing: "No",
  patches_in_mouth: "No",
};

const toggleFields = [
  "tobacco_use",
  "alcohol_consumption",
  "hpv_infection",
  "betel_quid_use",
  "sun_exposure",
  "oral_hygiene",
  "family_history",
  "immune_system",
  "oral_lesions",
  "unexplained_bleeding",
  "difficulty_swallowing",
  "patches_in_mouth",
];

const dietOptions = [
  { value: "", label: "Select" },
  { value: "Low", label: "Low" },
  { value: "Medium", label: "Medium" },
  { value: "High", label: "High" },
];

export default function TextForm({ onResult, onRequestStage }) {
  const [payload, setPayload] = useState(defaultPayload);
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState(null);
  const [error, setError] = useState(null);

  const handleChange = (key) => (event) => {
    setPayload((prev) => ({ ...prev, [key]: event.target.value }));
  };

  const toggleField = (field) => {
    setPayload((prev) => ({
      ...prev,
      [field]: prev[field] === "Yes" ? "No" : "Yes",
    }));
  };

  const handleSubmit = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("http://localhost:5000/api/predict/text", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...payload,
          age: Number(payload.age || 0),
          gender: payload.gender || "Male",
          diet: payload.diet || "Medium",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Prediction failed");
      }
      setResponse(data);
      onResult?.(data);
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const showStageCTA = Boolean(
    response?.label && String(response.label).toLowerCase().includes("cancer")
  );

  return (
    <section className="bg-[color:var(--card)] border border-[color:var(--border)] rounded-[20px] p-6 flex flex-col gap-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] w-full">
      <div className="flex justify-between items-start gap-4 flex-wrap">
        <div>
          <h2 className="m-0 text-[1.35rem] font-semibold">Text-based Prediction</h2>
          <p className="mt-2 text-[0.9rem] text-[color:var(--text-muted)]">Enter patient details and lifestyle factors.</p>
        </div>
      </div>

      <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
        <label className="flex flex-col gap-2 font-medium text-[color:var(--text)]">
          <span className="text-[0.85rem] capitalize">Age</span>
          <input
            className="w-full px-[14px] py-3 rounded-[14px] bg-[oklch(0.24_0.02_250_/_0.65)] border border-[color:var(--input-border)] text-[color:var(--text)] text-[1rem] focus:outline-none focus:border-[color:var(--accent)] focus:shadow-[0_0_0_3px_oklch(0.75_0.12_190_/_0.25)]"
            type="number"
            min="0"
            placeholder="e.g. 45"
            value={payload.age}
            onChange={handleChange("age")}
          />
        </label>

        <label className="flex flex-col gap-2 font-medium text-[color:var(--text)]">
          <span className="text-[0.85rem] capitalize">Gender</span>
          <select
            className="w-full px-[14px] py-3 rounded-[14px] bg-[oklch(0.24_0.02_250_/_0.65)] border border-[color:var(--input-border)] text-[color:var(--text)] text-[1rem] focus:outline-none focus:border-[color:var(--accent)] focus:shadow-[0_0_0_3px_oklch(0.75_0.12_190_/_0.25)]"
            value={payload.gender}
            onChange={handleChange("gender")}
          >
            <option value="">Select</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
          </select>
        </label>

        <label className="flex flex-col gap-2 font-medium text-[color:var(--text)]">
          <span className="text-[0.85rem] capitalize">Diet</span>
          <select
            className="w-full px-[14px] py-3 rounded-[14px] bg-[oklch(0.24_0.02_250_/_0.65)] border border-[color:var(--input-border)] text-[color:var(--text)] text-[1rem] focus:outline-none focus:border-[color:var(--accent)] focus:shadow-[0_0_0_3px_oklch(0.75_0.12_190_/_0.25)]"
            value={payload.diet}
            onChange={handleChange("diet")}
          >
            {dietOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid gap-3 grid-cols-1 sm:grid-cols-2">
        {toggleFields.map((field) => {
          const active = payload[field] === "Yes";
          const label = field
            .replace(/_/g, " ")
            .replace(/\b(\w)/g, (m) => m.toUpperCase());
          return (
            <button
              key={field}
              type="button"
              onClick={() => toggleField(field)}
              className={
                "flex items-center justify-between rounded-[14px] px-4 py-3 font-semibold text-[0.95rem] border transition-colors " +
                (active
                  ? "bg-[color:var(--surface-soft)] border-[color:var(--border)] text-[color:var(--text)]"
                  : "bg-[color:var(--surface)] border-[color:var(--border-muted)] text-[color:var(--text)]")
              }
            >
              <span>{label}</span>
              <span
                className={
                  "relative w-[44px] h-6 rounded-full transition-colors " +
                  (active
                    ? "bg-[color:var(--accent)]"
                    : "bg-[oklch(0.16_0.02_250_/_0.8)]")
                }
                aria-hidden="true"
              >
                <span
                  className={
                    "absolute top-1/2 left-1 w-[18px] h-[18px] rounded-full -translate-y-1/2 transition-transform " +
                    (active
                      ? "translate-x-[20px] bg-[oklch(0.16_0.02_250)]"
                      : "bg-[color:var(--text-muted)]")
                  }
                />
              </span>
            </button>
          );
        })}
      </div>

      <button
        className="rounded-full font-semibold w-full py-[14px] text-[1rem] text-[color:oklch(0.16_0.02_250)] bg-[linear-gradient(120deg,var(--accent),var(--accent-muted))] transition-[transform,box-shadow,background] duration-150 hover:-translate-y-px hover:shadow-[0_20px_32px_oklch(0.62_0.12_190_/_0.35)] disabled:opacity-70 disabled:cursor-not-allowed"
        onClick={handleSubmit}
        disabled={loading}
      >
        {loading ? "Predicting..." : "Predict"}
      </button>

      {error && (
        <div className="rounded-[16px] px-4 py-3 font-semibold bg-[rgba(248,113,113,0.16)] border border-[rgba(248,113,113,0.5)] text-[#f87171]">
          {error}
        </div>
      )}

      {response && (
        <div className="mt-2 rounded-[18px] border border-[oklch(0.28_0.02_250_/_0.6)] bg-[oklch(0.19_0.02_250_/_0.75)] px-5 py-[18px] grid gap-3">
          <div className="rounded-[12px] border border-[color:var(--border)] bg-[color:var(--surface-soft)] px-4 py-3">
            <div className="flex justify-between items-center text-[0.95rem]">
              <span className="text-[color:var(--text)] font-bold]">Label</span>
              <strong className="text-[color:var(--text)]">{response.label}</strong>
            </div>
          </div>
          {/* <div className="rounded-[12px] border border-[color:var(--border)] bg-[color:var(--surface-soft)] px-4 py-3">
            <div className="flex justify-between items-center text-[0.95rem]">
              <span className="text-[color:var(--text)] font-bold]">Probability</span>
              <strong className="text-[color:var(--text)]">
                {response.probability != null ? response.probability.toFixed(3) : "N/A"}
              </strong>
            </div>
          </div> */}
          {showStageCTA && (
            <button
              className="bg-[oklch(0.19_0.02_250_/_0.6)] text-[color:var(--text)] border border-[color:var(--border)] px-[18px] py-2 rounded-full w-fit hover:border-[color:var(--accent)]"
              onClick={onRequestStage}
            >
              Predict Cancer Stage
            </button>
          )}
        </div>
      )}
    </section>
  );
}
