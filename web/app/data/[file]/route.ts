import { COLLECTIONS, type Collection, collection } from "../../../lib/downloads";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(COLLECTIONS).map((file) => ({ file }));
}

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  if (!(file in COLLECTIONS)) return new Response("Not found", { status: 404 });
  return new Response(JSON.stringify(collection(file as Collection), null, 2), {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}
