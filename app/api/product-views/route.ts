import { NextResponse } from "next/server";

import { executeStatement, queryRows } from "@/lib/d1";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const productId = typeof body.productId === "string" ? body.productId.slice(0, 100) : "";
    const slug = typeof body.slug === "string" ? body.slug.slice(0, 180) : "";

    if (!productId || !slug) {
      return NextResponse.json({ success: false }, { status: 400 });
    }

    const rows = await queryRows<Array<{ id: string }>>(
      `SELECT id FROM bton_products WHERE id = ? AND slug = ?
       UNION ALL
       SELECT id FROM products WHERE id = ? AND slug = ?
       LIMIT 1`,
      [productId, slug, productId, slug]
    );

    if (rows.length === 0) {
      return NextResponse.json({ success: false }, { status: 404 });
    }

    await executeStatement(
      `INSERT INTO product_view_stats (product_id, slug, view_count, last_viewed_at)
       VALUES (?, ?, 1, CURRENT_TIMESTAMP)
       ON CONFLICT(product_id) DO UPDATE SET
         slug = excluded.slug,
         view_count = product_view_stats.view_count + 1,
         last_viewed_at = CURRENT_TIMESTAMP`,
      [productId, slug]
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Product view tracking error:", error);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
