import { useNavigate } from "@tanstack/react-router";
import type { Village } from "@github-rpg/shared";
import { BUILDING_DISPLAY_NAMES_JA } from "@github-rpg/shared";
import type { BuildingType } from "@github-rpg/shared";
import { useVillageMembers } from "../hooks/useVillageMembers";

interface VillageCardProps {
  village: Village;
}

/**
 * 村の名前・レベル・住人、および各建物のレベルを表示する村カードコンポーネント。
 * 住人チップは「村の様子」画面ヘッダーの人口チップと見た目を揃えており、
 * クリックで住人一覧（/village/members）へ遷移できる。
 */
export function VillageCard({ village }: VillageCardProps) {
  const navigate = useNavigate();

  // 住人チップのアバタースタック用に住人一覧を取得（ログイン後画面なので有効化）
  const { data: members } = useVillageMembers(true);
  // アバタースタックに表示する住人（先頭3人）。ローディング中は空配列
  const stackedMembers = (members ?? []).slice(0, 3);

  // 住人一覧画面へ遷移する（住人チップから）
  const handleViewMembers = () => {
    navigate({ to: "/village/members" });
  };

  // 表示する建物を種別とレベルの配列にまとめる
  const buildings: Array<{ type: BuildingType; level: number }> = [
    { type: "smithy", level: village.smithyLevel },
    { type: "research", level: village.researchLevel },
    { type: "castle", level: village.castleLevel },
    { type: "farm", level: village.farmLevel },
    { type: "library", level: village.libraryLevel },
  ];

  return (
    <div
      data-testid="village-card"
      className="bg-card border border-line rounded-card p-space-7 shadow-card"
    >
      {/* ヘッダー（村名とレベル） */}
      <div className="flex justify-between items-start mb-space-5">
        <div>
          <div className="text-base font-bold text-ink-soft tracking-[0.3px] mb-space-2">
            村
          </div>
          <div
            data-testid="village-name"
            className="text-xl font-black text-ink leading-[1.2]"
          >
            {village.name}
          </div>
        </div>
        <div className="text-right">
          <div
            data-testid="village-level"
            className="font-num [font-feature-settings:'tnum'] text-4xl font-black leading-none tracking-[0.5px] text-ink"
          >
            <small className="text-[16px] text-muted font-bold mr-[2px]">
              Lv.
            </small>
            {village.level}
          </div>
        </div>
      </div>

      {/* 住人チップ: クリックで住人一覧へ遷移。
          「村の様子」画面ヘッダーの人口チップと見た目を揃え、
          住人アバターのスタック・「住人」ラベル・人数・矢印で構成する */}
      <button
        type="button"
        onClick={handleViewMembers}
        data-testid="village-members-link"
        title="住人一覧を見る"
        className="group flex items-center gap-space-3 w-full mb-space-5 py-[8px] px-space-4 bg-card border border-line rounded-md cursor-pointer text-left transition-colors duration-fast hover:bg-cream-soft hover:border-cream-line"
      >
        {/* アバタースタック: 先頭3人を白枠付きの円で少し重ねて表示する */}
        <span className="flex items-center shrink-0">
          {stackedMembers.length > 0 ? (
            stackedMembers.map((member, index) =>
              member.avatarUrl ? (
                <img
                  key={member.login}
                  src={member.avatarUrl}
                  alt={member.login}
                  loading="lazy"
                  className={`w-[26px] h-[26px] rounded-full object-cover ring-2 ring-card group-hover:ring-cream-soft transition-[box-shadow] duration-fast ${
                    index > 0 ? "-ml-[8px]" : ""
                  }`}
                />
              ) : (
                // アバターURLが無い住人は背景色のみのプレースホルダー円にフォールバック
                <span
                  key={member.login}
                  aria-label={member.login}
                  className={`w-[26px] h-[26px] rounded-full bg-cream-soft ring-2 ring-card group-hover:ring-cream-soft transition-[box-shadow] duration-fast ${
                    index > 0 ? "-ml-[8px]" : ""
                  }`}
                />
              ),
            )
          ) : (
            // 住人ロード中はアイコンのプレースホルダー円を1つ置いて高さを保つ
            <span className="flex items-center justify-center w-[26px] h-[26px] rounded-full bg-cream-soft text-[#876f38] ring-2 ring-card">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                width="14"
                height="14"
              >
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
              </svg>
            </span>
          )}
        </span>

        {/* 「住人」ラベル＋人数（人口は village.population を正とする） */}
        <span className="flex flex-col gap-[1px]">
          <span className="text-sm font-bold text-muted leading-[1.1] group-hover:text-[#876f38] transition-colors duration-fast">
            住人
          </span>
          <span
            data-testid="village-population-value"
            className="font-num [font-feature-settings:'tnum'] text-[17px] font-black text-ink leading-[1.1]"
          >
            {village.population.toLocaleString()}
          </span>
        </span>

        {/* 右端の矢印: ホバーで少し右に動かしリンク感を出す */}
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          width="14"
          height="14"
          className="ml-auto shrink-0 text-muted transition-transform duration-fast group-hover:translate-x-[2px] group-hover:text-[#876f38]"
        >
          <path d="M9 6l6 6-6 6" />
        </svg>
      </button>

      {/* 建物一覧 */}
      <div className="flex flex-col gap-space-3">
        {buildings.map((building) => (
          <BuildingRow
            key={building.type}
            type={building.type}
            level={building.level}
          />
        ))}
      </div>
    </div>
  );
}

/**
 * 建物1種類分の行。アイコン・表示名・レベルを横並びで表示する。
 */
function BuildingRow({ type, level }: { type: BuildingType; level: number }) {
  const displayName = BUILDING_DISPLAY_NAMES_JA[type];
  const color = BUILDING_COLORS[type];
  const testId = `building-${type}`;

  return (
    <div
      data-testid={testId}
      className="flex items-center gap-space-3 text-base"
    >
      <BuildingIcon type={type} color={color} />
      <span className="text-ink-soft">{displayName}</span>
      <span
        data-testid={`${testId}-level`}
        className="ml-auto font-bold font-num [font-feature-settings:'tnum'] text-ink"
      >
        Lv.{level}
      </span>
    </div>
  );
}

// 建物種別ごとのアクセントカラー。活動種別のカラーと対応づけている
const BUILDING_COLORS: Record<BuildingType, string> = {
  smithy: "#e2883a",   // PRのカラー（鍛冶屋に合う暖かいオレンジ）
  research: "#4a8fd6", // PR作成数のカラー（研究所に合う青）
  castle: "#c9a23f",   // Issueのカラー（城に合う金）
  farm: "#3a9d52",    // 農場用のグリーン
  library: "#7d8a97", // レビューのカラー（図書館に合うグレーブルー）
};

/**
 * 建物種別ごとに対応するシンプルなSVGアイコンを返す。
 */
function BuildingIcon({ type, color }: { type: BuildingType; color: string }) {
  // 建物種別ごとに分岐してアイコンを描画する
  switch (type) {
    case "smithy":
      return (
        <svg width="17" height="17" viewBox="0 0 17 17" className="shrink-0">
          <rect x="3" y="8" width="11" height="6" rx="1" fill={color} opacity="0.3" />
          <rect x="6" y="4" width="5" height="10" rx="1" fill={color} opacity="0.6" />
        </svg>
      );
    case "research":
      return (
        <svg width="17" height="17" viewBox="0 0 17 17" className="shrink-0">
          <path d="M8.5 3L3 8h2v5h9V8h2L8.5 3z" fill={color} opacity="0.5" />
        </svg>
      );
    case "castle":
      return (
        <svg width="17" height="17" viewBox="0 0 17 17" className="shrink-0">
          <rect x="4" y="6" width="9" height="8" fill={color} opacity="0.3" />
          <rect x="3" y="3" width="2" height="5" fill={color} opacity="0.6" />
          <rect x="7" y="3" width="3" height="11" fill={color} opacity="0.6" />
          <rect x="12" y="3" width="2" height="5" fill={color} opacity="0.6" />
        </svg>
      );
    case "farm":
      return (
        <svg width="17" height="17" viewBox="0 0 17 17" className="shrink-0">
          <rect x="3" y="10" width="11" height="4" rx="1" fill={color} opacity="0.3" />
          <line x1="5" y1="10" x2="5" y2="5" stroke={color} strokeWidth="1.5" opacity="0.6" />
          <line x1="8.5" y1="10" x2="8.5" y2="4" stroke={color} strokeWidth="1.5" opacity="0.6" />
          <line x1="12" y1="10" x2="12" y2="5" stroke={color} strokeWidth="1.5" opacity="0.6" />
        </svg>
      );
    case "library":
      return (
        <svg width="17" height="17" viewBox="0 0 17 17" className="shrink-0">
          <rect x="3" y="4" width="11" height="2" rx="0.5" fill={color} opacity="0.5" />
          <rect x="4" y="6" width="9" height="7" rx="1" fill={color} opacity="0.3" />
          <rect x="6" y="7" width="2" height="5" fill={color} opacity="0.6" />
          <rect x="9" y="7" width="2" height="5" fill={color} opacity="0.6" />
        </svg>
      );
  }
}
