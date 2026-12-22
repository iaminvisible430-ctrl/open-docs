import { NextRequest, NextResponse } from "next/server";
import { getStorage } from "@/lib/storage";

export async function GET() {
  const docs = await getStorage().listDocuments();
  return NextResponse.json({ documents: docs });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const doc = await getStorage().createDocument({
    id: body.id,
    title: body.title || "Untitled Document",
    contentHtml: body.contentHtml || "<p></p>",
    pageSettings: body.pageSettings,
  });
  return NextResponse.json({ document: doc }, { status: 201 });
}
