import { getCloudflareContext } from "@opennextjs/cloudflare";
import { NextResponse } from "next/server";

import { getCurrentAdminSession } from "@/lib/admin-auth";

type SnapshotEnv = {
  GITHUB_ACTIONS_TOKEN?: string;
  GITHUB_OWNER?: string;
  GITHUB_REPO?: string;
  GITHUB_WORKFLOW_FILE?: string;
  GITHUB_REF?: string;
};

async function getSnapshotEnv(): Promise<SnapshotEnv> {
  let cloudflareEnv: SnapshotEnv = {};

  try {
    const { env } = await getCloudflareContext({ async: true });
    cloudflareEnv = env as SnapshotEnv;
  } catch {
    // Local build/dev fallback uses process.env below.
  }

  return {
    GITHUB_ACTIONS_TOKEN:
      cloudflareEnv.GITHUB_ACTIONS_TOKEN ?? process.env.GITHUB_ACTIONS_TOKEN,
    GITHUB_OWNER:
      cloudflareEnv.GITHUB_OWNER ?? process.env.GITHUB_OWNER ?? "bsdai1990",
    GITHUB_REPO:
      cloudflareEnv.GITHUB_REPO ?? process.env.GITHUB_REPO ?? "baoshan_cms_d1",
    GITHUB_WORKFLOW_FILE:
      cloudflareEnv.GITHUB_WORKFLOW_FILE ??
      process.env.GITHUB_WORKFLOW_FILE ??
      "refresh-snapshot.yml",
    GITHUB_REF: cloudflareEnv.GITHUB_REF ?? process.env.GITHUB_REF ?? "main",
  };
}

export async function POST() {
  if (!(await getCurrentAdminSession())) {
    return NextResponse.json({ error: "未登录或登录已过期" }, { status: 401 });
  }

  const env = await getSnapshotEnv();
  const owner = env.GITHUB_OWNER ?? "bsdai1990";
  const repo = env.GITHUB_REPO ?? "baoshan_cms_d1";
  const workflow = env.GITHUB_WORKFLOW_FILE ?? "refresh-snapshot.yml";
  const ref = env.GITHUB_REF ?? "main";
  const actionsUrl = `https://github.com/${owner}/${repo}/actions/workflows/${workflow}`;

  if (!env.GITHUB_ACTIONS_TOKEN) {
    return NextResponse.json({
      success: false,
      setupRequired: true,
      message:
        "快照生成未配置 GitHub Actions Token。请在 Cloudflare Worker 中添加 GITHUB_ACTIONS_TOKEN secret 后再重试。",
      details:
        "需要一个可触发该仓库 workflow_dispatch 的 GitHub Token。配置命令：npx wrangler secret put GITHUB_ACTIONS_TOKEN",
      actionsUrl,
    });
  }

  const apiUrl = `https://api.github.com/repos/${owner}/${repo}/actions/workflows/${workflow}/dispatches`;

  const response = await fetch(apiUrl, {
    method: "POST",
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${env.GITHUB_ACTIONS_TOKEN}`,
      "Content-Type": "application/json",
      "User-Agent": "baoshan-cms-d1-admin",
      "X-GitHub-Api-Version": "2022-11-28",
    },
    body: JSON.stringify({
      ref,
      inputs: {
        source: "admin-snapshot-button",
        requested_at: new Date().toISOString(),
      },
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    return NextResponse.json(
      {
        error: `触发 GitHub Actions 失败（${response.status}）。请检查 token 权限、workflow 文件名和分支。${body}`,
        actionsUrl,
      },
      { status: 502 }
    );
  }

  return NextResponse.json({
    success: true,
    message: "已加入快照生成和部署队列，请等待几分钟让 GitHub Actions 完成。",
    actionsUrl,
  });
}
