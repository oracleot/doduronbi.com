import {createPreviewHandler} from "@/lib/ddt/preview-handler.mjs";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
export function GET(){return createPreviewHandler().get();}
export async function POST(request:Request){return createPreviewHandler().post(request);}
