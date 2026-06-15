import { db, sql } from "@github-rpg/db";

interface UpsertActivityParams {
  userId: string;
  activityDate: string;
  repositoryName: string;
  isOwnRepo: boolean;
  actionType: string;
  count: number;
}

/**
 * 活動レコードを1件 upsert する。
 * (user_id, activity_date, repository_name, action_type) が同じレコードが既にあれば
 * count を更新する。これにより冪等性（同じ同期を2回流しても重複しない）を担保する。
 */
export async function upsertActivity(
  params: UpsertActivityParams
): Promise<void> {
  await db.execute(sql`
    INSERT INTO user_activities (user_id, activity_date, repository_name, is_own_repo, action_type, count)
    VALUES (${params.userId}, ${params.activityDate}, ${params.repositoryName}, ${params.isOwnRepo}, ${params.actionType}, ${params.count})
    ON CONFLICT (user_id, activity_date, repository_name, action_type) DO UPDATE SET
      count = EXCLUDED.count,
      is_own_repo = EXCLUDED.is_own_repo,
      updated_at = NOW()
  `);
}

/**
 * 複数の活動レコードを Drizzle のトランザクション内でまとめて upsert する。
 * 1件ずつ INSERT するより大幅に高速で、かつ原子性を保証する
 * （全件入るか、1件も入らないかのどちらか）。
 */
export async function batchUpsertActivities(
  activities: UpsertActivityParams[]
): Promise<void> {
  // 空配列なら何もしない
  if (activities.length === 0) {
    return;
  }

  // 原子性とパフォーマンスのため Drizzle のトランザクション API を使う
  await db.transaction(async (tx) => {
    for (const activity of activities) {
      await tx.execute(sql`
        INSERT INTO user_activities (user_id, activity_date, repository_name, is_own_repo, action_type, count)
        VALUES (${activity.userId}, ${activity.activityDate}, ${activity.repositoryName}, ${activity.isOwnRepo}, ${activity.actionType}, ${activity.count})
        ON CONFLICT (user_id, activity_date, repository_name, action_type) DO UPDATE SET
          count = EXCLUDED.count,
          is_own_repo = EXCLUDED.is_own_repo,
          updated_at = NOW()
      `);
    }
  });
}

/**
 * ユーザーに同期済みの活動データが1件でも存在するかを判定する。
 * 初回同期が必要かどうかの判断に使う。
 */
export async function hasUserActivities(userId: string): Promise<boolean> {
  const result = await db.execute(sql`
    SELECT EXISTS(
      SELECT 1 FROM user_activities WHERE user_id = ${userId} LIMIT 1
    ) AS has_data
  `);

  const row = result[0] as unknown as { has_data: boolean };
  return row.has_data === true;
}

/**
 * ユーザーの活動サマリー（種別ごとの合計件数）を取得する。
 * action_type ごとに件数を集計し、活動が無い種別は 0 で返す。
 */
export async function getActivitySummary(userId: string): Promise<{
  totalCommits: number;
  totalPRsCreated: number;
  totalPRsMerged: number;
  totalReviews: number;
  totalIssues: number;
}> {
  const result = await db.execute(sql`
    SELECT
      COALESCE(SUM(CASE WHEN action_type = 'commit' THEN count ELSE 0 END), 0) AS total_commits,
      COALESCE(SUM(CASE WHEN action_type = 'pr_created' THEN count ELSE 0 END), 0) AS total_prs_created,
      COALESCE(SUM(CASE WHEN action_type = 'pr_merged' THEN count ELSE 0 END), 0) AS total_prs_merged,
      COALESCE(SUM(CASE WHEN action_type = 'review' THEN count ELSE 0 END), 0) AS total_reviews,
      COALESCE(SUM(CASE WHEN action_type = 'issue' THEN count ELSE 0 END), 0) AS total_issues
    FROM user_activities
    WHERE user_id = ${userId}
      -- 草（貢献グラフ）用の日別合計レコードは集計の二重計上になるため除外する
      AND repository_name != '_daily_total'
  `);

  const row = result[0] as unknown as {
    total_commits: string;
    total_prs_created: string;
    total_prs_merged: string;
    total_reviews: string;
    total_issues: string;
  };

  return {
    totalCommits: Number(row.total_commits),
    totalPRsCreated: Number(row.total_prs_created),
    totalPRsMerged: Number(row.total_prs_merged),
    totalReviews: Number(row.total_reviews),
    totalIssues: Number(row.total_issues),
  };
}

/**
 * ユーザーの全活動を取得する。action_type を渡すとその種別だけに絞り込む。
 */
export async function getUserActivities(
  userId: string,
  actionType?: string
): Promise<
  Array<{
    id: string;
    user_id: string;
    activity_date: string;
    repository_name: string;
    is_own_repo: boolean;
    action_type: string;
    count: number;
    created_at: Date;
    updated_at: Date;
  }>
> {
  // action_type 指定あり: 該当種別のみを新しい日付順で取得
  if (actionType) {
    const result = await db.execute(sql`
      SELECT id, user_id, activity_date, repository_name, is_own_repo, action_type, count, created_at, updated_at
      FROM user_activities
      WHERE user_id = ${userId} AND action_type = ${actionType}
      ORDER BY activity_date DESC
    `);
    return result as unknown as Array<{
      id: string;
      user_id: string;
      activity_date: string;
      repository_name: string;
      is_own_repo: boolean;
      action_type: string;
      count: number;
      created_at: Date;
      updated_at: Date;
    }>;
  }

  // action_type 指定なし: 全種別を新しい日付順で取得
  const result = await db.execute(sql`
    SELECT id, user_id, activity_date, repository_name, is_own_repo, action_type, count, created_at, updated_at
    FROM user_activities
    WHERE user_id = ${userId}
    ORDER BY activity_date DESC
  `);
  return result as unknown as Array<{
    id: string;
    user_id: string;
    activity_date: string;
    repository_name: string;
    is_own_repo: boolean;
    action_type: string;
    count: number;
    created_at: Date;
    updated_at: Date;
  }>;
}

/**
 * コントリビューションカレンダー用の日次合計データ（全年分）を取得する。
 * GitHub の contributionCalendar から保存した _daily_total レコードを参照する。
 * アカウント作成年〜現在年の全日次データを { date, count } の配列で日付の昇順に返す。
 * フロント側で年ごとにフィルタして「1月〜12月のフル表示＋年切替」を行う。
 */
export async function getContributionCalendar(
  userId: string
): Promise<Array<{ date: string; count: number }>> {
  const result = await db.execute(sql`
    SELECT activity_date AS date, count
    FROM user_activities
    WHERE user_id = ${userId}
      AND repository_name = '_daily_total'
      AND action_type = 'commit'
    ORDER BY activity_date ASC
  `);

  return (result as unknown as Array<{ date: string; count: number }>).map(
    (row) => ({
      date: typeof row.date === "string" ? row.date : String(row.date),
      count: Number(row.count),
    })
  );
}

/**
 * 草グラフの年セレクター用に、選択可能な年のリストを取得する。
 * _daily_total の日付範囲（最古〜最新）から、その間の全年を降順（新しい年が先頭）で返す。
 * データが無いユーザーには現在の年だけを返す（空セレクターにならないようにする）。
 */
export async function getContributionYears(
  userId: string
): Promise<number[]> {
  // 保存済み日次データの最小・最大の年を1クエリで取得する
  const result = await db.execute(sql`
    SELECT
      EXTRACT(YEAR FROM MIN(activity_date))::int AS min_year,
      EXTRACT(YEAR FROM MAX(activity_date))::int AS max_year
    FROM user_activities
    WHERE user_id = ${userId}
      AND repository_name = '_daily_total'
      AND action_type = 'commit'
  `);

  const rows = result as unknown as Array<{
    min_year: number | null;
    max_year: number | null;
  }>;
  const minYear = rows[0]?.min_year;
  const maxYear = rows[0]?.max_year;

  // データが無ければ現在の年だけを返す
  if (minYear == null || maxYear == null) {
    return [new Date().getUTCFullYear()];
  }

  // 最古年〜最新年を降順（新しい年が先頭）で並べる
  const years: number[] = [];
  for (let year = maxYear; year >= minYear; year--) {
    years.push(year);
  }
  return years;
}

/**
 * ユーザーの現在の連続コントリビューション日数（ストリーク）を取得する。
 * 今日はまだ完了していない可能性があるため、今日に活動があれば今日から、
 * 無ければ昨日から、過去に向かって連続日数を数える。
 */
export async function getStreakDays(userId: string): Promise<number> {
  // 活動のあった日次合計を日付の降順で全件取得
  const result = await db.execute(sql`
    SELECT activity_date AS date
    FROM user_activities
    WHERE user_id = ${userId}
      AND repository_name = '_daily_total'
      AND action_type = 'commit'
      AND count > 0
    ORDER BY activity_date DESC
  `);

  const rows = result as unknown as Array<{ date: string }>;
  if (rows.length === 0) return 0;

  // 活動のあった日付の集合を作る
  const activeDates = new Set(
    rows.map((r) => {
      const d = typeof r.date === "string" ? r.date : String(r.date);
      // "YYYY-MM-DDT..." 形式で来る日付にも対応して日付部分だけ取り出す
      return d.split("T")[0];
    })
  );

  // 今日を起点に過去へ向かって連続日数を数える
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let streak = 0;
  let current = new Date(today);

  // 今日に活動が無ければ昨日を起点にする
  const todayStr = current.toISOString().split("T")[0];
  if (!activeDates.has(todayStr)) {
    current.setDate(current.getDate() - 1);
  }

  // 活動のある日が続く限り1日ずつ遡ってカウントする
  while (true) {
    const dateStr = current.toISOString().split("T")[0];
    if (activeDates.has(dateStr)) {
      streak++;
      current.setDate(current.getDate() - 1);
    } else {
      break;
    }
  }

  return streak;
}

/**
 * user_events に保存する1イベント分のパラメータ。
 * GitHub Events API から取得・整形した「最近の活動」を表す。
 */
interface UpsertUserEventParams {
  userId: string;
  githubEventId: string;
  actionType: string;
  repositoryName: string;
  title: string;
  exp: number;
  occurredAt: string;
}

/**
 * 最近の活動イベント（user_events）を複数件まとめて UPSERT する。
 * github_event_id を一意キーとして冪等に upsert するため、
 * 同じイベントを2回同期しても重複しない。
 * 原子性とパフォーマンスのためトランザクション内で実行する。
 */
export async function batchUpsertUserEvents(
  events: UpsertUserEventParams[]
): Promise<void> {
  // 空配列なら何もしない
  if (events.length === 0) {
    return;
  }

  // 原子性のため Drizzle のトランザクション内で1件ずつ upsert する
  await db.transaction(async (tx) => {
    for (const event of events) {
      await tx.execute(sql`
        INSERT INTO user_events (user_id, github_event_id, action_type, repository_name, title, exp, occurred_at)
        VALUES (${event.userId}, ${event.githubEventId}, ${event.actionType}, ${event.repositoryName}, ${event.title}, ${event.exp}, ${event.occurredAt})
        ON CONFLICT (github_event_id) DO UPDATE SET
          action_type = EXCLUDED.action_type,
          repository_name = EXCLUDED.repository_name,
          title = EXCLUDED.title,
          exp = EXCLUDED.exp,
          occurred_at = EXCLUDED.occurred_at
      `);
    }
  });
}

/**
 * ユーザーの最近の活動イベントを occurred_at の降順で上位 limit 件取得する。
 * ダッシュボードの「最近の活動」表示に使う。
 */
export async function getRecentActivities(
  userId: string,
  limit = 15
): Promise<
  Array<{
    github_event_id: string;
    action_type: string;
    repository_name: string;
    title: string;
    exp: number;
    occurred_at: Date;
  }>
> {
  const result = await db.execute(sql`
    SELECT github_event_id, action_type, repository_name, title, exp, occurred_at
    FROM user_events
    WHERE user_id = ${userId}
    ORDER BY occurred_at DESC
    LIMIT ${limit}
  `);

  return result as unknown as Array<{
    github_event_id: string;
    action_type: string;
    repository_name: string;
    title: string;
    exp: number;
    occurred_at: Date;
  }>;
}

/**
 * ユーザーの活動をリポジトリ単位で集計して取得する（OSS判定に利用）。
 * リポジトリごとに合計件数と、含まれる action_type の一覧を返す。
 */
export async function getActivitiesByRepository(
  userId: string
): Promise<
  Array<{
    repository_name: string;
    is_own_repo: boolean;
    total_count: number;
    action_types: string;
  }>
> {
  const result = await db.execute(sql`
    SELECT
      repository_name,
      is_own_repo,
      SUM(count) AS total_count,
      STRING_AGG(DISTINCT action_type, ',') AS action_types
    FROM user_activities
    WHERE user_id = ${userId}
      -- 草用の日別合計レコードは実リポジトリではないため除外する
      AND repository_name != '_daily_total'
    GROUP BY repository_name, is_own_repo
    ORDER BY total_count DESC
  `);

  return result as unknown as Array<{
    repository_name: string;
    is_own_repo: boolean;
    total_count: number;
    action_types: string;
  }>;
}
