import { NextResponse } from "next/server";

import { createSessionToken, getCurrentAdminSession, setAdminSessionCookie } from "@/lib/admin-auth";
import { getAdminAccount, updateAdminAccount } from "@/lib/cms-data";

export async function GET() {
  const session = await getCurrentAdminSession();
  if (!session) {
    return NextResponse.json({ error: "未登录或登录已过期" }, { status: 401 });
  }

  const account = await getAdminAccount(session.email);
  if (!account) {
    return NextResponse.json({ error: "管理员账号不存在" }, { status: 404 });
  }

  return NextResponse.json({ success: true, data: account });
}

export async function PUT(request: Request) {
  const session = await getCurrentAdminSession();
  if (!session) {
    return NextResponse.json({ error: "未登录或登录已过期" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      email?: string;
      currentPassword?: string;
      newPassword?: string | null;
      confirmPassword?: string | null;
    };

    if (!body.currentPassword) {
      return NextResponse.json({ error: "请输入当前密码" }, { status: 400 });
    }

    if ((body.newPassword || body.confirmPassword) && body.newPassword !== body.confirmPassword) {
      return NextResponse.json({ error: "两次输入的新密码不一致" }, { status: 400 });
    }

    const account = await updateAdminAccount({
      currentEmail: session.email,
      email: body.email ?? session.email,
      currentPassword: body.currentPassword,
      newPassword: body.newPassword || null,
    });

    const response = NextResponse.json({ success: true, data: account });
    setAdminSessionCookie(response, await createSessionToken(account.email));
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "账号设置保存失败";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
