import { NextResponse } from "next/server";

import { getCurrentAdminSession } from "@/lib/admin-auth";
import { createProductCategory, getProductCategories, type ProductCategoryInput } from "@/lib/cms-data";

function validatePayload(payload: ProductCategoryInput) {
  if (!payload.name?.trim()) throw new Error("类目名称不能为空");
  if (!payload.slug?.trim()) throw new Error("URL Slug 不能为空");
  return {
    name: payload.name.trim(),
    slug: payload.slug.trim(),
    description: payload.description?.trim() || null,
    sort_order: Number(payload.sort_order || 0),
  };
}

export async function GET() {
  if (!(await getCurrentAdminSession())) {
    return NextResponse.json({ error: "未登录或登录已过期" }, { status: 401 });
  }

  return NextResponse.json({ success: true, data: await getProductCategories() });
}

export async function POST(request: Request) {
  if (!(await getCurrentAdminSession())) {
    return NextResponse.json({ error: "未登录或登录已过期" }, { status: 401 });
  }

  try {
    const payload = validatePayload((await request.json()) as ProductCategoryInput);
    const category = await createProductCategory(payload);
    return NextResponse.json({ success: true, data: category });
  } catch (error) {
    const message = error instanceof Error ? error.message : "保存类目失败";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
