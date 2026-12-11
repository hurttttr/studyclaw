import React, { useCallback, useEffect, useState } from "react";

import { getExpiredUsers, getUsers } from "../../utils/api";

type OverviewProps = {
  navigate: (path: string) => void;
  location?: {
    pathname: string;
  };
};

type UserItem = {
  uid: string;
  nick: string;
  is_study?: boolean;
};

function Overview({ navigate }: OverviewProps) {
  const [users, setUsers] = useState<UserItem[]>([]);
  const [expiredUsers, setExpiredUsers] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const isAdmin = sessionStorage.getItem("level") === "1";

  const fetchUserData = useCallback(async (isManual = false) => {
    if (isManual) {
      setRefreshing(true);
    }
    try {
      const [usersResp, expiredResp] = await Promise.all([getUsers(), getExpiredUsers()]);
      setUsers(Array.isArray(usersResp?.data) ? usersResp.data : []);
      setExpiredUsers(Array.isArray(expiredResp?.data) ? expiredResp.data : []);
    } catch {
      // 保留当前已有状态，避免瞬时网络抖动清空面板
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchUserData(false);
  }, [fetchUserData]);

  const totalCount = users.length + expiredUsers.length;
  const activeCount = users.length;
  const expiredCount = expiredUsers.length;
  const studyingCount = users.filter((user) => Boolean(user.is_study)).length;

  const divisor = Math.max(totalCount, 1);
  const activeRate = totalCount === 0 ? 100 : Math.round((activeCount / divisor) * 100);
  const runningRate = Math.round((studyingCount / divisor) * 100);
  const healthRate =
    totalCount === 0
      ? 100
      : Math.max(20, Math.min(100, Math.round(activeRate * 0.78 + runningRate * 0.22)));

  const statCards = [
    {
      title: "账号规模",
      label: "账号总数",
      value: totalCount,
      delta: totalCount === 0 ? "等待接入" : `${activeCount} 个可用`,
      tone: "blue",
      icon: "las la-users",
    },
    {
      title: "授权状态",
      label: "有效账号",
      value: activeCount,
      delta: `${activeRate}% 在线率`,
      tone: "green",
      icon: "las la-user-check",
    },
    {
      title: "任务调度",
      label: "正在学习",
      value: studyingCount,
      delta: `${runningRate}% 运行中`,
      tone: "indigo",
      icon: "las la-tasks",
    },
    {
      title: "异常处理",
      label: "已失效账号",
      value: expiredCount,
      delta: expiredCount > 0 ? "需重新扫码" : "全部正常",
      tone: expiredCount > 0 ? "warn" : "green",
      icon: "las la-exclamation-circle",
    },
  ];

  const activityItems = [
    {
      label: totalCount === 0 ? "控制台已就绪，等待首次扫码接入账号" : `控制台已同步 ${totalCount} 个学习账号`,
      time: "实时",
      tone: "good",
    },
    {
      label: `${activeCount} 个账号凭证有效，可随时启动学习`,
      time: "凭证",
      tone: activeCount > 0 ? "good" : "muted",
    },
    {
      label: expiredCount > 0 ? `${expiredCount} 个账号登录已过期，需要重新扫码授权` : "暂无登录过期的账号",
      time: "监控",
      tone: expiredCount > 0 ? "warn" : "good",
    },
    {
      label: studyingCount > 0 ? `${studyingCount} 个学习任务正在后台执行` : "当前没有正在运行的学习任务",
      time: "队列",
      tone: studyingCount > 0 ? "info" : "muted",
    },
  ];

  const quickActions = [
    { label: "扫码添加账号", icon: "las la-qrcode", path: "/home/user", show: true },
    { label: "编辑配置文件", icon: "las la-sliders-h", path: "/home/other/config", show: isAdmin },
    { label: "查看实时日志", icon: "las la-file-alt", path: "/home/other/log", show: isAdmin },
    { label: "系统管理台", icon: "las la-tools", path: "/home/other", show: isAdmin },
    { label: "部署与使用说明", icon: "las la-book-open", path: "/home/help", show: true },
  ].filter((item) => item.show);

  return (
    <div className="overview-board">
      <div className="overview-main">
        <section className="overview-stats-grid">
          {statCards.map((card) => (
            <article className="overview-stat-card" key={card.label}>
              <div className="overview-stat-card__head">
                <div>
                  <span>{card.title}</span>
                  <strong>{card.label}</strong>
                </div>
                <div className={`overview-stat-card__icon overview-stat-card__icon--${card.tone}`}>
                  <span className={card.icon} />
                </div>
              </div>
              <div className="overview-stat-card__value">{loading ? "-" : card.value}</div>
              <div className="overview-stat-card__footer">
                <small className={`overview-delta--${card.tone}`}>{card.delta}</small>
                <span className="overview-sparkline" />
              </div>
            </article>
          ))}
        </section>

        <article className="overview-health-card">
          <div className="overview-health-card__header">
            <div>
              <span className="section-kicker">系统状态</span>
              <h3>控制台健康度</h3>
            </div>
            <div className="overview-health-card__meta">
              <span>有效率 {activeRate}%</span>
              <span>运行率 {runningRate}%</span>
              <button
                type="button"
                className="ghost-button ghost-button--compact"
                onClick={() => fetchUserData(true)}
                disabled={refreshing}
              >
                <span className="las la-sync-alt" />
                <span>{refreshing ? "刷新中..." : "刷新数据"}</span>
              </button>
            </div>
          </div>

          <div className="overview-health-card__score">{loading ? "--" : `${healthRate}%`}</div>
          <div className="overview-health-card__track">
            <div className="overview-health-card__value" style={{ width: `${healthRate}%` }} />
          </div>
          <p>
            {expiredCount > 0
              ? `检测到 ${expiredCount} 个账号凭证失效，建议前往「用户管理」重新扫码授权。`
              : "系统运行正常，账号授权与学习调度链路目前处于健康状态。"}
          </p>
        </article>
      </div>

      <aside className="overview-side">
        <article className="overview-side-card">
          <span className="section-kicker">常用入口</span>
          <h3>快捷操作</h3>
          <div className="overview-action-list">
            {quickActions.map((action) => (
              <button
                type="button"
                key={action.path}
                className="overview-action-pill"
                onClick={() => navigate(action.path)}
              >
                <span className={action.icon} />
                <span>{action.label}</span>
              </button>
            ))}
          </div>
        </article>

        <article className="overview-side-card">
          <span className="section-kicker">状态摘要</span>
          <h3>运行动态</h3>
          <div className="overview-activity-list">
            {activityItems.map((item) => (
              <div className="overview-activity-item" key={`${item.label}-${item.time}`}>
                <span className={`overview-activity-item__dot overview-activity-item__dot--${item.tone}`} />
                <span className="overview-activity-item__label">{item.label}</span>
                <small>{item.time}</small>
              </div>
            ))}
          </div>
        </article>
      </aside>
    </div>
  );
}

export default Overview;
