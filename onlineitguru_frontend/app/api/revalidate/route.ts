import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { path, tag, type } = body;

    if (path) {
      if (type === "page" || type === "layout") {
        revalidatePath(path, type);
      } else {
        revalidatePath(path);
      }
    }

    if (tag) {
      revalidateTag(tag, "max");
    }

    return NextResponse.json({
      revalidated: true,
      path: path || null,
      tag: tag || null,
      now: Date.now()
    });
  } catch (err: any) {
    return NextResponse.json(
      { revalidated: false, message: err?.message || "Failed to revalidate" },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams;
  const path = searchParams.get("path");
  const tag = searchParams.get("tag");
  const type = searchParams.get("type") as "page" | "layout" | null;

  try {
    if (path) {
      if (type) {
        revalidatePath(path, type);
      } else {
        revalidatePath(path);
      }
    }

    if (tag) {
      revalidateTag(tag, "max");
    }

    return NextResponse.json({
      revalidated: true,
      path: path || null,
      tag: tag || null,
      now: Date.now()
    });
  } catch (err: any) {
    return NextResponse.json(
      { revalidated: false, message: err?.message || "Failed to revalidate" },
      { status: 500 }
    );
  }
}
