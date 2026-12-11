import React, { ChangeEvent, KeyboardEvent, useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Dialog, Toast } from "antd-mobile";

import AdminSubNav from "../AdminSubNav";
import { getConfig, restart, saveConfig } from "../../utils/api";

type ConfigProps = {
  navigate?: (path: string) => void;
  location?: {
    pathname: string;
  };
};

function Config({ navigate: propNavigate }: ConfigProps) {
  const routerNavigate = useNavigate();
  const navigate = propNavigate || routerNavigate;
  const [config, setConfig] = useState("");
  const [savedConfig, setSavedConfig] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const isAdmin = sessionStorage.getItem("level") === "1";
  const hasUnsavedChanges = config !== savedConfig;
  const lineCount = config ? config.split("\n").length : 0;

  const fetchConfig = useCallback(async () => {
    setLoading(true);
    setStatusMessage(null);
    try {
      const value = await getConfig();
      if (value && value.success === false) {
        setStatusMessage({ type: "error", text: value.error || value.message || "无权读取配置文件。" });
        return;
      }
      const text = value?.data || "";
      setConfig(text);
      setSavedConfig(text);
    } catch {
      setStatusMessage({ type: "error", text: "读取配置文件失败，请检查后端服务是否可用。" });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAdmin) {
      fetchConfig();
    } else {
      setLoading(false);
    }
  }, [fetchConfig, isAdmin]);

  const handleSave = useCallback(async () => {
    if (loading || saving) {
      return;
    }
    setSaving(true);
    setStatusMessage(null);
    try {
      const resp = await saveConfig(config);
      if (resp?.code === 200) {
        const latest = typeof resp.data === "string" ? resp.data : config;
        setConfig(latest);
        setSavedConfig(latest);
        setStatusMessage({ type: "success", text: "配置已保存并通过 YAML 语法校验。" });
        Toast.show("配置保存成功");
        return;
      }
      const errMsg = resp?.error || resp?.message || "未知错误";
      setStatusMessage({ type: "error", text: `配置保存失败：${errMsg}` });
      Dialog.alert({
        content: `配置保存失败：${errMsg}`,
        closeOnMaskClick: true,
      });
    } catch {
      setStatusMessage({ type: "error", text: "配置提交失败，请检查服务连接是否正常。" });
      Dialog.alert({
        content: "配置提交失败，请检查服务是否可用。",
        closeOnMaskClick: true,
      });
    } finally {
      setSaving(false);
    }
  }, [config, loading, saving]);

  const handleReload = () => {
    if (hasUnsavedChanges) {
      Dialog.confirm({
        confirmText: "放弃修改并重载",
        cancelText: "继续编辑",
        content: "当前存在未保存的修改，重新加载将丢弃这些改动，确定继续吗？",
        onConfirm: () => fetchConfig(),
      });
      return;
    }
    fetchConfig();
  };

  const handleRestartService = () => {
    Dialog.confirm({
      confirmText: "确认重启",
      cancelText: "取消",
      content: "确定立即重启服务以应用最新配置吗？",
      onConfirm: async () => {
        try {
          await restart();
          Toast.show("重启请求已发送");
        } catch {
          Toast.show("服务正在重启，请稍后刷新");
        }
      },
    });
  };

  const handleEditorKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
      event.preventDefault();
      handleSave();
      return;
    }
    if (event.key === "Tab") {
      event.preventDefault();
      const target = event.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const updated = `${config.substring(0, start)}  ${config.substring(end)}`;
      setConfig(updated);
      requestAnimationFrame(() => {
        target.selectionStart = start + 2;
        target.selectionEnd = start + 2;
      });
    }
  };

  if (!isAdmin) {
    return (
      <section className="page-section">
        <div className="page-card empty-permission-card">
          <span className="section-kicker">访问受限</span>
          <h3>需要管理员权限</h3>
          <p>配置文件仅对管理员开放查看与编辑。</p>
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
          <span className="section-kicker">配置编辑器</span>
          <h2>配置文件编辑 (config.yml)</h2>
          <p>保持浅色控制台视图，直接查看并编辑当前生效的 YAML 配置。支持 Ctrl/Cmd + S 快捷保存及 Tab 缩进。</p>
        </div>

        <div className="section-actions">
          <button
            type="button"
            className="ghost-button"
            onClick={handleReload}
            disabled={loading || saving}
          >
            <span className="las la-sync-alt" />
            <span>重新加载</span>
          </button>
          <button
            type="button"
            className="ghost-button"
            onClick={handleRestartService}
            disabled={loading || saving}
          >
            <span className="las la-redo-alt" />
            <span>重启服务</span>
          </button>
          <button
            type="button"
            className="primary-button"
            onClick={handleSave}
            disabled={loading || saving}
          >
            <span className="las la-save" />
            <span>{saving ? "保存中..." : "保存配置"}</span>
          </button>
        </div>
      </div>

      {statusMessage ? (
        <div className={`inline-banner inline-banner--${statusMessage.type}`}>
          <span>{statusMessage.text}</span>
        </div>
      ) : null}

      <div className="page-card editor-shell">
        <div className="config-editor__meta">
          <div className="config-editor__status-group">
            <span className={`config-badge ${hasUnsavedChanges ? "config-badge--dirty" : "config-badge--clean"}`}>
              {loading ? "正在读取配置..." : hasUnsavedChanges ? "有未保存修改" : "已与服务器同步"}
            </span>
            <span className="config-hint">若开启了 hot_reload，保存后服务会自动热重载</span>
          </div>
          <span className="config-editor__count">共 {lineCount} 行 · {config.length} 字符</span>
        </div>

        <textarea
          className="config-editor"
          value={config}
          onChange={(event: ChangeEvent<HTMLTextAreaElement>) => setConfig(event.target.value)}
          onKeyDown={handleEditorKeyDown}
          spellCheck={false}
          disabled={loading}
          placeholder={loading ? "正在加载 config.yml..." : "请输入 YAML 配置内容..."}
        />
      </div>
    </section>
  );
}

export default Config;
