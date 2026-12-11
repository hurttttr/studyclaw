import React from "react";
import { useNavigate } from "react-router-dom";
import { Dialog, Toast } from "antd-mobile";

import AdminSubNav from "../AdminSubNav";
import { restart } from "../../utils/api";

type OtherProps = {
  navigate?: (path: string) => void;
  location?: {
    pathname: string;
  };
};

function Other({ navigate: propNavigate }: OtherProps) {
  const routerNavigate = useNavigate();
  const navigate = propNavigate || routerNavigate;
  const isAdmin = sessionStorage.getItem("level") === "1";

  const onRestart = () => {
    Dialog.confirm({
      confirmText: "确认重启",
      cancelText: "取消",
      content: "确定要重启后端服务吗？正在进行的任务将会中断。",
      onConfirm: async () => {
        try {
          await restart();
          Toast.show("重启指令已发送，请稍候刷新页面");
        } catch {
          Toast.show("重启请求发送完成，服务正在重新启动");
        }
      },
    });
  };

  if (!isAdmin) {
    return (
      <section className="page-section">
        <div className="page-card empty-permission-card">
          <span className="section-kicker">访问受限</span>
          <h3>需要管理员权限</h3>
          <p>当前登录账号为普通用户，仅管理员可执行配置修改、日志查看与服务重启操作。</p>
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

      <div className="section-heading">
        <div>
          <span className="section-kicker">管理工作台</span>
          <h2>系统管理与运维控制</h2>
          <p>在这里统一管理 YAML 配置文件、追踪实时运行日志或重启后端服务。</p>
        </div>
      </div>

      <div className="action-grid">
        <button type="button" className="action-card" onClick={() => navigate("/home/other/config")}>
          <span className="las la-sliders-h" />
          <strong>配置管理</strong>
          <p>在线编辑并保存 config.yml 配置，支持快捷键保存与格式校验。</p>
        </button>

        <button type="button" className="action-card" onClick={() => navigate("/home/other/log")}>
          <span className="las la-stream" />
          <strong>实时日志</strong>
          <p>查看当天运行日志，支持关键词检索、日志级别筛选与自动刷新。</p>
        </button>

        <button type="button" className="action-card action-card--danger" onClick={onRestart}>
          <span className="las la-redo-alt" />
          <strong>重启服务</strong>
          <p>当修改配置或需要重新拉起任务调度时，触发一次完整的服务重启。</p>
        </button>
      </div>
    </section>
  );
}

export default Other;
