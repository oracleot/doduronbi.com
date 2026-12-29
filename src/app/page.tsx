import { HeroSection } from "./home/HeroSection";
import { PracticeSection } from "./home/PracticeSection";
import { MethodSection } from "./home/MethodSection";
import { ContactSection } from "./home/ContactSection";
import { JsonLd } from "./JsonLd";
import { siteStructuredData } from "@/lib/seo/identity";
import { homePage, publicPageMetadata } from "@/lib/seo/site";

export const metadata = publicPageMetadata(homePage);

export default function Home() {
  return (
    <main>
      <JsonLd data={siteStructuredData} />
      <HeroSection />
      <PracticeSection />
      <MethodSection />
      <ContactSection />
    </main>
  );
}
