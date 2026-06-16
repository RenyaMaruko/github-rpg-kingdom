import { useState } from "react";

/**
 * ランキング用の円形アバター。
 * users.avatarUrl の実画像を表示し、URLが空・読み込み失敗の場合は
 * ユーザー名の頭文字を載せたフォールバック（クリーム系の円）を表示する。
 */
interface AvatarProps {
  src: string;
  username: string;
  // 直径（px）。表彰台は大きく、行は小さく使い分ける
  size: number;
  // 枠線・影などの追加クラス（呼び出し側でトンマナを足す）
  className?: string;
}

// ユーザー名から頭文字を1文字取り出す（英字優先、無ければ先頭1文字）
function initialOf(username: string): string {
  const alpha = username.replace(/[^a-zA-Z]/g, "");
  return (alpha.slice(0, 1) || username.slice(0, 1) || "?").toUpperCase();
}

export function Avatar({ src, username, size, className = "" }: AvatarProps) {
  // 画像が読み込めなかった、もしくは URL が無い場合にフォールバックへ切り替える
  const [failed, setFailed] = useState(false);
  const showImage = !!src && !failed;

  // 直径に応じて頭文字のフォントサイズをだいたい半分に決める
  const fontSize = Math.round(size * 0.42);

  return (
    <span
      className={`inline-grid place-items-center overflow-hidden rounded-full bg-cream-soft text-cream ${className}`}
      style={{ width: size, height: size }}
    >
      {showImage ? (
        <img
          src={src}
          alt={username}
          className="h-full w-full rounded-full object-cover"
          onError={() => setFailed(true)}
          loading="lazy"
        />
      ) : (
        // フォールバック: 頭文字を Outfit で表示
        <span
          className="font-num font-black leading-none"
          style={{ fontSize }}
          aria-hidden="true"
        >
          {initialOf(username)}
        </span>
      )}
    </span>
  );
}
