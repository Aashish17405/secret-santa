import { FairyLightGarland } from "@/components/FairyLightGarland";
import { SecretSantaAtelier } from "@/components/SecretSantaAtelier";
import { SnowfallCanvas } from "@/components/SnowfallCanvas";

export default function Home() {
  return (
    <main className="atelier-grain relative min-h-screen flex-1 overflow-hidden">
      <SnowfallCanvas />
      <FairyLightGarland />
      <SecretSantaAtelier />
    </main>
  );
}
