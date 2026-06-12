// auth feature 内での後方互換のため、lib 側の実装を再エクスポートしている。
// 他 feature から使う場合は "@/lib/useAuth" を直接 import すること。
export { useAuth } from "../../../lib/useAuth";
