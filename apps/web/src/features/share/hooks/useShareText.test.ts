import { describe, it, expect } from "vitest";
import { generateShareText, generateShareUrl } from "./useShareText";
import type { Character, Village } from "@github-rpg/shared";

const mockCharacter: Character = {
  id: "char-uuid-1",
  userId: "user-uuid-1",
  level: 35,
  job: "sage",
  totalExp: 10000,
  hp: 320,
  attack: 78,
  intelligence: 120,
  dexterity: 54,
  updatedAt: "2026-06-18T00:00:00.000Z",
};

const mockVillage: Village = {
  id: "vill-uuid-1",
  userId: "user-uuid-1",
  name: "testuser王国",
  level: 5,
  population: 105,
  smithyLevel: 6,
  researchLevel: 4,
  castleLevel: 3,
  farmLevel: 3,
  libraryLevel: 5,
};

// ============================================================
// generateShareText
// ============================================================

describe("generateShareText", () => {
  it("includes character level in the share text", () => {
    const text = generateShareText({
      character: mockCharacter,
      village: mockVillage,
    });
    expect(text).toContain("Lv35");
  });

  it("includes character job (Japanese) in the share text", () => {
    const text = generateShareText({
      character: mockCharacter,
      village: mockVillage,
    });
    // "sage" => "賢者"
    expect(text).toContain("\u8CE2\u8005");
  });

  it("includes village level in the share text", () => {
    const text = generateShareText({
      character: mockCharacter,
      village: mockVillage,
    });
    expect(text).toContain("Village Lv5");
  });

  it("includes the service URL", () => {
    const text = generateShareText({
      character: mockCharacter,
      village: mockVillage,
    });
    expect(text).toContain("https://github-rpg-kingdom.com");
  });

  it("includes the hashtag #GitHubKingdom", () => {
    const text = generateShareText({
      character: mockCharacter,
      village: mockVillage,
    });
    expect(text).toContain("#GitHubKingdom");
  });

  it("handles null character gracefully", () => {
    const text = generateShareText({
      character: null,
      village: mockVillage,
    });
    expect(text).toContain("Village Lv5");
    expect(text).toContain("#GitHubKingdom");
    expect(text).toContain("https://github-rpg-kingdom.com");
    // Should not crash
    expect(typeof text).toBe("string");
  });

  it("handles null village gracefully", () => {
    const text = generateShareText({
      character: mockCharacter,
      village: null,
    });
    expect(text).toContain("Lv35");
    expect(text).toContain("#GitHubKingdom");
    expect(text).toContain("https://github-rpg-kingdom.com");
  });

  it("handles both null gracefully", () => {
    const text = generateShareText({
      character: null,
      village: null,
    });
    expect(text).toContain("#GitHubKingdom");
    expect(text).toContain("https://github-rpg-kingdom.com");
    expect(text).toContain("Adventure started!");
  });

  it("includes all required parts for warrior job", () => {
    const warrior: Character = {
      ...mockCharacter,
      job: "warrior",
      level: 25,
    };
    const text = generateShareText({
      character: warrior,
      village: mockVillage,
    });
    expect(text).toContain("Lv25");
    // "warrior" => "戦士"
    expect(text).toContain("\u6226\u58EB");
  });

  it("includes all required parts for hero job", () => {
    const hero: Character = {
      ...mockCharacter,
      job: "hero",
      level: 50,
    };
    const text = generateShareText({
      character: hero,
      village: mockVillage,
    });
    expect(text).toContain("Lv50");
    // "hero" => "勇者"
    expect(text).toContain("\u52C7\u8005");
  });

  it("includes all required parts for adventurer job", () => {
    const adventurer: Character = {
      ...mockCharacter,
      job: "adventurer",
      level: 10,
    };
    const text = generateShareText({
      character: adventurer,
      village: mockVillage,
    });
    expect(text).toContain("Lv10");
    // "adventurer" => "冒険者"
    expect(text).toContain("\u5192\u967A\u8005");
  });
});

// ============================================================
// generateShareUrl
// ============================================================

describe("generateShareUrl", () => {
  it("generates a valid Twitter intent URL", () => {
    const url = generateShareUrl({
      character: mockCharacter,
      village: mockVillage,
    });
    expect(url).toMatch(/^https:\/\/twitter\.com\/intent\/tweet\?text=/);
  });

  it("encodes the share text in the URL", () => {
    const url = generateShareUrl({
      character: mockCharacter,
      village: mockVillage,
    });
    // URL should contain encoded version of the share text
    expect(url).toContain("Lv35");
    expect(url).toContain("GitHubKingdom");
  });

  it("produces a decodable URL", () => {
    const url = generateShareUrl({
      character: mockCharacter,
      village: mockVillage,
    });
    const textParam = url.replace(
      "https://twitter.com/intent/tweet?text=",
      ""
    );
    const decoded = decodeURIComponent(textParam);
    expect(decoded).toContain("Lv35");
    expect(decoded).toContain("#GitHubKingdom");
    expect(decoded).toContain("https://github-rpg-kingdom.com");
  });
});
