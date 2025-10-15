import React from "react";
import Hero from "./components/Hero";
import ImageForm from "./components/ImageForm";

export default function App() {
  return (
    <div className="layout">
      <div className="shell">
        <Hero />

        <main className="panel">
          <ImageForm />
        </main>

        <p className="disclaimer">
          Disclaimer: This tool is for screening and research use only. It is
          not a substitute for professional medical advice.
        </p>
      </div>
    </div>
  );
}
