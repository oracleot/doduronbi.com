import { publicPageMetadata, writingPage } from "@/lib/seo/site";

export const metadata = publicPageMetadata(writingPage);

export default function WritingLayout({ children }: { children: React.ReactNode }) {
  return children;
}
