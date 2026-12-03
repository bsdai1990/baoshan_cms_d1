"use client";

import { CheckCircle, Save, ShieldCheck } from "lucide-react";
import { useState } from "react";

import { requestAdmin } from "@/lib/admin-api";

type AdminAccount = {
  id: string;
  email: string;
  display_name?: string | null;
};

export default function AdminAccountForm({ account }: { account: AdminAccount }) {
  const [email, setEmail] = useState(account.email);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setSaved(false);
    setError(null);

    try {
      const payload = await requestAdmin<{ data: AdminAccount }>("/api/admin/account", {
        method: "PUT",
        body: JSON.stringify({
          email,
          currentPassword,
          newPassword: newPassword || null,
          confirmPassword: confirmPassword || null,
        }),
      });

      setEmail(payload.data.email);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "账号设置保存失败");
    }

    setLoading(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
        修改邮箱或密码前需要输入当前密码。新密码留空时，只修改登录邮箱。
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-gray-700">登录邮箱</label>
        <input
          type="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            setSaved(false);
          }}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          required
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-gray-700">当前密码</label>
        <input
          type="password"
          value={currentPassword}
          onChange={(event) => setCurrentPassword(event.target.value)}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          autoComplete="current-password"
          required
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">新密码</label>
          <input
            type="password"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            autoComplete="new-password"
            placeholder="至少 8 位，可留空"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">确认新密码</label>
          <input
            type="password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            autoComplete="new-password"
            placeholder="再次输入新密码"
          />
        </div>
      </div>

      {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {saved && (
        <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          <ShieldCheck size={16} /> 管理员账号已更新
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="flex items-center gap-2 rounded-lg bg-blue-700 px-6 py-2 font-semibold text-white transition-colors hover:bg-blue-800 disabled:bg-blue-400"
      >
        {saved ? <CheckCircle size={16} className="text-green-300" /> : <Save size={16} />}
        {loading ? "保存中..." : "保存账号设置"}
      </button>
    </form>
  );
}
