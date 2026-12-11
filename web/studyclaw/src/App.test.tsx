import React from "react";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import App from "./App";
import Home from "./compents/Home";

beforeEach(() => {
  window.localStorage.clear();
  sessionStorage.clear();
  document.body.className = "";
});

test("renders Simplified Chinese boot screen while checking session", () => {
  render(
    <MemoryRouter initialEntries={["/"]}>
      <App />
    </MemoryRouter>,
  );
  expect(screen.getByText(/正在校验控制台会话/i)).toBeInTheDocument();
});

test.each([
  ["/home/other/config", "配置文件编辑 (config.yml)"],
  ["/home/other/log", "实时运行日志"],
  ["/home/other", "系统管理与运维控制"],
  ["/home/help", "部署与操作说明"],
])("route %s stays in light mode without toggling dark theme", (routePath, expectedHeading) => {
  sessionStorage.setItem("level", "1");
  const { container } = render(
    <MemoryRouter initialEntries={[routePath]}>
      <Routes>
        <Route
          path="/home/*"
          element={<Home navigate={jest.fn()} location={{ pathname: routePath }} />}
        />
      </Routes>
    </MemoryRouter>,
  );

  expect(document.body.classList.contains("body-theme-dark")).toBe(false);
  expect(container.querySelector(".dashboard-shell--dark")).toBeNull();
  expect(screen.getByText(expectedHeading)).toBeInTheDocument();
});
