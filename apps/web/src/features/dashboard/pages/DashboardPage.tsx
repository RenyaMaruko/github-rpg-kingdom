import { useAuth } from "../../../lib/useAuth";
import { removeToken } from "../../../lib/auth";
import { useNavigate } from "@tanstack/react-router";
import { useSync } from "../hooks/useSync";
import { useActivitySummary } from "../hooks/useActivitySummary";
import { useCharacter, CharacterCard } from "../../character";
import { useVillage, VillageCard } from "../../village";

export function DashboardPage() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const navigate = useNavigate();
  const { syncStatus, isLoading: isSyncCheckLoading, isSyncing, isCompleted, isError, errorMessage, retry } = useSync();
  const { data: summary } = useActivitySummary(isCompleted);
  const { data: character } = useCharacter(isCompleted);
  const { data: village } = useVillage(isCompleted);

  const handleLogout = () => {
    removeToken();
    navigate({ to: "/login" });
  };

  // Auth loading
  if (isAuthLoading) {
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          minHeight: "100vh",
          backgroundColor: "#eceef0",
          fontFamily: "'Noto Sans JP', system-ui, sans-serif",
        }}
      >
        <p style={{ color: "#4a5663", fontSize: "14px" }}>Loading...</p>
      </div>
    );
  }

  // Show syncing/loading overlay when data is being fetched
  const showSyncingState = isSyncCheckLoading || isSyncing;
  const showErrorState = isError;

  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundColor: "#eceef0",
        fontFamily: "'Noto Sans JP', system-ui, sans-serif",
      }}
    >
      <header
        style={{
          backgroundColor: "#ffffff",
          borderBottom: "1px solid #e9ebee",
          padding: "12px 24px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          boxShadow:
            "0 1px 2px rgba(28,40,52,.05), 0 6px 20px rgba(28,40,52,.05)",
        }}
      >
        <h1
          style={{
            fontSize: "15px",
            fontWeight: 700,
            color: "#2c3744",
            margin: 0,
          }}
        >
          GitHub RPG Kingdom
        </h1>
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          {user && (
            <>
              <img
                src={user.avatarUrl}
                alt={user.username}
                data-testid="user-avatar"
                style={{
                  width: "32px",
                  height: "32px",
                  borderRadius: "50%",
                  border: "1px solid #e9ebee",
                }}
              />
              <span
                data-testid="user-username"
                style={{
                  fontSize: "13px",
                  fontWeight: 700,
                  color: "#2c3744",
                }}
              >
                {user.username}
              </span>
            </>
          )}
          <button
            onClick={handleLogout}
            data-testid="logout-button"
            style={{
              backgroundColor: "#ffffff",
              border: "1px solid #e3d3a8",
              borderRadius: "9px",
              padding: "6px 14px",
              fontSize: "13px",
              fontWeight: 700,
              color: "#8a7338",
              cursor: "pointer",
            }}
          >
            Logout
          </button>
        </div>
      </header>

      <main style={{ padding: "22px 24px", maxWidth: "1320px", margin: "0 auto" }}>
        {/* Syncing State */}
        {showSyncingState && (
          <div
            data-testid="sync-loading"
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              minHeight: "60vh",
            }}
          >
            <div
              style={{
                backgroundColor: "#ffffff",
                border: "1px solid #e9ebee",
                borderRadius: "14px",
                padding: "40px",
                boxShadow:
                  "0 1px 2px rgba(28,40,52,.05), 0 6px 20px rgba(28,40,52,.05)",
                textAlign: "center",
                maxWidth: "460px",
                width: "100%",
              }}
            >
              <div
                style={{
                  width: "48px",
                  height: "48px",
                  border: "4px solid #e9ebee",
                  borderTop: "4px solid #b89a5e",
                  borderRadius: "50%",
                  margin: "0 auto 20px",
                  animation: "spin 1s linear infinite",
                }}
              />
              <h2
                style={{
                  fontSize: "18px",
                  fontWeight: 700,
                  color: "#2c3744",
                  margin: "0 0 8px 0",
                }}
              >
                Data is being fetched...
              </h2>
              <p
                style={{
                  fontSize: "13px",
                  color: "#4a5663",
                  margin: 0,
                }}
              >
                GitHub activity data is being fetched. Please wait a moment...
              </p>
            </div>
            <style>{`
              @keyframes spin {
                0% { transform: rotate(0deg); }
                100% { transform: rotate(360deg); }
              }
            `}</style>
          </div>
        )}

        {/* Error State */}
        {showErrorState && (
          <div
            data-testid="sync-error"
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              minHeight: "60vh",
            }}
          >
            <div
              style={{
                backgroundColor: "#ffffff",
                border: "1px solid #e9ebee",
                borderRadius: "14px",
                padding: "40px",
                boxShadow:
                  "0 1px 2px rgba(28,40,52,.05), 0 6px 20px rgba(28,40,52,.05)",
                textAlign: "center",
                maxWidth: "460px",
                width: "100%",
              }}
            >
              <div
                style={{
                  width: "48px",
                  height: "48px",
                  borderRadius: "50%",
                  backgroundColor: "#fef2f2",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  margin: "0 auto 20px",
                  fontSize: "24px",
                }}
              >
                !
              </div>
              <h2
                style={{
                  fontSize: "18px",
                  fontWeight: 700,
                  color: "#2c3744",
                  margin: "0 0 8px 0",
                }}
              >
                An error occurred
              </h2>
              <p
                data-testid="sync-error-message"
                style={{
                  fontSize: "13px",
                  color: "#e0556b",
                  margin: "0 0 20px 0",
                }}
              >
                {errorMessage || "An unexpected error occurred during data retrieval."}
              </p>
              <button
                onClick={retry}
                data-testid="sync-retry-button"
                style={{
                  backgroundColor: "#f7f1e3",
                  border: "1px solid #e3d3a8",
                  borderRadius: "9px",
                  padding: "10px 24px",
                  fontSize: "13px",
                  fontWeight: 700,
                  color: "#876f38",
                  cursor: "pointer",
                }}
              >
                Retry
              </button>
            </div>
          </div>
        )}

        {/* Completed / Dashboard State */}
        {isCompleted && !showSyncingState && (
          <>
            <h2
              data-testid="dashboard-title"
              style={{
                fontSize: "23px",
                fontWeight: 900,
                color: "#2c3744",
                marginBottom: "18px",
              }}
            >
              Dashboard
            </h2>

            {/* Main Dashboard Grid: Character Card (left) + Right Column */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "300px 1fr",
                gap: "18px",
                alignItems: "start",
              }}
            >
              {/* Character Card */}
              {character && (
                <CharacterCard character={character} />
              )}

              {/* Right Column */}
              <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
                {/* Activity Summary */}
                {summary && (
                  <div
                    data-testid="activity-summary"
                    style={{
                      backgroundColor: "#ffffff",
                      border: "1px solid #e9ebee",
                      borderRadius: "14px",
                      padding: "18px",
                      boxShadow: "0 1px 2px rgba(28,40,52,.05), 0 6px 20px rgba(28,40,52,.05)",
                    }}
                  >
                    <div
                      style={{
                        fontSize: "13px",
                        fontWeight: 700,
                        color: "#4a5663",
                        letterSpacing: "0.3px",
                        marginBottom: "12px",
                      }}
                    >
                      ACTIVITY SUMMARY
                    </div>
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(4, 1fr)",
                        gap: "12px",
                      }}
                    >
                      <SummaryCard
                        label="Commits"
                        value={summary.totalCommits}
                        color="#4a8fd6"
                        exp={summary.totalCommits * 10}
                        testId="summary-commits"
                      />
                      <SummaryCard
                        label="PRs"
                        value={summary.totalPRsCreated + summary.totalPRsMerged}
                        color="#e2883a"
                        exp={summary.totalPRsCreated * 50 + summary.totalPRsMerged * 100}
                        testId="summary-prs-created"
                      />
                      <SummaryCard
                        label="Issues"
                        value={summary.totalIssues}
                        color="#c9a23f"
                        exp={summary.totalIssues * 30}
                        testId="summary-issues"
                      />
                      <SummaryCard
                        label="Reviews"
                        value={summary.totalReviews}
                        color="#7d8a97"
                        exp={summary.totalReviews * 20}
                        testId="summary-reviews"
                      />
                    </div>
                  </div>
                )}

                {/* Village Card */}
                {village && (
                  <VillageCard village={village} />
                )}

                {/* User Profile Card */}
                <div
                  style={{
                    backgroundColor: "#ffffff",
                    border: "1px solid #e9ebee",
                    borderRadius: "14px",
                    padding: "18px",
                    boxShadow:
                      "0 1px 2px rgba(28,40,52,.05), 0 6px 20px rgba(28,40,52,.05)",
                  }}
                >
                  {user ? (
                    <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                      <img
                        src={user.avatarUrl}
                        alt={user.username}
                        style={{
                          width: "64px",
                          height: "64px",
                          borderRadius: "50%",
                          border: "1px solid #e9ebee",
                        }}
                      />
                      <div>
                        <p
                          style={{
                            fontSize: "18px",
                            fontWeight: 700,
                            color: "#2c3744",
                            margin: "0 0 4px 0",
                          }}
                        >
                          {user.username}
                        </p>
                        <p
                          style={{
                            fontSize: "13px",
                            color: "#919ba6",
                            margin: 0,
                          }}
                        >
                          Welcome to GitHub RPG Kingdom!
                        </p>
                      </div>
                    </div>
                  ) : (
                    <p style={{ color: "#919ba6", fontSize: "13px" }}>
                      Unable to retrieve user information.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  color,
  exp,
  testId,
}: {
  label: string;
  value: number;
  color: string;
  exp: number;
  testId: string;
}) {
  return (
    <div
      data-testid={testId}
      style={{
        border: "1px solid #e9ebee",
        borderRadius: "11px",
        padding: "12px 13px",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          color: "#919ba6",
          fontSize: "11.5px",
          fontWeight: 500,
        }}
      >
        <span>{label}</span>
        <div
          style={{
            width: "26px",
            height: "26px",
            borderRadius: "8px",
            backgroundColor: color,
            display: "grid",
            placeItems: "center",
          }}
        >
          <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
            <circle cx="7.5" cy="7.5" r="5" fill="none" stroke="#ffffff" strokeWidth="1.5" />
            <circle cx="7.5" cy="7.5" r="2" fill="#ffffff" />
          </svg>
        </div>
      </div>
      <p
        style={{
          fontSize: "26px",
          fontWeight: 900,
          color: "#2c3744",
          margin: "8px 0 6px",
          letterSpacing: "0.3px",
          fontFamily: "'Outfit', 'Noto Sans JP', sans-serif",
          fontFeatureSettings: '"tnum"',
        }}
      >
        {value.toLocaleString()}
      </p>
      <div
        style={{
          fontSize: "12px",
          fontWeight: 700,
          color: "#3a9d52",
        }}
      >
        +{exp.toLocaleString()} EXP
      </div>
    </div>
  );
}
