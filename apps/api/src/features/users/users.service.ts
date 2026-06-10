import { findUserById } from "./users.repository";

export async function getUserProfile(userId: string) {
  const user = await findUserById(userId);

  if (!user) {
    return null;
  }

  return {
    id: user.id,
    githubId: user.github_id,
    username: user.username,
    avatarUrl: user.avatar_url,
  };
}
