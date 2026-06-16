import {
  createRouter,
  createRootRoute,
  createRoute,
  redirect,
  Outlet,
} from "@tanstack/react-router";
import { isAuthenticated } from "../lib/auth";
import { LandingPage } from "../features/landing";
import { LoginPage } from "../features/auth/pages/LoginPage";
import { AuthCallbackPage } from "../features/auth/pages/AuthCallbackPage";
import { DashboardPage } from "../features/dashboard/pages/DashboardPage";
import { VillagePage, VillageMembersPage } from "../features/village";
import { RankingPage } from "../features/ranking";

// アプリ全体のルート。子ルートを <Outlet /> で描画するだけの入れ物
const rootRoute = createRootRoute({
  component: () => <Outlet />,
});

/**
 * インデックスルート（"/"）。
 * - ログイン済みのユーザーは /dashboard へリダイレクトする
 * - 未ログインのユーザーにはランディングページを表示する
 */
const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  beforeLoad: () => {
    if (isAuthenticated()) {
      throw redirect({ to: "/dashboard" });
    }
  },
  component: LandingPage,
});

// ログインページ（"/login"）。ログイン済みなら /dashboard へ飛ばす
const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/login",
  beforeLoad: () => {
    if (isAuthenticated()) {
      throw redirect({ to: "/dashboard" });
    }
  },
  component: LoginPage,
});

// OAuth コールバックページ（"/auth/callback"）。トークン受け取り用
const authCallbackRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/auth/callback",
  component: AuthCallbackPage,
});

// ダッシュボード（"/dashboard"）。未ログインならトップへ追い返す
const dashboardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/dashboard",
  beforeLoad: () => {
    if (!isAuthenticated()) {
      throw redirect({ to: "/" });
    }
  },
  component: DashboardPage,
});

// 村の様子（"/village"）。未ログインならログイン画面へ追い返す
const villageRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/village",
  beforeLoad: () => {
    if (!isAuthenticated()) {
      throw redirect({ to: "/login" });
    }
  },
  component: VillagePage,
});

// 村の住人一覧（"/village/members"）。未ログインならログイン画面へ追い返す
const villageMembersRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/village/members",
  beforeLoad: () => {
    if (!isAuthenticated()) {
      throw redirect({ to: "/login" });
    }
  },
  component: VillageMembersPage,
});

// ランキング（"/ranking"）。未ログインならログイン画面へ追い返す
const rankingRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/ranking",
  beforeLoad: () => {
    if (!isAuthenticated()) {
      throw redirect({ to: "/login" });
    }
  },
  component: RankingPage,
});

// 全ルートをルートツリーにまとめる
const routeTree = rootRoute.addChildren([
  indexRoute,
  loginRoute,
  authCallbackRoute,
  dashboardRoute,
  villageRoute,
  villageMembersRoute,
  rankingRoute,
]);

// ルーター本体を生成してエクスポート
export const router = createRouter({ routeTree });

// TanStack Router に型情報を登録（補完・型安全のため）
declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
