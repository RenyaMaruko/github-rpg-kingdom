import type { BuildingType, Village } from "@github-rpg/shared";
import { BUILDINGS } from "../utils/buildings";
import { buildingImagePath } from "../utils/village.utils";

interface VillageMapProps {
  village: Village;
  /** 現在選択中の建物キー。 */
  selectedKey: BuildingType;
  /** 建物がクリックされたときに呼ばれる。 */
  onSelect: (key: BuildingType) => void;
}

/**
 * 村のマップ表示。
 * 背景画像の上に5つの建物（レベルに応じた画像 + 名前プレート）を
 * 絶対配置で散らし、クリックで選択できるようにする。
 * 背景はアスペクト比を維持し、建物は % 指定で配置するため画面幅に応じて自然に追従する。
 */
export function VillageMap({ village, selectedKey, onSelect }: VillageMapProps) {
  return (
    <div className="village-map" data-testid="village-map">
      {/* 背景画像（アスペクト比維持） */}
      <img
        className="village-map-bg"
        src="/images/village/village-background.png"
        alt="村の風景"
      />

      {/* 建物（背景上に絶対配置） */}
      {BUILDINGS.map((b) => {
        const level = b.getLevel(village);
        const isSelected = b.key === selectedKey;
        return (
          <button
            key={b.key}
            type="button"
            data-testid={`village-building-${b.key}`}
            className={
              isSelected ? "village-bld is-selected" : "village-bld"
            }
            style={{ left: `${b.x}%`, top: `${b.y}%` }}
            onClick={() => onSelect(b.key)}
            aria-pressed={isSelected}
            title={`${b.name} Lv.${level}`}
          >
            <img
              className="village-bld-art"
              src={buildingImagePath(b.imagePrefix, level)}
              alt={b.name}
            />
            <span className="village-bld-plate">
              {b.name}
              <b className="num">Lv.{level}</b>
            </span>
          </button>
        );
      })}
    </div>
  );
}
