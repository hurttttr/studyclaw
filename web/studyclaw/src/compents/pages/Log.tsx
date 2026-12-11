import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Toast } from "antd-mobile";

import AdminSubNav from "../AdminSubNav";
import { getLog } from "../../utils/api";

type LogProps = {
  navigate?: (path: string) => void;
  location?: {
    pathname: string;
  };
};

const LEVEL_FILTERS = [
  { key: "ALL", label: "全部" },
  { key: "INFO", label: "INFO" },
  { key: "WARN", label: "WARN" },
  { key: "ERROR", label: "ERROR" },
];

function Log({ navigate: propNavigate }: LogProps) {
  const routerNavigate = useNavigate();
  const navigate = propNavigate || routerNavigate;
  const [rawLog, setRawLog] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [reverseOrder, setReverseOrder] = useState(true);
  const [keyword, setKeyword] = useState("");
  const [levelFilter, setLevelFilter] = useState("ALL");

  const isAdmin = sessionStorage.getItem("level") === "1";

  const fetchLogs = useCallback(async (isManual = false) => {
    if (isManual) {
      setRefreshing(true);
    }
    try {
      const data = await getLog();
      setRawLog(typeof data === "string" ? data : "");
    } catch {
      if (isManual) {
        Toast.show("获取日志失败，请稍后重试");
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }
    fetchLogs(false);
  }, [fetchLogs, isAdmin]);

  useEffect(() => {
    if (!isAdmin || !autoRefresh) {
      return;
    }
    const timer = setInterval(() => {
      fetchLogs(false);
    }, 30000);
    return () => clearInterval(timer);
  }, [autoRefresh, fetchLogs, isAdmin]);

  const { totalLines, visibleText, visibleLinesCount } = useMemo(() => {
    const lines = rawLog ? rawLog.split(/\r?\n/).filter((line) => line.trim() !== "") : [];
    const ordered = reverseOrder ? [...lines].reverse() : lines;
    const lowerKeyword = keyword.trim().toLowerCase();

    const filtered = ordered.filter((line) => {
      const upper = line.toUpperCase();
      if (levelFilter === "WARN" && !upper.includes("WARN")) {
        return false;
      }
      if (levelFilter === "ERROR" && !upper.includes("ERROR") && !upper.includes("FATAL") && !upper.includes("PANIC")) {
        return false;
      }
      if (levelFilter === "INFO" && !upper.includes("INFO")) {
        return false;
      }
      if (lowerKeyword && !line.toLowerCase().includes(lowerKeyword)) {
        return false;
      }
      return true;
    });

    return {
      totalLines: lines.length,
      visibleLinesCount: filtered.length,
      visibleText: filtered.join("\n"),
    };
  }, [keyword, levelFilter, rawLog, reverseOrder]);

  const copyLogs = async () => {
    if (!visibleText) {
      Toast.show("当前没有可复制的日志内容");
      return;
    }
    try {
      await navigator.clipboard.writeText(visibleText);
      Toast.show("已复制当前显示日志");
    } catch {
      Toast.show("复制失败，请手动选中复制");
    }
  };

  if (!isAdmin) {
    return (
      <section className="page-section">
        <div className="page-card empty-permission-card">
          <span className="section-kicker">访问受限</span>
          <h3>需要管理员权限</h3>
          <p>运行日志仅对管理员账号开放查看。</p>
          <div className="section-actions" style={{ marginTop: "18px" }}>
            <button type="button" className="primary-button" onClick={() => navigate("/home")}>
              返回运行总览
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="page-section">
      <AdminSubNav />

      <div className="section-heading section-heading--split">
        <div>
          <span className="section-kicker">运行追踪</span>
          <h2>实时运行日志</h2>
          <p>默认每 30 秒自动拉取当天日志，支持关键词过滤、级别筛选与倒序/正序切换。</p>
        </div>
        <div className="section-actions">
          <button
            type="button"
            className="ghost-button"
            onClick={() => setAutoRefresh((prev) => !prev)}
          >
            <span className={`las ${autoRefresh ? "la-pause-circle" : "la-play-circle"}`} />
            <span>{autoRefresh ? "自动刷新: 开" : "自动刷新: 关"}</span>
          </button>
          <button
            type="button"
            className="ghost-button"
            onClick={() => fetchLogs(true)}
            disabled={refreshing}
          >
            <span className="las la-sync-alt" />
            <span>{refreshing ? "刷新中..." : "立即刷新"}</span>
          </button>
          <button type="button" className="ghost-button" onClick={copyLogs}>
            <span className="las la-copy" />
            <span>复制日志</span>
          </button>
          <button type="button" className="primary-button" onClick={() => navigate("/home/other")}>
            返回管理台
          </button>
        </div>
      </div>

      <div className="page-card log-shell">
        <div className="log-toolbar">
          <div className="log-filter-pills">
            {LEVEL_FILTERS.map((item) => (
              <button
                type="button"
                key={item.key}
                className={`filter-pill${levelFilter === item.key ? " is-active" : ""}`}
                onClick={() => setLevelFilter(item.key)}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              className="filter-pill"
              onClick={() => setReverseOrder((prev) => !prev)}
            >
              {reverseOrder ? "顺序：最新在前" : "顺序：时间正序"}
            </button>
          </div>

          <div className="log-toolbar__right">
            <input
              type="text"
              className="toolbar-input toolbar-input--compact"
              placeholder="搜索日志关键词..."
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
            />
            <span className="config-editor__count">
              显示 {visibleLinesCount} / {totalLines} 行
            </span>
          </div>
        </div>

        <textarea
          className="log-viewer"
          readOnly
          value={
            loading
              ? "正在加载实时日志..."
              : visibleText || "当前筛选条件下暂无日志输出。"
          }
        />
      </div>
    </section>
  );
}

export default Log;
