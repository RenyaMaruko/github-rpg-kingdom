/**
 * 村の住人 Repository 層
 *
 * DB アクセスのみを担当する。Drizzle ORM の db.execute(sql`...`) で生 SQL を書く。
 * 住人 = 村の持ち主が関わったリポジトリの collaborator（協働メンバー）。
 */

import { db, sql } from "@github-rpg/db";

// village_members テーブルの1行。
export interface VillageMemberRow {
  id: string;
  user_id: string;
  login: string;
  avatar_url: string;
  created_at: Date;
}

// UPSERT 用の住人1人分の入力。
export interface VillageMemberInput {
  login: string;
  avatarUrl: string;
}

/**
 * ユーザーIDから村の住人一覧を取得する。
 * login の昇順（大文字小文字を無視）で並べて返す。並びの先頭調整は Service 層で行う。
 */
export async function findVillageMembersByUserId(
  userId: string
): Promise<VillageMemberRow[]> {
  const result = await db.execute(sql`
    SELECT id, user_id, login, avatar_url, created_at
    FROM village_members
    WHERE user_id = ${userId}
    ORDER BY LOWER(login) ASC
  `);

  return result as unknown as VillageMemberRow[];
}

/**
 * 村の住人をまとめて冪等 UPSERT する。
 *
 * (user_id, login) のユニーク制約を使い、既存の住人は avatar_url を更新、
 * 新規の住人は挿入する。これにより同期を何度実行しても重複しない。
 *
 * 1人ずつ INSERT ... ON CONFLICT で処理する（件数は最大でも100人規模で十分軽い）。
 */
export async function upsertVillageMembers(
  userId: string,
  members: VillageMemberInput[]
): Promise<void> {
  // 住人が居なければ何もしない
  if (members.length === 0) {
    return;
  }

  // 同一 login の重複入力を念のため除去する（小文字キーでユニーク化）
  const unique = new Map<string, VillageMemberInput>();
  for (const m of members) {
    if (m.login) {
      unique.set(m.login.toLowerCase(), m);
    }
  }

  // 1人ずつ UPSERT する。avatar_url が空でない場合のみ既存値を更新する
  for (const member of unique.values()) {
    await db.execute(sql`
      INSERT INTO village_members (user_id, login, avatar_url)
      VALUES (${userId}, ${member.login}, ${member.avatarUrl})
      ON CONFLICT (user_id, login) DO UPDATE SET
        avatar_url = CASE
          WHEN EXCLUDED.avatar_url <> '' THEN EXCLUDED.avatar_url
          ELSE village_members.avatar_url
        END
    `);
  }
}
