import React, { useCallback, useEffect, useRef, useState } from "react";
import QRCode from "qrcode.react";

import { checkQrCode, getLink, getToken } from "../../utils/api";
import Users from "./User";

type AddUserProps = {
  level?: string;
  navigate?: (path: string) => void;
  location?: {
    pathname: string;
  };
};

const EMPTY_LINK_PLACEHOLDER = "你还未取得登录链接";

function AddUser({ level, navigate }: AddUserProps) {
  const [showPopup, setShowPopup] = useState(false);
  const [qrUrl, setQrUrl] = useState(EMPTY_LINK_PLACEHOLDER);
  const [loadingQr, setLoadingQr] = useState(false);
  const [expired, setExpired] = useState(false);
  const [loginSuccess, setLoginSuccess] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const expireTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);

  const clearTimers = useCallback(() => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
    if (expireTimerRef.current) {
      clearTimeout(expireTimerRef.current);
      expireTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      clearTimers();
    };
  }, [clearTimers]);

  const isMobile = () =>
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(window.navigator.userAgent);

  const isWechat = () => /MicroMessenger/i.test(window.navigator.userAgent);

  const openQrPopup = useCallback(async () => {
    clearTimers();
    setShowPopup(true);
    setQrUrl(EMPTY_LINK_PLACEHOLDER);
    setLoadingQr(true);
    setExpired(false);
    setLoginSuccess(false);

    let data: { url: string; code: string; sign: string };
    try {
      data = await getLink();
    } catch {
      if (mountedRef.current) {
        setLoadingQr(false);
        setExpired(true);
      }
      return;
    }

    if (!mountedRef.current) {
      return;
    }

    setQrUrl(data.url);
    setLoadingQr(false);

    expireTimerRef.current = setTimeout(() => {
      clearTimers();
      if (mountedRef.current) {
        setExpired(true);
      }
    }, 5 * 60 * 1000);

    pollIntervalRef.current = setInterval(async () => {
      try {
        const resp = await checkQrCode(data.code);
        if (resp && resp.success) {
          clearTimers();
          const authCode = resp.data?.split("=")[1];
          const tokenResp = await getToken(authCode, data.sign);
          if (mountedRef.current && tokenResp && tokenResp.success) {
            setLoginSuccess(true);
            setRefreshTick((prev) => prev + 1);
          }
        }
      } catch {
        // 轮询期间忽略单次网络异常，继续等待下次轮询
      }
    }, 1000);
  }, [clearTimers]);

  const hidePopup = useCallback(() => {
    clearTimers();
    setShowPopup(false);
    setLoadingQr(false);
    setExpired(false);
    setLoginSuccess(false);
  }, [clearTimers]);

  const redirectToApp = () => {
    if (isMobile() && qrUrl !== EMPTY_LINK_PLACEHOLDER) {
      const linkEl = document.createElement("a");
      linkEl.href = `dtxuexi://appclient/page/study_feeds?url=${escape(qrUrl)}`;
      linkEl.click();
    }
  };

  return (
    <>
      <section className="page-section">
        <div className="onboarding-banner page-card">
          <div className="onboarding-banner__copy">
            <span className="section-kicker">账号接入</span>
            <h2>扫码接入学习账号</h2>
            <p>
              点击右侧按钮生成授权二维码，使用「学习强国」App 扫码即可完成授权并加入多账号控制台。
              桌面端支持直接扫码，手机浏览器可尝试一键拉起 App（微信内置浏览器除外）。
            </p>
          </div>
          <div className="onboarding-banner__actions">
            <button type="button" className="primary-button" onClick={openQrPopup}>
              <span className="las la-qrcode" />
              <span>扫码添加账号</span>
            </button>
          </div>
        </div>

        {showPopup ? (
          <div id="loginpopup-container" className="xshow" onClick={hidePopup}>
            <div id="loginpopup" className="xshow" onClick={(event) => event.stopPropagation()}>
              <button type="button" className="xclose" onClick={hidePopup} aria-label="关闭二维码弹窗">
                &times;
              </button>

              <div className="qr-modal-head">
                <span className="section-kicker">扫码授权</span>
                <h3>使用学习强国 App 扫码登录</h3>
              </div>

              <div className="xqrcode">
                {loadingQr ? (
                  <svg
                    style={{
                      position: "absolute",
                      left: "50%",
                      top: "50%",
                      transform: "translate(-50%, -50%) matrix(1, 0, 0, 1, 0, 0)",
                    }}
                    preserveAspectRatio="xMidYMid meet"
                    viewBox="0 0 187.3 93.7"
                    height="240px"
                    width="320px"
                  >
                    <path
                      d="M93.9,46.4c9.3,9.5,13.8,17.9,23.5,17.9s17.5-7.8,17.5-17.5s-7.8-17.6-17.5-17.5c-9.7,0.1-13.3,7.2-22.1,17.1 c-8.9,8.8-15.7,17.9-25.4,17.9s-17.5-7.8-17.5-17.5s7.8-17.5,17.5-17.5S86.2,38.6,93.9,46.4z"
                      strokeMiterlimit="10"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      strokeWidth="4"
                      fill="none"
                      id="outline"
                      stroke="#3b82f6"
                    />
                    <path
                      d="M93.9,46.4c9.3,9.5,13.8,17.9,23.5,17.9s17.5-7.8,17.5-17.5s-7.8-17.6-17.5-17.5c-9.7,0.1-13.3,7.2-22.1,17.1 c-8.9,8.8-15.7,17.9-25.4,17.9s-17.5-7.8-17.5-17.5s7.8-17.5,17.5-17.5S86.2,38.6,93.9,46.4z"
                      strokeMiterlimit="10"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      strokeWidth="4"
                      stroke="#3b82f6"
                      fill="none"
                      opacity="0.08"
                      id="outline-bg"
                    />
                  </svg>
                ) : (
                  <QRCode
                    id="qrCode"
                    value={qrUrl}
                    size={240}
                    fgColor="#0f172a"
                    style={{
                      margin: "auto",
                      display: qrUrl === EMPTY_LINK_PLACEHOLDER ? "none" : "block",
                    }}
                  />
                )}

                {expired ? (
                  <div className="xxoverlay">
                    <button type="button" className="refresh-button" onClick={openQrPopup} aria-label="刷新二维码">
                      <span className="las la-sync-alt" />
                    </button>
                    <div className="expiration-text">二维码已过期或获取失败，点击刷新。</div>
                  </div>
                ) : null}

                {loginSuccess ? (
                  <div className="xxoverlay">
                    <button type="button" className="refresh-button" onClick={openQrPopup} aria-label="继续添加账号">
                      <span className="las la-check" />
                    </button>
                    <div className="expiration-text">授权成功！点击图标可继续添加，或关闭弹窗。</div>
                  </div>
                ) : null}
              </div>

              {loadingQr ? <div className="expiration-text">正在生成登录二维码，请稍候...</div> : null}

              {!isMobile() && !loadingQr ? (
                <div className="nomobil">
                  <span>提示：当前为桌面浏览器，请直接使用手机端学习强国 App 扫码授权。</span>
                </div>
              ) : null}

              {isMobile() && !isWechat() && !loadingQr ? (
                <button type="button" onClick={redirectToApp} className="myButton1">
                  点击跳转打开学习强国 App
                </button>
              ) : null}

              {isWechat() && isMobile() && !loadingQr ? (
                <div className="nomobil">
                  <span>提示：检测到微信内置浏览器，请长按或使用另一设备扫码完成授权。</span>
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
      </section>

      <Users
        level={level}
        refreshTick={refreshTick}
        onRequestQrLogin={openQrPopup}
        navigate={navigate}
      />
    </>
  );
}

export default AddUser;
