import {createPreviewHandler} from "@/lib/ddt/preview-handler.mjs";
import {betaSelected,createBetaHandler} from "@/lib/ddt/beta-handler.mjs";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
export function GET(request:Request){
  return betaSelected(process.env)?createBetaHandler().get(request):createPreviewHandler().get();
}
export async function POST(request:Request){
  return betaSelected(process.env)?createBetaHandler().post(request):createPreviewHandler().post(request);
}
