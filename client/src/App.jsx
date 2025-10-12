import React, { useState } from "react";
import Hero from "./components/Hero";
import TextForm from "./components/TextForm";
import ImageForm from "./components/ImageForm";
import StageForm from "./components/StageForm";

export default function App() {
  const [view, setView] = useState("text");
  const [textResult, setTextResult] = useState(null);

  const effectiveHeroView = view === "stage" ? "text" : view;

  return (
    <div className="layout">
      <div className="shell">
        <Hero activeView={effectiveHeroView} onSelect={setView} />

        <main className="panel">
          {view === "text" && (
            <TextForm
              onResult={setTextResult}
              onRequestStage={() => setView("stage")}
            />
          )}
          {view === "image" && <ImageForm />}
          {view === "stage" && (
            <StageForm
              initial={textResult}
              onBack={() => setView("text")}
            />
          )}
        </main>

        <p className="disclaimer">
          Disclaimer: This tool is for screening and research use only. It is not a substitute for
          professional medical advice.
        </p>
      </div>
    </div>
  );
}
