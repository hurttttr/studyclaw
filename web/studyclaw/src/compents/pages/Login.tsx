import React, { FormEvent, useState } from "react";

import "../../stylel.css";
import { checkToken, login } from "../../utils/api";

type LoginProps = {
  navigate: (path: string) => void;
};

function Login(props: LoginProps) {
  const [account, setAccount] = useState("admin");
  const [password, setPassword] = useState("admin");
  const [showPassword, setShowPassword] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent) => {
    event.preventDefault();

    if (!account.trim() || !password.trim()) {
      setError("请输入管理账号与密码。");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const payload = JSON.stringify({
        account: account.trim(),
        password: password.trim(),
      });
      const resp = await login(payload);

      if (!resp.success) {
        setError(resp.message || "登录失败，请确认配置文件中的 Web 账号密码。");
        return;
      }

      window.localStorage.setItem("studyclaw_token", resp.data);
      const tokenInfo = await checkToken();

      if (!tokenInfo || !tokenInfo.success) {
        setError("登录状态校验失败，请稍后重试。");
        return;
      }

      sessionStorage.setItem("level", tokenInfo.data === 1 ? "1" : "2");
      props.navigate("/home");
    } catch (_error) {
      setError("登录请求失败，请检查后端服务是否正常运行。");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={`login-shell${showGuide ? " login-shell--guide" : ""}`}>
      <div className="login-shell__backdrop" />
      <div className="login-layout">
        <section className="login-aside">
          <div>
            <span className="login-eyebrow">STUDYCLAW / 控制台入口</span>
            <h1>简洁高效的自动化学习管理控制台</h1>
            <p>
              专注于核心后台管理能力。登录后即可扫码接入多账号、实时监控文章与音频学习积分，
              并在同一套界面中直接编辑配置与追踪运行日志。
            </p>
          </div>

          <div>
            <div className="login-aside__metrics">
              <div>
                <strong>文章 12 / 视频 12</strong>
                <span>核心每日学习目标</span>
              </div>
              <div>
                <strong>配置 / 日志 / 控制</strong>
                <span>统一管理链路</span>
              </div>
            </div>

            <div className="login-aside__footer">
              <button
                type="button"
                className="panel-switch"
                onClick={() => setShowGuide((prev) => !prev)}
              >
                {showGuide ? "返回登录" : "查看接入流程"}
              </button>
              <a href="https://github.com/legolasljl/studyclaw" target="_blank" rel="noreferrer">
                GitHub 项目主页
              </a>
            </div>
          </div>
        </section>

        <section className="login-card">
          {!showGuide ? (
            <>
              <div className="login-card__header">
                <span className="login-card__label">身份验证</span>
                <h2>进入控制台</h2>
                <p>默认账号密码为 admin / admin，实际以配置文件中的 Web 账密为准。</p>
              </div>

              <form className="login-form" onSubmit={submit}>
                <label className="login-field">
                  <span>账号</span>
                  <input
                    value={account}
                    onChange={(event) => setAccount(event.target.value)}
                    autoComplete="username"
                    placeholder="请输入管理账号"
                  />
                </label>

                <label className="login-field">
                  <span>密码</span>
                  <div className="login-password-wrap">
                    <input
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      placeholder="请输入管理密码"
                    />
                    <button
                      type="button"
                      className="login-password-toggle"
                      onClick={() => setShowPassword((prev) => !prev)}
                    >
                      {showPassword ? "隐藏" : "显示"}
                    </button>
                  </div>
                </label>

                {error ? <p className="login-error">{error}</p> : null}

                <button type="submit" className="login-submit" disabled={submitting}>
                  {submitting ? "登录中..." : "登录控制台"}
                </button>
              </form>
            </>
          ) : (
            <div className="guide-panel">
              <span className="login-card__label">操作指南</span>
              <h2>首次接入流程</h2>
              <ol className="guide-list">
                <li>使用配置文件中的 Web 管理员账号登录后台。</li>
                <li>进入「用户管理」，点击「扫码添加账号」生成授权二维码。</li>
                <li>使用学习强国 App 扫码授权后，即可查看积分、启动学习与追踪日志。</li>
                <li>管理员可在「系统管理」直接编辑 YAML 配置并查看实时输出。</li>
              </ol>

              <div className="guide-note">
                <strong>项目仓库地址</strong>
                <a href="https://github.com/legolasljl/studyclaw" target="_blank" rel="noreferrer">
                  https://github.com/legolasljl/studyclaw
                </a>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default Login;
