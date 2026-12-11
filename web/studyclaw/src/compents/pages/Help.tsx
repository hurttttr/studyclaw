/* eslint-disable react/jsx-no-target-blank */
import React, { useEffect, useState } from "react";
import { Toast } from "antd-mobile";

import { getAbout } from "../../utils/api";

const workflowNotes = [
  "主流程默认优先完成文章阅读，再补充音视频学习。",
  "如需同时执行每日答题，可在配置文件中将 model 设为 2。",
  "完成通知会推送当前学习总积分、今日得分、文章与视频进度及本次用时。",
];

const accessNotes = [
  "管理员登录账密来自配置文件中的 web.account 与 web.password。",
  "普通用户由 web.common_user 管理，支持多账号隔离查看各自状态。",
  "新增学习账号请前往「用户管理」点击「扫码添加账号」，使用学习强国 App 扫码接入。",
];

const deployNotes = [
  "正式访问入口为 /studyclaw/，分享或书签收藏建议优先使用该路径。",
  "根路径 / 仍保持可用，会自动重定向至 /studyclaw/。",
  "若页面访问异常，请依次检查后端服务状态、端口映射以及浏览器缓存。",
];

const notificationTemplate = [
  "xx账号 已学习完成",
  "当前学习总积分：",
  "今日得分：",
  "本次用时：",
  "文章学习： /12",
  "视频学习： /12",
];

const suggestedConfig = `web:
  enable: true
  host: 0.0.0.0
  port: 8080
  account: admin
  password: admin
  common_user:
    user1: password1
    user2: password2`;

function Help() {
  const [about, setAbout] = useState("");

  useEffect(() => {
    getAbout()
      .then((value) => {
        if (value?.data) {
          setAbout(value.data);
        }
      })
      .catch(() => {
        /* ignore optional version fetch */
      });
  }, []);

  const copySnippet = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      Toast.show(`已复制${label}`);
    } catch {
      Toast.show("复制失败，请手动选中复制");
    }
  };

  return (
    <section className="page-section">
      <div className="section-heading">
        <div>
          <span className="section-kicker">使用手册</span>
          <h2>部署与操作说明</h2>
          <p>整理当前有效的登录方式、学习流程、推送模板及推荐配置。</p>
        </div>
      </div>

      <div className="manual-grid">
        <article className="page-card manual-card manual-card--wide">
          <span className="section-kicker">项目信息</span>
          <h3>部署与 Web 入口</h3>
          <p>{about || "正式控制台入口为 /studyclaw/，前端页面与后端 API 共用同一套鉴权链路。"}</p>
          <ul>
            {deployNotes.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <div className="manual-link-row">
            <a href="https://github.com/legolasljl/studyclaw" target="_blank" rel="noreferrer">
              访问 GitHub 仓库
            </a>
          </div>
        </article>

        <article className="page-card manual-card">
          <span className="section-kicker">学习策略</span>
          <h3>当前工作流</h3>
          <ul>
            {workflowNotes.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </article>

        <article className="page-card manual-card">
          <span className="section-kicker">权限接入</span>
          <h3>登录与多账号</h3>
          <ul>
            {accessNotes.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </article>

        <article className="page-card manual-card">
          <div className="manual-card__head">
            <div>
              <span className="section-kicker">消息推送</span>
              <h3>完成通知格式</h3>
            </div>
            <button
              type="button"
              className="ghost-button ghost-button--compact"
              onClick={() => copySnippet(notificationTemplate.join("\n"), "通知模板")}
            >
              复制模板
            </button>
          </div>
          <pre>
            <code>{notificationTemplate.join("\n")}</code>
          </pre>
        </article>

        <article className="page-card manual-card">
          <div className="manual-card__head">
            <div>
              <span className="section-kicker">配置示例</span>
              <h3>Web 基础配置</h3>
            </div>
            <button
              type="button"
              className="ghost-button ghost-button--compact"
              onClick={() => copySnippet(suggestedConfig, "示例配置")}
            >
              复制配置
            </button>
          </div>
          <pre>
            <code>{suggestedConfig}</code>
          </pre>
        </article>
      </div>
    </section>
  );
}

export default Help;
