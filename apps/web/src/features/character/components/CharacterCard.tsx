import type { Character } from "@github-rpg/shared";
import { JOB_DISPLAY_NAMES_JA, LEVEL_CONSTANTS } from "@github-rpg/shared";

interface CharacterCardProps {
  character: Character;
}

/**
 * キャラクターのレベル・職業・ステータスを表示するカードコンポーネント。
 * デザインモックのレイアウトに合わせ、日本語ラベルで描画する。
 */
export function CharacterCard({ character }: CharacterCardProps) {
  // 職業の英語キーを日本語表示名に変換（未定義なら元のキーをそのまま使う）
  const jobDisplayName = JOB_DISPLAY_NAMES_JA[character.job] || character.job;

  // EXP バーの進捗（現レベル内で次レベルまでどれだけ進んだか）を算出する
  const currentExp = character.totalExp;
  const expForNextLevel = estimateExpForLevel(character.level + 1);
  const expForCurrentLevel = estimateExpForLevel(character.level);
  const expInLevel = currentExp - expForCurrentLevel;
  const expNeeded = expForNextLevel - expForCurrentLevel;
  const expProgress = expNeeded > 0 ? Math.min(1, Math.max(0, expInLevel / expNeeded)) : 1;

  return (
    <div
      data-testid="character-card"
      className="bg-card border border-line rounded-card p-space-7 shadow-card flex flex-col min-w-0"
    >
      {/* ヘッダー: カードタイトルとレベルを左右に配置 */}
      <div className="flex justify-between items-start">
        <span className="text-base font-bold text-ink-soft tracking-[0.3px]">
          {"\u30AD\u30E3\u30E9\u30AF\u30BF\u30FC"}
        </span>
        <div className="text-right">
          <div
            data-testid="character-level"
            className="font-num [font-feature-settings:'tnum'] text-4xl font-black leading-none tracking-[0.5px] text-ink"
          >
            <small className="text-[16px] text-muted font-bold mr-[2px]">
              Lv.
            </small>
            {character.level}
          </div>
          <div
            data-testid="character-job"
            className="mt-[6px] inline-block rounded-md border border-cream-line bg-cream-soft px-[10px] py-[3px] text-base font-bold text-[#876f38]"
          >
            {jobDisplayName}
          </div>
        </div>
      </div>

      {/* キャラクター立ち絵（職業ごとの画像を枠にフィットさせて表示する） */}
      <div className="char-portrait w-full aspect-[1/1.08] rounded-lg mt-[6px] mx-0 mb-space-4 bg-[#eef0f2] border border-[#e2e6ea] grid place-items-center overflow-hidden p-[4px]">
        <img
          src={`/images/character/${character.job}/default.png`}
          alt={`${jobDisplayName}のキャラクター`}
          className="w-full h-full object-contain"
        />
      </div>

      {/* EXP バー（現在値 / 次レベル必要値 と進捗バー） */}
      <div className="mb-[2px]">
        <div className="flex justify-between text-sm text-muted mb-[5px]">
          <span>EXP</span>
          <span className="font-bold text-ink-soft font-num [font-feature-settings:'tnum']">
            {expInLevel.toLocaleString()} / {expNeeded.toLocaleString()}
          </span>
        </div>
        <div className="h-2 rounded-[6px] bg-[#eef0f2] overflow-hidden">
          <div
            className="block h-full rounded-[6px] bg-exp-bar transition-[width] duration-normal"
            // 進捗バーの幅は EXP 進捗に応じて動的に変わるため幅のみインライン指定する
            style={{ width: `${expProgress * 100}%` }}
          />
        </div>
      </div>

      {/* ステータス一覧（HP / 攻撃力 / 知力 / 器用さ） */}
      <div
        data-testid="character-stats"
        className="flex flex-col gap-space-3 mt-space-5 mx-0 mb-[4px]"
      >
        <StatRow icon={"\u2764"} label="HP" value={character.hp} colorClass="text-stat-hp" testId="stat-hp" />
        <StatRow icon={"\u2694"} label={"\u653B\u6483\u529B"} value={character.attack} colorClass="text-stat-attack" testId="stat-attack" />
        <StatRow icon={"\uD83D\uDCD6"} label={"\u77E5\u529B"} value={character.intelligence} colorClass="text-stat-intelligence" testId="stat-intelligence" />
        <StatRow icon={"\u2726"} label={"\u5668\u7528\u3055"} value={character.dexterity} colorClass="text-stat-dexterity" testId="stat-dexterity" />
      </div>

      {/* アクションボタン（キャラクター詳細への導線） */}
      <button
        className="mt-space-5 w-full border border-cream-line bg-card text-[#8a7338] text-base font-bold p-[11px] rounded-[10px] cursor-pointer font-sans transition-colors duration-fast hover:bg-cream-soft"
      >
        {"\u30AD\u30E3\u30E9\u30AF\u30BF\u30FC\u8A73\u7D30"}
      </button>
    </div>
  );
}

// ステータス1行分の表示。アイコン・ラベル・数値を横並びにする
function StatRow({
  icon,
  label,
  value,
  colorClass,
  testId,
}: {
  icon: string;
  label: string;
  value: number;
  colorClass: string;
  testId: string;
}) {
  return (
    <div
      data-testid={testId}
      className="flex items-center gap-space-3 text-base"
    >
      <span
        className={`w-[17px] h-[17px] flex-shrink-0 text-[15px] leading-[17px] text-center ${colorClass}`}
      >
        {icon}
      </span>
      <span className="text-ink-soft">{label}</span>
      <span className="ml-auto font-bold font-num [font-feature-settings:'tnum'] text-ink">
        {value}
      </span>
    </div>
  );
}

/**
 * 指定したレベルに到達するのに必要な累計 EXP を推定する。
 * レベル計算式 level = round(A * ln(exp + B) + C) の逆関数で、
 * exp = e^((level - C) / A) - B として求めている。
 */
function estimateExpForLevel(level: number): number {
  const { A, B, C } = LEVEL_CONSTANTS;

  // レベル1以下は必要 EXP 0 とする
  if (level <= 1) return 0;

  // 逆関数で EXP を逆算し、負値を避けて丸める
  const exp = Math.exp((level - C) / A) - B;
  return Math.max(0, Math.round(exp));
}
