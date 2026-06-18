import { useEffect } from "react";
import type { Character, ActivitySummary, JobType } from "@github-rpg/shared";
import { JOB_DISPLAY_NAMES_JA, EXP_TABLE } from "@github-rpg/shared";
import { getLevelProgress } from "../utils/exp";

interface CharacterDetailModalProps {
  character: Character;
  /** GitHub活動の実数。取得前は null（内訳セクションは代替表示にする）。 */
  summary: ActivitySummary | null;
  onClose: () => void;
}

// 職業ごとの説明文と、その職業に判定される条件（種明かし用）
const JOB_INFO: Record<JobType, { description: string; rule: string }> = {
  warrior: {
    description: "ひたすら手を動かしてコードを書くタイプ。",
    rule: "コミットが全活動の60%超で「戦士」になります。",
  },
  sage: {
    description: "コードを読み、レビューで品質を支えるタイプ。",
    rule: "レビューが全活動の30%超で「賢者」になります。",
  },
  hero: {
    description: "他者のリポジトリ（OSS）へ積極的に貢献するタイプ。",
    rule: "OSS貢献が全活動の25%超で「勇者」になります。",
  },
  adventurer: {
    description: "幅広く活動する、または Issue 中心のバランス型。",
    rule: "上記のいずれにも当てはまらない場合は「冒険者」です。",
  },
};

/**
 * キャラクター詳細モーダル。
 * 「あなたのGitHub活動が、どうレベル・ステータス・職業になっているか」の
 * 内訳（種明かし）を表示する。データは取得済みの character と activity summary を使う。
 */
export function CharacterDetailModal({
  character,
  summary,
  onClose,
}: CharacterDetailModalProps) {
  // Escape で閉じる / 開いている間は背面のスクロールをロックする
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const jobDisplayName = JOB_DISPLAY_NAMES_JA[character.job] || character.job;
  const jobInfo = JOB_INFO[character.job];

  // 現レベル内の進捗と次レベルまでの残り EXP
  const { expInLevel, expNeeded, remaining } = getLevelProgress(
    character.totalExp,
    character.level,
  );

  // EXP の内訳（活動種別ごとの 件数 × 重み = EXP）。サマリー取得後のみ算出
  const expRows = summary
    ? [
        { label: "コミット", count: summary.totalCommits, weight: EXP_TABLE.commit },
        { label: "PR作成", count: summary.totalPRsCreated, weight: EXP_TABLE.pr_created },
        { label: "PRマージ", count: summary.totalPRsMerged, weight: EXP_TABLE.pr_merged },
        { label: "Issue", count: summary.totalIssues, weight: EXP_TABLE.issue },
        { label: "レビュー", count: summary.totalReviews, weight: EXP_TABLE.review },
      ]
    : [];

  // 総活動量（HP の由来）
  const totalActivity = summary
    ? summary.totalCommits +
      summary.totalPRsCreated +
      summary.totalPRsMerged +
      summary.totalIssues +
      summary.totalReviews
    : 0;

  // ステータスの由来（どの活動から算出されているか）
  const statRows = [
    {
      label: "HP",
      value: character.hp,
      colorClass: "text-stat-hp",
      source: "総活動量",
      count: summary ? totalActivity : null,
    },
    {
      label: "攻撃力",
      value: character.attack,
      colorClass: "text-stat-attack",
      source: "コミット",
      count: summary ? summary.totalCommits : null,
    },
    {
      label: "知力",
      value: character.intelligence,
      colorClass: "text-stat-intelligence",
      source: "レビュー",
      count: summary ? summary.totalReviews : null,
    },
    {
      label: "器用さ",
      value: character.dexterity,
      colorClass: "text-stat-dexterity",
      source: "PR作成・マージ",
      count: summary ? summary.totalPRsCreated + summary.totalPRsMerged : null,
    },
  ];

  return (
    // オーバーレイ（クリックで閉じる）。暗幕で発光させず、暖色の柔らかいトーン（overlayトークン）で軽くぼかす
    <div
      data-testid="character-detail-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-space-5 bg-overlay backdrop-blur-[2px]"
      onClick={onClose}
    >
      {/* モーダル本体（クリックの伝播を止める） */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="キャラクター詳細"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[600px] max-h-[90vh] overflow-y-auto bg-card rounded-card shadow-card border border-line"
      >
        {/* ヘッダー: 立ち絵 + 職業/レベル + 閉じる */}
        <div className="flex items-center gap-space-4 p-space-6 border-b border-line">
          <span className="w-[56px] h-[56px] rounded-lg bg-[#eef0f2] border border-[#e2e6ea] grid place-items-center overflow-hidden flex-none p-[3px]">
            <img
              src={`/images/character/${character.job}/default.png`}
              alt={`${jobDisplayName}のキャラクター`}
              className="w-full h-full object-contain"
            />
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-lg font-black text-ink leading-tight">
              キャラクター詳細
            </div>
            <div className="flex items-center gap-space-3 mt-[3px]">
              <span className="rounded-md border border-cream-line bg-cream-soft px-[8px] py-[1px] text-sm font-bold text-[#876f38]">
                {jobDisplayName}
              </span>
              <span className="font-num [font-feature-settings:'tnum'] text-base font-bold text-ink-soft">
                Lv.{character.level}
              </span>
            </div>
          </div>
          {/* 閉じるボタン */}
          <button
            type="button"
            data-testid="character-detail-close"
            onClick={onClose}
            aria-label="閉じる"
            className="flex-none w-8 h-8 grid place-items-center rounded-md text-muted hover:bg-line-soft hover:text-ink transition-colors duration-fast"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" width="18" height="18">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        <div className="p-space-6 flex flex-col gap-space-6">
          {/* リード文: この画面が何を見せているか */}
          <p className="text-sm text-muted leading-relaxed">
            あなたの GitHub 活動が、どのようにレベル・ステータス・職業になっているかの内訳です。
          </p>

          {/* 経験値の内訳 */}
          <section>
            <h3 className="text-base font-bold text-ink-soft tracking-[0.3px] mb-space-3">
              経験値の内訳
            </h3>
            {summary ? (
              <div className="border border-line rounded-lg overflow-hidden">
                {expRows.map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between px-space-4 py-space-3 border-b border-line-soft last:border-b-0 text-base"
                  >
                    <span className="text-ink-soft">{row.label}</span>
                    <span className="flex items-center gap-space-2 font-num [font-feature-settings:'tnum'] text-ink-soft">
                      <span className="font-bold text-ink">{row.count.toLocaleString()}</span>
                      <span className="text-sm text-muted">× {row.weight}</span>
                      <span className="text-sm text-muted">=</span>
                      <span className="font-bold text-ink w-[68px] text-right">
                        {(row.count * row.weight).toLocaleString()}
                      </span>
                    </span>
                  </div>
                ))}
                {/* 合計 EXP と次レベルまでの残り */}
                <div className="flex items-center justify-between px-space-4 py-space-3 bg-line-soft border-t border-line">
                  <span className="font-bold text-ink">合計EXP</span>
                  <span className="font-num [font-feature-settings:'tnum'] font-black text-ink">
                    {character.totalExp.toLocaleString()}
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted">活動データを読み込み中…</p>
            )}

            {/* 次レベルまでの進捗 */}
            <div className="mt-space-3 text-sm text-muted">
              現在レベル内: {" "}
              <span className="font-num [font-feature-settings:'tnum'] font-bold text-ink-soft">
                {expInLevel.toLocaleString()} / {expNeeded.toLocaleString()} EXP
              </span>
              {" "}・次のレベルまであと {" "}
              <span className="font-num [font-feature-settings:'tnum'] font-bold text-ink-soft">
                {remaining.toLocaleString()} EXP
              </span>
              （コミット約{Math.ceil(remaining / EXP_TABLE.commit).toLocaleString()}回分）
            </div>
          </section>

          {/* ステータスの内訳 */}
          <section>
            <h3 className="text-base font-bold text-ink-soft tracking-[0.3px] mb-space-3">
              ステータスの内訳
            </h3>
            <div className="border border-line rounded-lg overflow-hidden">
              {statRows.map((row) => (
                <div
                  key={row.label}
                  data-testid={`detail-stat-${row.label}`}
                  className="flex items-center gap-space-3 px-space-4 py-space-3 border-b border-line-soft last:border-b-0 text-base"
                >
                  <span className={`font-bold w-[56px] ${row.colorClass}`}>{row.label}</span>
                  <span className="text-sm text-muted flex-1 truncate">
                    {row.source}
                    {row.count !== null && (
                      <span className="font-num [font-feature-settings:'tnum']">
                        {" "}（{row.count.toLocaleString()}件）
                      </span>
                    )}
                    {" "}より
                  </span>
                  <span className="ml-auto font-num [font-feature-settings:'tnum'] font-black text-ink">
                    {row.value.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* 職業 */}
          <section>
            <h3 className="text-base font-bold text-ink-soft tracking-[0.3px] mb-space-3">
              職業：{jobDisplayName}
            </h3>
            <div className="border border-cream-line bg-cream-soft rounded-lg px-space-4 py-space-3">
              <p className="text-base text-ink-soft leading-relaxed">{jobInfo.description}</p>
              <p className="text-sm text-muted mt-space-2 leading-relaxed">{jobInfo.rule}</p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
