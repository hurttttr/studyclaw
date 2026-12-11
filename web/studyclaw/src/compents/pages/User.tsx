import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Dialog, Toast } from "antd-mobile";

import { deleteUser, getExpiredUsers, getScore, getUsers, stopStudy, study } from "../../utils/api";

type ScoreSnapshot = {
  nick: string;
  totalScore: number;
  todayScore: number;
  articleScore: string;
  articlePercentage: string;
  videoScore: string;
  videoPercentage: string;
  dailyScore: string;
  dailyPercentage: string;
};

export type UserRecord = {
  nick: string;
  uid: string;
  token: string;
  login_time: number;
  is_study: boolean;
};

type UsersProps = {
  level?: string;
  refreshTick?: number;
  onRequestQrLogin?: () => void;
  navigate?: (path: string) => void;
};

const emptyScore: ScoreSnapshot = {
  nick: "",
  totalScore: 0,
  todayScore: 0,
  articleScore: "0/0",
  articlePercentage: "0%",
  videoScore: "0/0",
  videoPercentage: "0%",
  dailyScore: "0/0",
  dailyPercentage: "0%",
};

const formatTimestamp = (value: number) => {
  const date = new Date(value * 1000);
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  const hour = `${date.getHours()}`.padStart(2, "0");
  const minute = `${date.getMinutes()}`.padStart(2, "0");
  const second = `${date.getSeconds()}`.padStart(2, "0");
  return `${year}年${month}月${day}日 ${hour}:${minute}:${second}`;
};

const getOnlineDuration = (value: number) => {
  const diff = Math.max(Date.now() - value * 1000, 0);
  const day = 1000 * 60 * 60 * 24;
  const hour = 1000 * 60 * 60;
  const minute = 1000 * 60;
  const days = Math.floor(diff / day);

  if (days > 0) {
    return `${days} 天`;
  }
  const hours = Math.floor(diff / hour);
  if (hours > 0) {
    return `${hours} 小时`;
  }
  return `${Math.max(Math.floor(diff / minute), 1)} 分钟`;
};

const convertToPercentage = (current: number, total: number) => {
  if (total <= 0) {
    return "0%";
  }
  return `${Math.round((current / total) * 100)}%`;
};

const parseScorePayload = (payload: string, nick = ""): ScoreSnapshot => {
  const safePayload = typeof payload === "string" ? payload : "";
  const totalScoreMatch = safePayload.match(/(?:當前學習總積分|当前学习总积分)[:：](\d+)/);
  const todayScoreMatch = safePayload.match(/今日得分[:：](\d+)/);
  const articleScoreMatch = safePayload.match(/(?:文章學習|文章学习)[:：](\d+)\/(\d+)/);
  const videoScoreMatch = safePayload.match(/(?:視頻學習|视频学习)[:：](\d+)\/(\d+)/);
  const dailyScoreMatch = safePayload.match(/(?:每日答題|每日答题)[:：](\d+)\/(\d+)/);

  const articleCurrent = articleScoreMatch ? parseInt(articleScoreMatch[1], 10) : 0;
  const articleMax = articleScoreMatch ? parseInt(articleScoreMatch[2], 10) : 0;
  const videoCurrent = videoScoreMatch ? parseInt(videoScoreMatch[1], 10) : 0;
  const videoMax = videoScoreMatch ? parseInt(videoScoreMatch[2], 10) : 0;
  const dailyCurrent = dailyScoreMatch ? parseInt(dailyScoreMatch[1], 10) : 0;
  const dailyMax = dailyScoreMatch ? parseInt(dailyScoreMatch[2], 10) : 0;

  return {
    nick,
    totalScore: totalScoreMatch ? parseInt(totalScoreMatch[1], 10) : 0,
    todayScore: todayScoreMatch ? parseInt(todayScoreMatch[1], 10) : 0,
    articleScore: `${articleCurrent}/${articleMax}`,
    articlePercentage: convertToPercentage(articleCurrent, articleMax),
    videoScore: `${videoCurrent}/${videoMax}`,
    videoPercentage: convertToPercentage(videoCurrent, videoMax),
    dailyScore: `${dailyCurrent}/${dailyMax}`,
    dailyPercentage: convertToPercentage(dailyCurrent, dailyMax),
  };
};

const getStatusMeta = (isExpired: boolean, isStudy: boolean) => {
  if (isExpired) {
    return {
      badge: "已过期",
      badgeClassName: "user-status-badge user-status-badge--expired",
      chipClassName: "user-chip user-chip--expired",
      chipLabel: "等待重新接入",
      description: "Cookie 凭证已失效，需要重新扫码授权后才能恢复学习任务。",
    };
  }
  if (isStudy) {
    return {
      badge: "运行中",
      badgeClassName: "user-status-badge user-status-badge--running",
      chipClassName: "user-chip user-chip--running",
      chipLabel: "任务进行中",
      description: "文章、音视频与答题进度会随任务推进实时刷新。",
    };
  }
  return {
    badge: "待机中",
    badgeClassName: "user-status-badge user-status-badge--idle",
    chipClassName: "user-chip user-chip--idle",
    chipLabel: "准备就绪",
    description: "可以直接启动学习，或点击积分详情查看当前得分情况。",
  };
};

function Users({ level: propLevel, refreshTick = 0, onRequestQrLogin, navigate: propNavigate }: UsersProps) {
  const routerNavigate = useNavigate();
  const navigate = propNavigate || routerNavigate;
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [expiredUsers, setExpiredUsers] = useState<UserRecord[]>([]);
  const [scoreSnapshots, setScoreSnapshots] = useState<Record<string, ScoreSnapshot>>({});
  const [selectedScore, setSelectedScore] = useState<ScoreSnapshot | null>(null);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingScore, setLoadingScore] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("全部");
  const [sortBy, setSortBy] = useState("login_desc");

  const level = propLevel || sessionStorage.getItem("level") || "2";
  const isAdmin = level === "1";

  const fetchScoreSnapshot = useCallback(async (token: string, nick = ""): Promise<ScoreSnapshot> => {
    try {
      const resp = await getScore(token);
      return parseScorePayload(resp.data, nick);
    } catch {
      return { ...emptyScore, nick };
    }
  }, []);

  const fetchUserData = useCallback(async () => {
    setLoadingList(true);
    try {
      const [usersResp, expiredResp] = await Promise.all([getUsers(), getExpiredUsers()]);
      const activeList: UserRecord[] = Array.isArray(usersResp?.data) ? usersResp.data : [];
      const expiredList: UserRecord[] = Array.isArray(expiredResp?.data) ? expiredResp.data : [];
      const combined = [...activeList, ...expiredList];

      const scoreEntries = await Promise.all(
        combined.map(async (user) => [user.token, await fetchScoreSnapshot(user.token, user.nick)] as const),
      );

      const snapshots = scoreEntries.reduce((acc, [token, score]) => {
        acc[token] = score;
        return acc;
      }, {} as Record<string, ScoreSnapshot>);

      setUsers(activeList);
      setExpiredUsers(expiredList);
      setScoreSnapshots(snapshots);
    } catch {
      Toast.show("加载用户数据失败，请刷新页面重试");
    } finally {
      setLoadingList(false);
    }
  }, [fetchScoreSnapshot]);

  useEffect(() => {
    fetchUserData();
  }, [fetchUserData, refreshTick]);

  useEffect(() => {
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedScore(null);
      }
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, []);

  const openScore = async (token: string, nick: string) => {
    setLoadingScore(true);
    const snapshot = await fetchScoreSnapshot(token, nick);
    setSelectedScore(snapshot);
    setLoadingScore(false);
  };

  const toggleStudy = async (uid: string, isStudy: boolean, isExpired: boolean) => {
    if (isExpired) {
      if (onRequestQrLogin) {
        onRequestQrLogin();
      } else {
        Toast.show("该账号已失效，请先重新扫码接入");
      }
      return;
    }

    try {
      if (isStudy) {
        await stopStudy(uid);
        Toast.show("已停止学习");
      } else {
        await study(uid);
        Toast.show("开始学习成功");
      }
      await fetchUserData();
    } catch {
      Toast.show(isStudy ? "停止学习失败，请稍后重试" : "开始学习失败，请稍后重试");
    }
  };

  const deleteUserRecord = (uid: string, nick: string) => {
    Dialog.confirm({
      confirmText: "确认删除",
      cancelText: "取消",
      content: `确定要删除用户「${nick}」吗？`,
      onConfirm: async () => {
        try {
          const resp = await deleteUser(uid);
          if (!resp || !resp.success) {
            Dialog.alert({ content: (resp && resp.error) || "删除失败" });
            return;
          }
          Toast.show("已删除用户");
          await fetchUserData();
        } catch {
          Dialog.alert({ content: "删除失败，请稍后重试" });
        }
      },
    });
  };

  const matchesFilter = useCallback(
    (user: UserRecord, isExpired: boolean) => {
      if (filterType === "全部") return true;
      if (filterType === "学习中") return !isExpired && user.is_study;
      if (filterType === "待机中") return !isExpired && !user.is_study;
      if (filterType === "已失效") return isExpired;
      return true;
    },
    [filterType],
  );

  const filterAndSort = useCallback(
    (list: UserRecord[], isExpired: boolean) => {
      const normalizedSearch = searchTerm.trim().toLowerCase();
      return [...list]
        .filter((user) => {
          const matchesSearch =
            normalizedSearch === "" ||
            user.nick.toLowerCase().includes(normalizedSearch) ||
            user.uid.toLowerCase().includes(normalizedSearch);
          return matchesSearch && matchesFilter(user, isExpired);
        })
        .sort((left, right) => {
          switch (sortBy) {
            case "nick_asc":
              return left.nick.localeCompare(right.nick, "zh-Hans-CN");
            case "today_desc":
              return (scoreSnapshots[right.token]?.todayScore || 0) - (scoreSnapshots[left.token]?.todayScore || 0);
            case "total_desc":
              return (scoreSnapshots[right.token]?.totalScore || 0) - (scoreSnapshots[left.token]?.totalScore || 0);
            case "login_asc":
              return left.login_time - right.login_time;
            case "login_desc":
            default:
              return right.login_time - left.login_time;
          }
        });
    },
    [matchesFilter, scoreSnapshots, searchTerm, sortBy],
  );

  const visibleUsers = useMemo(() => filterAndSort(users, false), [filterAndSort, users]);
  const visibleExpiredUsers = useMemo(() => filterAndSort(expiredUsers, true), [expiredUsers, filterAndSort]);

  const summary = {
    totalUsers: users.length + expiredUsers.length,
    activeUsers: users.length,
    studyingUsers: users.filter((u) => u.is_study).length,
    inactiveUsers: expiredUsers.length,
  };

  const toggleSummaryFilter = (nextFilter: string) => {
    setFilterType((current) => (current === nextFilter ? "全部" : nextFilter));
  };

  const renderUserCard = (user: UserRecord, isExpired: boolean) => {
    const score = scoreSnapshots[user.token] || { ...emptyScore, nick: user.nick };
    const lastCharacter = user.nick ? user.nick[user.nick.length - 1] : "?";
    const statusMeta = getStatusMeta(isExpired, user.is_study);

    const metaItems = [
      { key: "login", label: "登录时间", value: formatTimestamp(user.login_time), icon: "las la-clock" },
      { key: "duration", label: "在线时长", value: getOnlineDuration(user.login_time), icon: "las la-history" },
      { key: "today", label: "今日得分", value: `${score.todayScore}`, icon: "las la-trophy" },
      { key: "total", label: "总积分", value: `${score.totalScore}`, icon: "las la-calculator" },
    ];

    const progressItems = [
      { key: "article", label: "文章", scoreText: score.articleScore, percentage: score.articlePercentage, className: "" },
      { key: "video", label: "视频", scoreText: score.videoScore, percentage: score.videoPercentage, className: " mini-progress__value--accent" },
      { key: "daily", label: "答题", scoreText: score.dailyScore, percentage: score.dailyPercentage, className: " mini-progress__value--daily" },
    ];

    return (
      <article key={user.uid} className={`user-card${isExpired ? " user-card--expired" : ""}`}>
        <div className="user-card__header">
          <div className="user-card__identity">
            <span className={`user-card__avatar${isExpired ? " user-card__avatar--expired" : ""}`}>
              {lastCharacter}
              <small className={`user-card__presence${isExpired ? " user-card__presence--expired" : ""}`} />
            </span>
            <div className="user-card__identity-copy">
              <div className="user-card__title-row">
                <h3>{user.nick}</h3>
                <span className={statusMeta.badgeClassName}>{statusMeta.badge}</span>
              </div>
              <p>UID {user.uid}</p>
            </div>
          </div>
          <button
            type="button"
            className="user-card__score-link"
            onClick={() => openScore(user.token, user.nick)}
          >
            积分详情
          </button>
        </div>

        <div className="user-card__meta">
          {metaItems.map((item) => (
            <div key={item.key} className="user-card__meta-item">
              <span className={`user-card__meta-icon ${item.icon}`} />
              <div>
                <span>{item.label}</span>
                <strong>{item.value}</strong>
              </div>
            </div>
          ))}
        </div>

        <div className="user-card__progress">
          <div className="user-card__progress-intro">
            <span className={statusMeta.chipClassName}>{statusMeta.chipLabel}</span>
            <p>{statusMeta.description}</p>
          </div>

          {progressItems.map((item) => (
            <div className="mini-progress" key={item.key}>
              <div className="mini-progress__head">
                <div>
                  <strong>{item.label}</strong>
                  <small>{item.scoreText}</small>
                </div>
                <span>{item.percentage}</span>
              </div>
              <div className="mini-progress__track">
                <div className={`mini-progress__value${item.className}`} style={{ width: item.percentage }} />
              </div>
            </div>
          ))}
        </div>

        <div className="user-card__actions">
          <button
            type="button"
            className={`user-action ${isExpired ? "user-action--secondary" : "user-action--primary"}`}
            onClick={() => toggleStudy(user.uid, user.is_study, isExpired)}
          >
            {isExpired ? "重新扫码" : user.is_study ? "停止学习" : "开始学习"}
          </button>

          {isAdmin ? (
            <button
              type="button"
              className="user-action user-action--secondary"
              onClick={() => navigate("/home/other/log")}
            >
              日志
            </button>
          ) : (
            <button
              type="button"
              className="user-action user-action--secondary"
              onClick={() => openScore(user.token, user.nick)}
            >
              详情
            </button>
          )}

          {isAdmin ? (
            <button
              type="button"
              className="user-action user-action--danger"
              onClick={() => deleteUserRecord(user.uid, user.nick)}
            >
              删除用户
            </button>
          ) : (
            <button
              type="button"
              className="user-action user-action--ghost"
              onClick={() => fetchUserData()}
            >
              刷新状态
            </button>
          )}
        </div>
      </article>
    );
  };

  return (
    <section className="page-section">
      <div className="section-heading section-heading--split">
        <div>
          <span className="section-kicker">账号矩阵</span>
          <h2>多账号控制台</h2>
          <p>支持状态筛选、排序与搜索，点击统计卡片可快速切换对应状态视图。</p>
        </div>
        <div className="section-actions">
          <button
            type="button"
            className="ghost-button"
            onClick={fetchUserData}
            disabled={loadingList}
          >
            <span className="las la-sync-alt" />
            <span>{loadingList ? "刷新中..." : "刷新列表"}</span>
          </button>
        </div>
      </div>

      <div className="summary-grid">
        <button
          type="button"
          className={`summary-card summary-card--interactive${filterType === "全部" ? " is-selected" : ""}`}
          onClick={() => setFilterType("全部")}
        >
          <span className="summary-card__label">账号总数</span>
          <strong>{summary.totalUsers}</strong>
          <p>当前已记录的所有学习账号。</p>
        </button>

        <button
          type="button"
          className={`summary-card summary-card--interactive${filterType === "待机中" ? " is-selected" : ""}`}
          onClick={() => toggleSummaryFilter("待机中")}
        >
          <span className="summary-card__label">有效账号</span>
          <strong>{summary.activeUsers}</strong>
          <p>当前 Cookie 凭证处于有效状态。</p>
        </button>

        <button
          type="button"
          className={`summary-card summary-card--interactive${filterType === "学习中" ? " is-selected" : ""}`}
          onClick={() => toggleSummaryFilter("学习中")}
        >
          <span className="summary-card__label">正在学习</span>
          <strong>{summary.studyingUsers}</strong>
          <p>正在执行文章或音视频学习任务。</p>
        </button>

        <button
          type="button"
          className={`summary-card summary-card--interactive${filterType === "已失效" ? " is-selected" : ""}`}
          onClick={() => toggleSummaryFilter("已失效")}
        >
          <span className="summary-card__label">已失效</span>
          <strong>{summary.inactiveUsers}</strong>
          <p>凭证已过期，需重新扫码接入。</p>
        </button>
      </div>

      <div className="page-card user-panel">
        <div className="user-toolbar">
          <select
            value={filterType}
            onChange={(event) => setFilterType(event.target.value)}
            className="toolbar-select"
            aria-label="按状态筛选"
          >
            <option value="全部">全部状态</option>
            <option value="学习中">学习中</option>
            <option value="待机中">待机中</option>
            <option value="已失效">已失效</option>
          </select>

          <select
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value)}
            className="toolbar-select"
            aria-label="排序方式"
          >
            <option value="login_desc">按最近登录</option>
            <option value="login_asc">按最早登录</option>
            <option value="nick_asc">按用户名</option>
            <option value="today_desc">按今日得分</option>
            <option value="total_desc">按总积分</option>
          </select>

          <div className="toolbar-search">
            <input
              type="text"
              placeholder="搜索用户名或 UID"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              className="toolbar-input"
            />
          </div>

          {filterType !== "全部" || searchTerm.trim() !== "" ? (
            <button
              type="button"
              className="ghost-button ghost-button--compact"
              onClick={() => {
                setFilterType("全部");
                setSearchTerm("");
              }}
            >
              重置筛选
            </button>
          ) : null}
        </div>

        <div className="user-section-block">
          <div className="user-section-block__head">
            <h3>有效账号</h3>
            <span>{visibleUsers.length} 个</span>
          </div>
          {visibleUsers.length ? (
            <div className="user-card-grid">{visibleUsers.map((user) => renderUserCard(user, false))}</div>
          ) : (
            <div className="user-empty">当前筛选条件下没有有效账号。</div>
          )}
        </div>

        <div className="user-section-block">
          <div className="user-section-block__head">
            <h3>失效账号</h3>
            <span>{visibleExpiredUsers.length} 个</span>
          </div>
          {visibleExpiredUsers.length ? (
            <div className="user-card-grid">{visibleExpiredUsers.map((user) => renderUserCard(user, true))}</div>
          ) : (
            <div className="user-empty">当前没有失效账号。</div>
          )}
        </div>
      </div>

      {selectedScore ? (
        <div className="modal-shell" onClick={() => setSelectedScore(null)}>
          <div className="score-modal" onClick={(event) => event.stopPropagation()}>
            <button
              type="button"
              className="modal-close"
              onClick={() => setSelectedScore(null)}
              aria-label="关闭积分详情"
            >
              ×
            </button>
            <span className="section-kicker">积分详情</span>
            <h3>{selectedScore.nick}</h3>

            <div className="score-modal__headline">
              <article>
                <span>当前总积分</span>
                <strong>{selectedScore.totalScore}</strong>
              </article>
              <article>
                <span>今日得分</span>
                <strong>{selectedScore.todayScore}</strong>
              </article>
            </div>

            <div className="score-progress-list">
              <div className="score-progress-card">
                <div className="score-progress-card__head">
                  <strong>文章学习</strong>
                  <span>{selectedScore.articleScore}</span>
                </div>
                <div className="score-progress-card__track">
                  <div className="score-progress-card__value" style={{ width: selectedScore.articlePercentage }} />
                </div>
                <small>{selectedScore.articlePercentage}</small>
              </div>

              <div className="score-progress-card">
                <div className="score-progress-card__head">
                  <strong>视频学习</strong>
                  <span>{selectedScore.videoScore}</span>
                </div>
                <div className="score-progress-card__track">
                  <div
                    className="score-progress-card__value score-progress-card__value--accent"
                    style={{ width: selectedScore.videoPercentage }}
                  />
                </div>
                <small>{selectedScore.videoPercentage}</small>
              </div>

              <div className="score-progress-card">
                <div className="score-progress-card__head">
                  <strong>每日答题</strong>
                  <span>{selectedScore.dailyScore}</span>
                </div>
                <div className="score-progress-card__track">
                  <div
                    className="score-progress-card__value score-progress-card__value--daily"
                    style={{ width: selectedScore.dailyPercentage }}
                  />
                </div>
                <small>{selectedScore.dailyPercentage}</small>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {loadingScore ? <div className="user-loading-tip">正在加载积分详情...</div> : null}
    </section>
  );
}

export default Users;
