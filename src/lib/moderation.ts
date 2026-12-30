export type ModerationStatus = "approved" | "pending" | "spam";

export type ModerationResult = {
  allowed: boolean;
  status: ModerationStatus;
  score: number;
  flags: string[];
  matchedWords: string[];
};

const DEFAULT_NSFW_WORDS = [
  "anal", "asshole", "bdsm", "bitch", "boobs", "cock", "cum", "cunt", "dick",
  "erection", "erotic", "erotica", "fuck", "fucker", "fucking", "hardcore",
  "hentai", "incest", "masturbate", "milf", "nude", "nudity", "onlyfans",
  "orgasm", "orgy", "penis", "porn", "porno", "pornography", "pussy", "rape",
  "rapist", "sex", "sexual", "sexy", "shit", "slut", "stripper", "teenporn",
  "threesome", "tits", "vagina", "xxx"
];

const DEFAULT_NSFW_PHRASES = [
  "adult content", "cam girl", "camgirl", "explicit content", "incest porn",
  "live sex", "nsfw", "nude pics", "nudes", "only fans", "porn video",
  "rape porn", "send nudes", "sex chat", "teen porn"
];

const LEET_MAP: Record<string, string> = {
  "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "8": "b",
  "@": "a", $: "s", "!": "i", "+": "t", "|": "l", "<": "k", "^": "a"
};

function getListFromEnv(name: string): string[] {
  const raw = process.env[name];

  if (!raw) {
    return [];
  }

  return raw
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

function getNsfwWords(): string[] {
  return [...new Set([...DEFAULT_NSFW_WORDS, ...getListFromEnv("NSFW_WORDS")])];
}

function getNsfwPhrases(): string[] {
  return [...new Set([...DEFAULT_NSFW_PHRASES, ...getListFromEnv("NSFW_PHRASES")])];
}

function normalizeText(input: string): {
  spaced: string;
  compact: string;
  tokens: string[];
} {
  // Drop sentence-ending "!" so "word!" is not read as "wordi".
  const lowered = input.toLowerCase().replace(/!+(?![a-z0-9])/g, " ");

  const mapped = Array.from(lowered)
    .map((char) => LEET_MAP[char] ?? char)
    .join("");

  const normalized = mapped
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\u200b-\u200d\ufeff]/g, "");

  const spaced = normalized.replace(/[^a-z0-9]+/g, " ").trim();
  const compact = normalized.replace(/[^a-z0-9]+/g, "");
  const tokens = spaced.split(/\s+/).filter(Boolean);

  return { spaced, compact, tokens };
}

export function moderateComment(body: string, authorName = ""): ModerationResult {
  const combined = `${authorName}\n${body}`;
  const normalized = normalizeText(combined);

  const words = getNsfwWords();
  const phrases = getNsfwPhrases();

  const tokenSet = new Set(normalized.tokens);
  const matchedWords = new Set<string>();
  const flags: string[] = [];

  let score = 0;

  for (const word of words) {
    if (!word) continue;

    if (tokenSet.has(word)) {
      score += 3;
      matchedWords.add(word);
      flags.push(`exact_word:${word}`);
      continue;
    }

    // Embedded matching can cause false positives, so only use it for
    // reasonably long words.
    if (word.length >= 4 && normalized.compact.includes(word)) {
      score += 2;
      matchedWords.add(word);
      flags.push(`embedded_word:${word}`);
    }
  }

  for (const phrase of phrases) {
    if (!phrase) continue;

    const normalizedPhrase = normalizeText(phrase).compact;

    if (normalizedPhrase && normalized.compact.includes(normalizedPhrase)) {
      score += 3;
      flags.push(`phrase:${phrase}`);
    }
  }

  const urls = combined.match(/https?:\/\/\S+/gi) ?? [];

  if (urls.length > 2) {
    score += 2;
    flags.push("too_many_links");
  }

  if (/(.)\1{6,}/.test(combined)) {
    score += 1;
    flags.push("repeated_characters");
  }

  const uppercaseCount = combined.match(/[A-Z]/g)?.length ?? 0;
  const uppercaseRatio = uppercaseCount / Math.max(1, combined.length);

  if (combined.length > 20 && uppercaseRatio > 0.6) {
    score += 1;
    flags.push("excessive_uppercase");
  }

  let status: ModerationStatus = "approved";

  if (score >= 6) {
    status = "spam";
  } else if (score >= 2) {
    status = "pending";
  }

  return {
    allowed: status !== "spam",
    status,
    score,
    flags,
    matchedWords: Array.from(matchedWords)
  };
}
