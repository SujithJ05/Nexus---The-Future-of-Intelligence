import { AmbientBackground } from "@/components/three/AmbientBackground";
import { ScrollProgress } from "@/components/ui/ScrollProgress";
import { FoundationShowcase } from "@/sections/foundation/FoundationShowcase";

export default function Home() {
  return (
    <>
      <AmbientBackground />
      <ScrollProgress />
      <main>
        <FoundationShowcase />
      </main>
    </>
  );
}
