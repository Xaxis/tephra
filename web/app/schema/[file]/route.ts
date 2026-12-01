import { schemas, schemaText } from "../../../lib/downloads";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return schemas().map((file) => ({ file }));
}

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  if (!schemas().includes(file)) return new Response("Not found", { status: 404 });
  return new Response(schemaText(file), {
    headers: {
      "Content-Type": "application/schema+json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
