import { getLoginUrl } from "../../auth";

/**
 * Landing page shown to unauthenticated users.
 * Introduces the service and provides a login CTA.
 *
 * Note: This page imports from auth feature's public API (auth.api.ts)
 * for the login URL. This is acceptable because it only uses a utility
 * function (getLoginUrl) that generates a URL string, not a component
 * or hook that would create tight coupling.
 */

const FEATURES = [
  {
    icon: (
      <svg
        width="32"
        height="32"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#4a8fd6"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="12" cy="12" r="3.5" />
        <path d="M2 12h6.5M15.5 12H22" />
      </svg>
    ),
    title: "Commit = EXP",
    description:
      "Every commit, PR, issue, and review earns experience points. Your daily coding fuels your character's growth.",
  },
  {
    icon: (
      <svg
        width="32"
        height="32"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#e2883a"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </svg>
    ),
    title: "Character Growth",
    description:
      "Level up your character, unlock jobs like Warrior, Sage, and Hero based on your coding style.",
  },
  {
    icon: (
      <svg
        width="32"
        height="32"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#3a9d52"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4 21V9l8-5 8 5v12H4z" />
        <path d="M9 21v-6h6v6" />
      </svg>
    ),
    title: "Build Your Village",
    description:
      "Watch your kingdom grow as you code. Smithy, castle, library -- each building reflects your activity.",
  },
  {
    icon: (
      <svg
        width="32"
        height="32"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#b89a5e"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4 20V10M10 20V4M16 20v-8M22 20H2" />
      </svg>
    ),
    title: "Share & Compare",
    description:
      "Share your RPG profile on social media. See how your kingdom stacks up against other developers.",
  },
];

export function LandingPage() {
  const handleLogin = () => {
    window.location.href = getLoginUrl();
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundColor: "#eceef0",
        fontFamily: "'Noto Sans JP', system-ui, sans-serif",
      }}
    >
      {/* Hero Section */}
      <header
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "80px 24px 60px",
          textAlign: "center",
        }}
      >
        {/* Logo icon */}
        <div
          style={{
            width: "64px",
            height: "64px",
            borderRadius: "16px",
            background: "linear-gradient(160deg, #3d4f60, #26323e)",
            display: "grid",
            placeItems: "center",
            border: "1px solid #4a5d6e",
            marginBottom: "24px",
          }}
        >
          <svg
            viewBox="0 0 24 24"
            fill="#e9d9a6"
            width="36"
            height="36"
          >
            <path d="M5 21V9l7-5 7 5v12h-5v-6h-4v6H5z" />
            <path d="M12 2l1.2 2.2L12 5l-1.2-.8L12 2z" />
          </svg>
        </div>

        <h1
          data-testid="landing-title"
          style={{
            fontSize: "34px",
            fontWeight: 900,
            color: "#2c3744",
            lineHeight: 1.2,
            margin: "0 0 12px 0",
            letterSpacing: "0.3px",
          }}
        >
          GitHub RPG Kingdom
        </h1>
        <p
          data-testid="landing-description"
          style={{
            fontSize: "16px",
            color: "#4a5663",
            maxWidth: "520px",
            lineHeight: 1.6,
            margin: "0 0 40px 0",
          }}
        >
          GitHub の活動が RPG になる。
          <br />
          毎日のコミットが経験値に変わり、あなただけのキャラクターと王国が育っていきます。
        </p>

        <button
          onClick={handleLogin}
          data-testid="landing-login-button"
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "10px",
            backgroundColor: "#f7f1e3",
            border: "1px solid #e3d3a8",
            borderRadius: "12px",
            padding: "14px 32px",
            fontSize: "16px",
            fontWeight: 700,
            color: "#876f38",
            cursor: "pointer",
            fontFamily: "'Noto Sans JP', system-ui, sans-serif",
            transition: "background-color 0.15s ease, box-shadow 0.15s ease",
            boxShadow:
              "0 1px 2px rgba(28,40,52,.05), 0 6px 20px rgba(28,40,52,.05)",
          }}
          onMouseEnter={(e) => {
            (e.target as HTMLButtonElement).style.backgroundColor = "#f1e8d2";
            (e.target as HTMLButtonElement).style.boxShadow =
              "0 4px 14px rgba(0,0,0,.14)";
          }}
          onMouseLeave={(e) => {
            (e.target as HTMLButtonElement).style.backgroundColor = "#f7f1e3";
            (e.target as HTMLButtonElement).style.boxShadow =
              "0 1px 2px rgba(28,40,52,.05), 0 6px 20px rgba(28,40,52,.05)";
          }}
        >
          <svg width="20" height="20" viewBox="0 0 16 16" fill="#876f38">
            <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
          </svg>
          GitHub でログイン
        </button>
      </header>

      {/* Features Section */}
      <section
        style={{
          maxWidth: "960px",
          margin: "0 auto",
          padding: "0 24px 60px",
        }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: "18px",
          }}
        >
          {FEATURES.map((feat, i) => (
            <div
              key={i}
              style={{
                backgroundColor: "#ffffff",
                border: "1px solid #e9ebee",
                borderRadius: "14px",
                padding: "24px 18px",
                boxShadow:
                  "0 1px 2px rgba(28,40,52,.05), 0 6px 20px rgba(28,40,52,.05)",
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-start",
                gap: "12px",
              }}
            >
              <div
                style={{
                  width: "48px",
                  height: "48px",
                  borderRadius: "12px",
                  backgroundColor: "#f4f6f8",
                  border: "1px solid #e9ebee",
                  display: "grid",
                  placeItems: "center",
                }}
              >
                {feat.icon}
              </div>
              <h3
                style={{
                  fontSize: "15px",
                  fontWeight: 700,
                  color: "#2c3744",
                  margin: 0,
                }}
              >
                {feat.title}
              </h3>
              <p
                style={{
                  fontSize: "13px",
                  color: "#4a5663",
                  lineHeight: 1.55,
                  margin: 0,
                }}
              >
                {feat.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer
        style={{
          textAlign: "center",
          padding: "24px",
          color: "#919ba6",
          fontSize: "12px",
        }}
      >
        GitHub RPG Kingdom - Turn your code into an adventure
      </footer>
    </div>
  );
}
