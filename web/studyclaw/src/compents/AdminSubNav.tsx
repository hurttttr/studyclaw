import React from "react";
import { NavLink } from "react-router-dom";

const adminTabs = [
  { to: "/home/other", label: "控制面板", icon: "las la-th-large", end: true },
  { to: "/home/other/config", label: "配置管理", icon: "las la-sliders-h", end: false },
  { to: "/home/other/log", label: "实时日志", icon: "las la-stream", end: false },
];

function AdminSubNav() {
  return (
    <nav className="admin-subnav" aria-label="系统管理子导航">
      {adminTabs.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          end={tab.end}
          className={({ isActive }) => `admin-subnav__link${isActive ? " is-active" : ""}`}
        >
          <span className={tab.icon} />
          <span>{tab.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}

export default AdminSubNav;
