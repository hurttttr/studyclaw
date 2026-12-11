import React, { useEffect, useState } from "react";
import { NavLink, Route, Routes } from "react-router-dom";

import "../App.css";
import "./css/1.3.0/css/line-awesome.min.css";
import "./css/style.css";
import { getStudyMode } from "../utils/api";
import AddUser from "./pages/AddUser";
import Config from "./pages/Config";
import Help from "./pages/Help";
import Log from "./pages/Log";
import Other from "./pages/Other";
import Overview from "./pages/Overview";

type HomeProps = {
  navigate: (path: string) => void;
  location: {
    pathname: string;
  };
};

type NavItem = {
  to: string;
  label: string;
  hint: string;
  icon: string;
  adminOnly?: boolean;
};

const navItems: NavItem[] = [
  { to: "/home", label: "运行总览", hint: "核心指标与健康状态", icon: "las la-chart-pie" },
  { to: "/home/user", label: "用户管理", hint: "扫码接入与学习控制", icon: "las la-users" },
  { to: "/home/other", label: "系统管理", hint: "配置编辑、日志与重启", icon: "las la-sliders-h", adminOnly: true },
  { to: "/home/help", label: "使用说明", hint: "部署与多账号指南", icon: "las la-book-open" },
];

const pageMeta = (pathname: string, isAdmin: boolean) => {
  if (pathname.startsWith("/home/user")) {
    return {
      eyebrow: "控制台 / 用户管理",
      title: "用户管理",
      description: "扫码授权接入新账号，查看每日积分明细与启停学习任务。",
    };
  }
  if (pathname.startsWith("/home/other/config")) {
    return {
      eyebrow: "系统管理 / 配置编辑",
      title: "配置管理",
      description: "查看并修改当前生效的 YAML 配置文件，保存前会自动校验格式。",
    };
  }
  if (pathname.startsWith("/home/other/log")) {
    return {
      eyebrow: "系统管理 / 运行日志",
      title: "实时日志",
      description: "查看后端任务输出、扫码状态与学习执行记录。",
    };
  }
  if (pathname.startsWith("/home/other")) {
    return {
      eyebrow: "系统管理 / 工作台",
      title: "系统管理",
      description: isAdmin
        ? "集中管理 YAML 配置、实时运行日志与服务重启操作。"
        : "当前区域仅限管理员账号访问。",
    };
  }
  if (pathname.startsWith("/home/help")) {
    return {
      eyebrow: "使用手册 / 部署指南",
      title: "使用说明",
      description: "查看 StudyClaw 的接入流程、通知格式与常用部署配置。",
    };
  }
  return {
    eyebrow: "控制台 / 运行总览",
    title: "运行总览",
    description: "快速掌握账号在线状态、学习任务进度与系统健康度。",
  };
};

const modeConfig: Record<number, { label: string; title: string; desc: string }> = {
  1: { label: "模式 A", title: "文章 + 音频", desc: "先阅读文章，再补充音频学习，不执行每日答题。" },
  2: { label: "模式 B", title: "文章 + 音频 + 每日答题", desc: "依次完成文章、音频学习及每日答题任务。" },
};

function Home(props: HomeProps) {
  const [level, setLevel] = useState(sessionStorage.getItem("level") || "2");
  const [studyMode, setStudyMode] = useState(1);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isAdmin = level === "1";
  const meta = pageMeta(props.location.pathname, isAdmin);
  const currentMode = modeConfig[studyMode] || modeConfig[1];

  useEffect(() => {
    setLevel(sessionStorage.getItem("level") || "2");
    setMobileMenuOpen(false);
  }, [props.location.pathname]);

  useEffect(() => {
    document.body.classList.remove("body-theme-dark");
  }, []);

  useEffect(() => {
    if (!isAdmin) {
      return;
    }
    getStudyMode()
      .then((resp: any) => {
        if (resp?.data?.model) {
          setStudyMode(resp.data.model);
        }
      })
      .catch(() => {
        /* 非管理员或可选接口失败时回退默认模式 */
      });
  }, [isAdmin]);

  const logout = () => {
    window.localStorage.removeItem("studyclaw_token");
    sessionStorage.removeItem("level");
    props.navigate("/login");
  };

  return (
    <div className={`dashboard-shell${mobileMenuOpen ? " dashboard-shell--menu-open" : ""}`}>
      <div
        className="dashboard-overlay"
        onClick={() => setMobileMenuOpen(false)}
        aria-hidden="true"
      />

      <aside className="dashboard-sidebar">
        <div className="sidebar-panel">
          <div className="brand-block">
            <div className="brand-mark">
              <span>SC</span>
              <small>CONSOLE</small>
            </div>
            <div className="brand-copy">
              <p className="brand-kicker">STUDYCLAW</p>
              <h2>学习控制台</h2>
              <span>{isAdmin ? "管理员视图" : "普通用户视图"}</span>
            </div>
          </div>

          <nav className="sidebar-nav" aria-label="主导航">
            {navItems
              .filter((item) => !item.adminOnly || isAdmin)
              .map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === "/home"}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) => `sidebar-link${isActive ? " active" : ""}`}
                >
                  <span className="sidebar-link__icon-wrap">
                    <span className={item.icon} />
                  </span>
                  <span className="sidebar-link__content">
                    <strong>{item.label}</strong>
                    <small>{item.hint}</small>
                  </span>
                  <span className="sidebar-link__arrow las la-angle-right" />
                </NavLink>
              ))}
          </nav>

          <div className="sidebar-bottom-cards">
            <div className="sidebar-status-card sidebar-status-card--active">
              <span className="sidebar-status-card__label">{currentMode.label} · 当前策略</span>
              <strong>{currentMode.title}</strong>
              <p>{currentMode.desc}</p>
            </div>

            <div className="sidebar-footer-card">
              <span className="sidebar-status-card__label">当前权限</span>
              <strong>{isAdmin ? "管理员 (Admin)" : "普通用户 (User)"}</strong>
              <p>
                {isAdmin
                  ? "支持调整系统配置、查看运行日志、重启服务以及删除账号。"
                  : "支持管理本人授权账号、启停学习任务与查看积分明细。"}
              </p>
            </div>
          </div>
        </div>
      </aside>

      <div className="dashboard-main">
        <header className="dashboard-header">
          <div className="dashboard-header__lead">
            <button
              type="button"
              className="menu-toggle-button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="切换导航菜单"
            >
              <span className="las la-bars" />
            </button>
            <div>
              <span className="page-eyebrow">{meta.eyebrow}</span>
              <h1>{meta.title}</h1>
              <p>{meta.description}</p>
            </div>
          </div>

          <div className="dashboard-header__actions">
            <div className="status-pill status-pill--neutral" title={currentMode.desc}>
              <span className="las la-satellite-dish" />
              <span>{currentMode.title}</span>
            </div>
            <div className="status-pill">
              <span className="las la-user-shield" />
              <span>{isAdmin ? "管理员" : "普通用户"}</span>
            </div>
            <button type="button" onClick={logout} className="header-logout">
              <span className="las la-sign-out-alt" />
              <span>退出登录</span>
            </button>
          </div>
        </header>

        <main className="dashboard-content">
          <Routes>
            <Route path="" element={<Overview navigate={props.navigate} location={props.location} />} />
            <Route path="/user" element={<AddUser level={level} navigate={props.navigate} location={props.location} />} />
            <Route path="/other" element={<Other navigate={props.navigate} location={props.location} />} />
            <Route path="/help" element={<Help />} />
            <Route path="/other/log" element={<Log navigate={props.navigate} location={props.location} />} />
            <Route path="/other/config" element={<Config navigate={props.navigate} location={props.location} />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default Home;
