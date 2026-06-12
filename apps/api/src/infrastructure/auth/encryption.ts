import crypto from "node:crypto";
import dotenv from "dotenv";

dotenv.config({ path: "../../.env" });

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;

// 環境変数の暗号化キーを AES-256 用の 32 バイト鍵に変換して返す。
// キーの長さがまちまちでも揃うよう、sha256 ハッシュで正規化している。
function getEncryptionKey(): Buffer {
  const key = process.env.ENCRYPTION_KEY;
  if (!key) {
    throw new Error("ENCRYPTION_KEY environment variable is not set");
  }
  // AES-256 では鍵が 32 バイト必要なため sha256 で長さを正規化する
  return crypto.createHash("sha256").update(key).digest();
}

/**
 * 平文の文字列を AES-256-GCM で暗号化する。
 * IV + 認証タグ + 暗号文 を連結し、base64 でエンコードした文字列を返す。
 */
export function encrypt(plainText: string): string {
  const key = getEncryptionKey();
  // 毎回ランダムな IV を生成（同じ平文でも異なる暗号文になる）
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv, {
    authTagLength: AUTH_TAG_LENGTH,
  });

  // 平文を暗号化し、改ざん検知用の認証タグを取得
  const encrypted = Buffer.concat([
    cipher.update(plainText, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  // フォーマット: IV (12バイト) + 認証タグ (16バイト) + 暗号文
  const combined = Buffer.concat([iv, authTag, encrypted]);
  return combined.toString("base64");
}

/**
 * encrypt() で暗号化した base64 文字列を復号して平文に戻す。
 */
export function decrypt(cipherText: string): string {
  const key = getEncryptionKey();
  const combined = Buffer.from(cipherText, "base64");

  // IV と認証タグが入りきらない長さなら不正なデータとして弾く
  if (combined.length < IV_LENGTH + AUTH_TAG_LENGTH) {
    throw new Error("Invalid encrypted data: too short");
  }

  // 連結された base64 を IV・認証タグ・暗号文に切り分ける
  const iv = combined.subarray(0, IV_LENGTH);
  const authTag = combined.subarray(IV_LENGTH, IV_LENGTH + AUTH_TAG_LENGTH);
  const encrypted = combined.subarray(IV_LENGTH + AUTH_TAG_LENGTH);

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv, {
    authTagLength: AUTH_TAG_LENGTH,
  });
  decipher.setAuthTag(authTag);

  // 復号を実行（認証タグが一致しない＝改ざんされている場合はここで例外が投げられる）
  const decrypted = Buffer.concat([
    decipher.update(encrypted),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}
