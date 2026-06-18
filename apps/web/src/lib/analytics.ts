// Google Analytics (GA4) の薄いラッパー。
// 計測IDは環境変数 VITE_GA_ID で渡す（本番のみ設定する想定）。
// 未設定の場合（ローカル開発など）は全て no-op になり、スクリプトも読み込まない。
// SPA のため自動ページビューは無効化し、ルート変更時に手動で送信する。

const GA_ID = import.meta.env.VITE_GA_ID as string | undefined;

declare global {
  interface Window {
    dataLayer: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

// 計測が有効か（IDが設定されているか）
export function isAnalyticsEnabled(): boolean {
  return Boolean(GA_ID);
}

// gtag.js を読み込み、初期化する。自動ページビューは送らない設定にする
export function initAnalytics(): void {
  if (!GA_ID || typeof window === "undefined") return;

  // gtag 本体スクリプトを読み込む
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.appendChild(script);

  // gtag の作法に従い dataLayer へ引数を積む
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer.push(arguments);
  };
  window.gtag("js", new Date());
  // SPA なのでページビューは手動送信（send_page_view: false）
  window.gtag("config", GA_ID, { send_page_view: false });
}

// ページビューを送る（ルート変更ごとに呼ぶ）
export function trackPageview(path: string): void {
  if (!GA_ID || !window.gtag) return;
  window.gtag("event", "page_view", {
    page_path: path,
    page_location: window.location.href,
    page_title: document.title,
  });
}

// 任意のカスタムイベントを送る（例: login / sync / share）
export function trackEvent(
  name: string,
  params?: Record<string, unknown>,
): void {
  if (!GA_ID || !window.gtag) return;
  window.gtag("event", name, params ?? {});
}
