import React from "react";
import ReactDOM from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { queryClient } from "./lib/query-client";
import { router } from "./app/router";
import { initAnalytics, trackPageview } from "./lib/analytics";
import "./index.css";

// Google Analytics を初期化（VITE_GA_ID 未設定なら no-op）し、初回ページビューを送る
initAnalytics();
trackPageview(window.location.pathname);
// ルート遷移が確定するたびにページビューを送る（SPA のため手動送信）
router.subscribe("onResolved", () => {
  trackPageview(router.state.location.pathname);
});

// アプリのエントリポイント。React Query と Router のプロバイダで全体をラップして描画する
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </React.StrictMode>
);
