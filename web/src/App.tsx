import { useState } from "react";
import { DownloadSection } from "./components/DownloadSection";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { Hero } from "./components/Hero";
import { detectPlatform } from "./lib/platform";
import { useReleases } from "./lib/releases";

export function App() {
  const [platform] = useState(detectPlatform);
  const releases = useReleases();
  return (
    <div id="top">
      <div className="mx-auto max-w-[1120px] px-4 sm:px-8">
        <Header />
        <main>
          <Hero platform={platform} releases={releases} />
          <DownloadSection platform={platform} releases={releases} />
        </main>
      </div>
      <Footer />
    </div>
  );
}
