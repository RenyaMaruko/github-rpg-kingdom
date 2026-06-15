import type { ActivitySummary, Village } from "@github-rpg/shared";
import type { BuildingMeta } from "../utils/buildings";
import {
  buildingImagePath,
  activitiesUntilNextLevel,
} from "../utils/village.utils";

interface BuildingDetailProps {
  building: BuildingMeta;
  village: Village;
  /** 活動サマリー。未取得（読み込み中・エラー）の場合は null。 */
  summary: ActivitySummary | null;
}

/**
 * 選択中の建物の詳細パネル。
 * 建物名・レベル・活動の説明・元になっている活動数・次レベルまでの残り回数を表示する。
 * 資源やアップグレード費用などの未実装機能は一切出さず、実データのみを誠実に見せる。
 */
export function BuildingDetail({
  building,
  village,
  summary,
}: BuildingDetailProps) {
  // 建物レベルと活動数を実データから取り出す
  const level = building.getLevel(village);
  const count = summary ? building.getCount(summary) : null;
  // 次レベルまでに必要な活動の残り回数（サマリーがある場合のみ算出）
  const remaining =
    count !== null ? activitiesUntilNextLevel(count, level) : null;

  return (
    <aside data-testid="village-detail" className="village-detail">
      {/* ヒーロー部: 建物画像 + 名前 + レベル */}
      <div className="village-detail-hero">
        <img
          className="village-detail-art"
          src={buildingImagePath(building.imagePrefix, level)}
          alt={building.name}
        />
        <div>
          <div className="village-detail-name">{building.name}</div>
          <span className="village-detail-level num">
            <svg viewBox="0 0 24 24" width="13" height="13" fill="#cf9a3f">
              <path d="M5 16l-2-9 5 4 4-7 4 7 5-4-2 9z" />
            </svg>
            レベル {level}
          </span>
          <span className="village-detail-tag">{building.activityLabel}の蓄積</span>
        </div>
      </div>

      {/* 本体: 説明文 + 活動数 + 次レベルまでの残り */}
      <div className="village-detail-body">
        <p className="village-detail-desc">{building.description}</p>

        {/* 元になっている活動数 */}
        <div className="village-effbox">
          <div className="village-effbox-key">元になっている活動</div>
          {count !== null ? (
            <div className="village-effbox-val">
              {building.activityLabel}{" "}
              <span className="num">{count.toLocaleString()}</span>
            </div>
          ) : (
            <div className="village-effbox-val village-effbox-muted">
              活動データを読み込み中…
            </div>
          )}
        </div>

        {/* 次レベルまでの残り回数 */}
        <div className="village-effbox village-effbox-next">
          <div className="village-effbox-key">
            次のレベル（Lv.{level + 1}）まで
          </div>
          {remaining !== null ? (
            remaining > 0 ? (
              <div className="village-effbox-val">
                あと{" "}
                <span className="num">{remaining.toLocaleString()}</span> 回の
                {building.activityLabel}
              </div>
            ) : (
              <div className="village-effbox-val">
                まもなくレベルアップ
              </div>
            )
          ) : (
            <div className="village-effbox-val village-effbox-muted">
              活動データを読み込み中…
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
