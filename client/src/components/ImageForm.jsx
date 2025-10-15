import React, { useEffect, useRef, useState } from "react";

export default function ImageForm() {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState(null);
  const [error, setError] = useState(null);
  const [isDragActive, setDragActive] = useState(false);
  const fileInputRef = useRef(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  const handleFiles = (files) => {
    if (files && files[0]) {
      const f = files[0];
      setFile(f);
      // Create preview URL for uploaded image
      try {
        const url = URL.createObjectURL(f);
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        setPreviewUrl(url);
      } catch {
        // ignore preview failures
      }
      setResponse(null);
      setError(null);
    }
  };

  // Cleanup preview URL on unmount
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleSubmit = async () => {
    if (!file) {
      setError("Please choose an intraoral image before uploading.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("http://localhost:5000/api/predict/image", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Prediction failed");
      }
      // Server now returns { prediction: string }. Keep compatibility with older { label, probability }.
      const normalized = {
        prediction: data.prediction ?? data.label ?? data.result ?? "",
        probability: data.probability,
      };
      setResponse(normalized);
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const onDragOver = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setDragActive(true);
  };

  const onDragLeave = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setDragActive(false);
  };

  const onDrop = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setDragActive(false);
    handleFiles(event.dataTransfer.files);
  };

  return (
    <section className="bg-[color:var(--card)] border border-[color:var(--border)] rounded-[20px] p-6 flex flex-col gap-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] w-full">
      <div className="flex justify-between items-start gap-4 flex-wrap">
        <div>
          <h2 className="m-0 text-[1.35rem] font-semibold">Image-based Prediction</h2>
          <p className="mt-2 text-[0.9rem] text-[color:var(--text-muted)]">Upload an intraoral image. JPG or PNG, up to 10MB.</p>
        </div>
      </div>

      <div
        className={
          `border-2 border-dashed rounded-[18px] px-[18px] py-8 bg-[color:var(--surface)] grid place-items-center text-center text-[color:var(--text-muted)] cursor-pointer transition-colors ` +
          (isDragActive ? "border-[color:var(--accent)] bg-[color:var(--surface-soft)] " : "") +
          (file ? "border-[color:var(--accent)] " : "")
        }
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        onClick={() => fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            fileInputRef.current?.click();
          }
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png"
          hidden
          onChange={(event) => handleFiles(event.target.files)}
        />
        <div className="grid gap-1 text-[0.95rem]">
          <span
            className={
              `inline-flex justify-center items-center ` +
              ((isDragActive || file) ? "text-[color:var(--accent)]" : "text-[color:var(--text-muted)]")
            }
            aria-hidden="true"
          >
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path
                d="M7 15a4 4 0 1 1 .88-7.905A5.5 5.5 0 0 1 19.5 10h.25a3.25 3.25 0 0 1 .16 6.497L19.5 16.5H17"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M12 18v-8m0 0 3 3m-3-3-3 3"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <strong className="text-[color:var(--text)] font-semibold">{file ? file.name : "Click to choose a file"}</strong>
          <span>or drag &amp; drop</span>
        </div>
      </div>

      {previewUrl && !response && (
        <div className="rounded-[18px] border border-[color:var(--border)] bg-[oklch(0.19_0.02_250_/_0.75)] p-4">
          <p className="text-[0.85rem] text-[color:var(--text-muted)] mb-3 font-medium">Preview:</p>
          <div className="rounded-[12px] overflow-hidden border border-[color:var(--border-muted)]">
            <img
              src={previewUrl}
              alt="Preview"
              className="block w-full max-h-[300px] object-contain bg-[oklch(0.16_0.02_250)]"
              loading="lazy"
            />
          </div>
        </div>
      )}

      <button
        className="rounded-full font-semibold w-full py-[14px] text-[1rem] text-[color:oklch(0.16_0.02_250)] bg-[linear-gradient(120deg,var(--accent),var(--accent-muted))] transition-[transform,box-shadow,background] duration-150 hover:-translate-y-px hover:shadow-[0_20px_32px_oklch(0.62_0.12_190_/_0.35)] disabled:opacity-70 disabled:cursor-not-allowed"
        onClick={handleSubmit}
        disabled={loading || !file}
      >
        {loading ? (
          <span className="flex items-center justify-center gap-2">
            <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            Analyzing...
          </span>
        ) : "Upload & Predict"}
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
              <span className="text-[color:var(--text)] font-bold">Prediction</span>
              <strong className="text-[color:var(--text)]">{response.prediction}</strong>
            </div>
          </div>
          {response.probability != null && (
            <div className="rounded-[12px] border border-[color:var(--border)] bg-[color:var(--surface-soft)] px-4 py-3">
              <div className="flex justify-between items-center text-[0.95rem]">
                <span className="text-[color:var(--text)] font-bold">Probability</span>
                <strong className="text-[color:var(--text)]">{Number(response.probability).toFixed(3)}</strong>
              </div>
            </div>
          )}
          {previewUrl && (
            <div className="mt-1.5 rounded-[14px] overflow-hidden border border-[color:var(--border-muted)]">
              <img
                src={previewUrl}
                alt="Uploaded preview"
                className="block w-full max-h-[260px] object-cover bg-black"
                loading="lazy"
              />
            </div>
          )}
        </div>
      )}
    </section>
  );
}
