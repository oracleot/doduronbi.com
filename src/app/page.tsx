import { HeroSection } from "./home/HeroSection";
import { PracticeSection } from "./home/PracticeSection";
import { MethodSection } from "./home/MethodSection";
import { ContactSection } from "./home/ContactSection";

export default function Home() {
  return (
    <main>
      <HeroSection />
      <PracticeSection />
      <MethodSection />
      <ContactSection />
    </main>
  );
}
