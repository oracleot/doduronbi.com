import Link from "next/link";
import s from "../writing/editorial-shell.module.css";
import type {Metadata} from "next";

export const metadata:Metadata={title:"DDT beta privacy | Damilola Oduronbi",description:"How Dami's Digital Twin handles questions, session data and usage during the limited beta."};

export default function DdtPrivacy(){
 return <main className={s.writingMain+" "+s.ddtPrivacy}>
   <Link href="/"><span aria-hidden="true">←</span> Back to home</Link>
   <h1>DDT privacy.</h1>
   <p>DDT is Damilola Oduronbi’s AI representative. This limited beta explains his public portfolio; it is not Dami himself.</p>
   <section><h2>Messages</h2>
   <p>Your question and up to six recent messages are sent to Vercel AI Gateway and an eligible AI provider to generate a reply. DDT does not store raw questions or replies on its server. Live beta requests require zero data retention and no prompt training for eligible providers; provider policies can allow limited transient processing or legally required retention. Avoid entering personal, confidential or sensitive information.</p>
   <p>Messages remain in the open chat in your browser. Refreshing or starting a new chat clears the conversation.</p></section>
   <section><h2>Keeping the beta available</h2>
   <p>A signed, essential session cookie lasts up to 24 hours, or until the beta closes. Short-lived pseudonymous session and network-address counters enforce abuse limits; those counters expire within 24 hours. The app stores aggregate model-call counts and verified spending, not transcripts or raw IP addresses. Hosting and AI Gateway may separately process access and billing metadata under their own policies.</p>
   <p>The beta has a fixed end date and overall model budget. When either limit is reached, DDT offers a static portfolio guide instead.</p></section>
   <section><h2>Questions about your data</h2>
   <p>For questions about this service or requests about personal data, <Link href="/#contact">contact Damilola Oduronbi</Link>. You can also find information about data protection rights and complaints at the <a href="https://ico.org.uk/for-the-public/">UK Information Commissioner’s Office</a>. For upstream processing details, see <a href="https://vercel.com/docs/ai-gateway/security-and-compliance/zdr">Vercel AI Gateway data retention</a> and <a href="https://vercel.com/legal/privacy-policy">Vercel’s privacy notice</a>.</p></section>
 </main>;
}
