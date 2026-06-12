import type { Character } from "@github-rpg/shared";
import { JOB_DISPLAY_NAMES_JA, LEVEL_CONSTANTS } from "@github-rpg/shared";

interface CharacterCardProps {
  character: Character;
}

/**
 * Character card component displaying level, job, and stats.
 * Follows the design mock's character card layout with Japanese labels.
 */
export function CharacterCard({ character }: CharacterCardProps) {
  const jobDisplayName = JOB_DISPLAY_NAMES_JA[character.job] || character.job;

  // Calculate EXP progress for the bar
  const currentExp = character.totalExp;
  const expForNextLevel = estimateExpForLevel(character.level + 1);
  const expForCurrentLevel = estimateExpForLevel(character.level);
  const expInLevel = currentExp - expForCurrentLevel;
  const expNeeded = expForNextLevel - expForCurrentLevel;
  const expProgress = expNeeded > 0 ? Math.min(1, Math.max(0, expInLevel / expNeeded)) : 1;

  return (
    <div
      data-testid="character-card"
      style={{
        backgroundColor: "#ffffff",
        border: "1px solid #e9ebee",
        borderRadius: "14px",
        padding: "18px",
        boxShadow:
          "0 1px 2px rgba(28,40,52,.05), 0 6px 20px rgba(28,40,52,.05)",
        display: "flex",
        flexDirection: "column",
        minWidth: 0,
      }}
    >
      {/* Header: Card title + Level */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <span
          style={{
            fontSize: "13px",
            fontWeight: 700,
            color: "#4a5663",
            letterSpacing: "0.3px",
          }}
        >
          {"\u30AD\u30E3\u30E9\u30AF\u30BF\u30FC"}
        </span>
        <div style={{ textAlign: "right" }}>
          <div
            data-testid="character-level"
            style={{
              fontFamily: "'Outfit', 'Noto Sans JP', sans-serif",
              fontFeatureSettings: '"tnum"',
              fontSize: "34px",
              fontWeight: 900,
              lineHeight: 1,
              letterSpacing: "0.5px",
              color: "#2c3744",
            }}
          >
            <small style={{ fontSize: "16px", color: "#919ba6", fontWeight: 700, marginRight: "2px" }}>
              Lv.
            </small>
            {character.level}
          </div>
          <div
            data-testid="character-job"
            style={{
              fontSize: "12px",
              color: "#919ba6",
              marginTop: "4px",
            }}
          >
            {jobDisplayName}
          </div>
        </div>
      </div>

      {/* Portrait placeholder */}
      <div
        className="char-portrait"
        style={{
          width: "100%",
          aspectRatio: "1 / 1.08",
          borderRadius: "11px",
          margin: "6px 0 12px",
          backgroundColor: "#eef0f2",
          backgroundImage: "repeating-linear-gradient(45deg, #e6e9ec 0 7px, #eef1f4 7px 14px)",
          border: "1px solid #e2e6ea",
          display: "grid",
          placeItems: "center",
          color: "#a7afb8",
          fontFamily: "'Outfit', monospace",
          fontSize: "9.5px",
          fontWeight: 600,
          letterSpacing: "0.4px",
          textAlign: "center",
          lineHeight: 1.2,
          padding: "4px",
        }}
      >
        character art
        <br />
        (pixel hero)
      </div>

      {/* EXP Bar */}
      <div style={{ marginBottom: "2px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: "#919ba6", marginBottom: "5px" }}>
          <span>EXP</span>
          <span
            style={{
              fontWeight: 700,
              color: "#4a5663",
              fontFamily: "'Outfit', 'Noto Sans JP', sans-serif",
              fontFeatureSettings: '"tnum"',
            }}
          >
            {currentExp.toLocaleString()} / {expForNextLevel.toLocaleString()}
          </span>
        </div>
        <div
          style={{
            height: "8px",
            borderRadius: "6px",
            backgroundColor: "#eef0f2",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              display: "block",
              height: "100%",
              borderRadius: "6px",
              background: "linear-gradient(90deg, #5aa6cf, #69b98f)",
              width: `${expProgress * 100}%`,
              transition: "width 0.25s ease",
            }}
          />
        </div>
      </div>

      {/* Stats */}
      <div
        data-testid="character-stats"
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "9px",
          margin: "14px 0 4px",
        }}
      >
        <StatRow icon={"\u2764"} label="HP" value={character.hp} color="#e0556b" testId="stat-hp" />
        <StatRow icon={"\u2694"} label={"\u653B\u6483\u529B"} value={character.attack} color="#5a6b7a" testId="stat-attack" />
        <StatRow icon={"\uD83D\uDCD6"} label={"\u77E5\u529B"} value={character.intelligence} color="#5a8fd0" testId="stat-intelligence" />
        <StatRow icon={"\u2726"} label={"\u5668\u7528\u3055"} value={character.dexterity} color="#cf9a3f" testId="stat-dexterity" />
      </div>

      {/* Action button */}
      <button
        style={{
          marginTop: "14px",
          width: "100%",
          border: "1px solid #e3d3a8",
          backgroundColor: "#ffffff",
          color: "#8a7338",
          fontSize: "13px",
          fontWeight: 700,
          padding: "11px",
          borderRadius: "10px",
          cursor: "pointer",
          fontFamily: "'Noto Sans JP', system-ui, sans-serif",
          transition: "background-color 0.15s ease",
        }}
        onMouseEnter={(e) => {
          (e.target as HTMLButtonElement).style.backgroundColor = "#f7f1e3";
        }}
        onMouseLeave={(e) => {
          (e.target as HTMLButtonElement).style.backgroundColor = "#ffffff";
        }}
      >
        {"\u30AD\u30E3\u30E9\u30AF\u30BF\u30FC\u8A73\u7D30"}
      </button>
    </div>
  );
}

function StatRow({
  icon,
  label,
  value,
  color,
  testId,
}: {
  icon: string;
  label: string;
  value: number;
  color: string;
  testId: string;
}) {
  return (
    <div
      data-testid={testId}
      style={{
        display: "flex",
        alignItems: "center",
        gap: "9px",
        fontSize: "13px",
      }}
    >
      <span
        style={{
          width: "17px",
          height: "17px",
          flexShrink: 0,
          color: color,
          fontSize: "15px",
          lineHeight: "17px",
          textAlign: "center",
        }}
      >
        {icon}
      </span>
      <span style={{ color: "#4a5663" }}>{label}</span>
      <span
        style={{
          marginLeft: "auto",
          fontWeight: 700,
          fontFamily: "'Outfit', 'Noto Sans JP', sans-serif",
          fontFeatureSettings: '"tnum"',
          color: "#2c3744",
        }}
      >
        {value}
      </span>
    </div>
  );
}

/**
 * Estimate the total EXP needed for a given level.
 * Inverse of the level formula: level = round(A * ln(exp + B) + C)
 * => exp = e^((level - C) / A) - B
 */
function estimateExpForLevel(level: number): number {
  const { A, B, C } = LEVEL_CONSTANTS;

  if (level <= 1) return 0;

  const exp = Math.exp((level - C) / A) - B;
  return Math.max(0, Math.round(exp));
}
