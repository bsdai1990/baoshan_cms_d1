"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle, ExternalLink, RefreshCw } from "lucide-react";

import { requestAdmin } from "@/lib/admin-api";

type SnapshotResponse = {
  success: boolean;
  setupRequired?: boolean;
  message: string;
  details?: string;
  actionsUrl?: string;
};

export default function SnapshotTriggerButton() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SnapshotResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleClick = async () => {
    if (!confirm("这将重新生成前台静态数据快照并重新部署网站，是否继续？")) {
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await requestAdmin<SnapshotResponse>("/api/admin/snapshot", {
        method: "POST",
        body: JSON.stringify({}),
      });
      setResult(response);
    } catch (triggerError) {
      setError(triggerError instanceof Error ? triggerError.message : "触发快照生成失败");
    } finally {
      setLoading(false);
    }
  };

  const resultStyle = result?.success
    ? "border-green-200 bg-green-50 text-green-800"
    : "border-amber-200 bg-amber-50 text-amber-800";
  const ResultIcon = result?.success ? CheckCircle : AlertCircle;

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={handleClick}
        disabled={loading}
        className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 font-semibold text-white transition-colors hover:bg-blue-800 disabled:bg-blue-400"
      >
        <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
        {loading ? "启动中..." : "生成快照并部署"}
      </button>

      {result && (
        <div className={`rounded-lg border p-4 text-sm ${resultStyle}`}>
          <div className="flex items-start gap-2">
            <ResultIcon size={16} className="mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-medium">{result.message}</p>
              {result.details && <p className="mt-2 leading-relaxed">{result.details}</p>}
              {result.actionsUrl && (
                <a
                  href={result.actionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1 underline"
                >
                  查看 GitHub Actions <ExternalLink size={13} />
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {error && <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
    </div>
  );
}
