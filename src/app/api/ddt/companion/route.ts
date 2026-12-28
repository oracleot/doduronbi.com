import {createCompanionHandler} from "@/lib/ddt/companion-handler.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export function GET() {
  return createCompanionHandler().get();
}
export async function POST(request: Request) {
  return createCompanionHandler().post(request);
}
