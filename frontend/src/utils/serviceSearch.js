/**
 * Advanced search, relevance ranking, and term highlighting utilities
 * for the university services catalog.
 */

export const normalizeText = (value) =>
  String(value || "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");

export const tokenizeQuery = (query) => {
  const normalized = normalizeText(query);
  if (!normalized) return [];
  return Array.from(new Set(normalized.split(" ").filter(Boolean)));
};

const levenshteinWithinOne = (a, b) => {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;

  let i = 0;
  let j = 0;
  let edits = 0;

  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i += 1;
      j += 1;
    } else {
      edits += 1;
      if (edits > 1) return false;
      if (a.length > b.length) {
        i += 1;
      } else if (b.length > a.length) {
        j += 1;
      } else {
        i += 1;
        j += 1;
      }
    }
  }

  if (i < a.length || j < b.length) {
    edits += 1;
  }

  return edits <= 1;
};

const hasFuzzyWordMatch = (token, text) => {
  if (token.length < 4) return false;
  const words = text.split(/[^a-z0-9\u0600-\u06ff]+/i).filter(Boolean);
  return words.some(
    (word) => word.startsWith(token) || levenshteinWithinOne(token, word),
  );
};

const scoreTokenAgainstService = (service, token) => {
  const title = normalizeText(service.title);
  const category = normalizeText(service.category);
  const department = normalizeText(service.department);
  const description = normalizeText(service.description);
  const keywords = (service.keywords || []).map(normalizeText);

  let tokenScore = 0;
  const matchedKeywords = [];

  if (title === token) {
    tokenScore += 120;
  } else if (title.startsWith(token)) {
    tokenScore += 90;
  } else if (title.split(/\s+/).some((word) => word.startsWith(token))) {
    tokenScore += 70;
  } else if (title.includes(token)) {
    tokenScore += 55;
  } else if (hasFuzzyWordMatch(token, title)) {
    tokenScore += 30;
  }

  for (const kw of keywords) {
    if (kw === token) {
      tokenScore += 80;
      matchedKeywords.push(kw);
    } else if (kw.startsWith(token) || kw.includes(token)) {
      tokenScore += 50;
      matchedKeywords.push(kw);
    } else if (hasFuzzyWordMatch(token, kw)) {
      tokenScore += 22;
      matchedKeywords.push(kw);
    }
  }

  if (category.includes(token)) {
    tokenScore += 40;
  }
  if (department.includes(token)) {
    tokenScore += 30;
  }
  if (description.includes(token)) {
    tokenScore += 22;
  } else if (hasFuzzyWordMatch(token, description)) {
    tokenScore += 10;
  }

  return { tokenScore, matchedKeywords };
};

/**
 * Scores a service against the full query string and its individual tokens.
 * Every token must match at least one searchable field (name, keywords,
 * category, department, or description).
 */
export const evaluateServiceSearch = (service, rawQuery) => {
  const normalizedQuery = normalizeText(rawQuery);
  if (!normalizedQuery) {
    return { matched: true, score: 0, matchedKeywords: [] };
  }

  const tokens = tokenizeQuery(normalizedQuery);
  const title = normalizeText(service.title);
  const keywords = (service.keywords || []).map(normalizeText);

  let totalScore = 0;
  const matchedKeywordSet = new Set();

  // Exact or substring phrase bonus
  if (title === normalizedQuery) {
    totalScore += 200;
  } else if (title.startsWith(normalizedQuery)) {
    totalScore += 140;
  } else if (title.includes(normalizedQuery)) {
    totalScore += 100;
  }

  for (const kw of keywords) {
    if (kw === normalizedQuery) {
      totalScore += 110;
      matchedKeywordSet.add(kw);
    } else if (kw.includes(normalizedQuery)) {
      totalScore += 65;
      matchedKeywordSet.add(kw);
    }
  }

  for (const token of tokens) {
    const { tokenScore, matchedKeywords } = scoreTokenAgainstService(
      service,
      token,
    );
    if (tokenScore === 0) {
      return { matched: false, score: 0, matchedKeywords: [] };
    }
    totalScore += tokenScore;
    matchedKeywords.forEach((kw) => matchedKeywordSet.add(kw));
  }

  if (service.popular) {
    totalScore += 5;
  }

  return {
    matched: true,
    score: totalScore,
    matchedKeywords: Array.from(matchedKeywordSet),
  };
};

export const filterAndSortServices = (
  services,
  { query = "", category = "All", feeType = "all", sortBy = "relevance" } = {},
) => {
  const results = [];

  for (const service of services) {
    if (category && category !== "All" && service.category !== category) {
      continue;
    }

    const fee = Number(service.fee) || 0;
    if (feeType === "free" && fee !== 0) continue;
    if (feeType === "paid" && fee === 0) continue;

    const searchResult = evaluateServiceSearch(service, query);
    if (!searchResult.matched) continue;

    results.push({
      service,
      score: searchResult.score,
      matchedKeywords: searchResult.matchedKeywords,
    });
  }

  results.sort((a, b) => {
    if (sortBy === "fee-asc") {
      return (Number(a.service.fee) || 0) - (Number(b.service.fee) || 0);
    }
    if (sortBy === "fee-desc") {
      return (Number(b.service.fee) || 0) - (Number(a.service.fee) || 0);
    }
    if (sortBy === "name-asc") {
      return a.service.title.localeCompare(b.service.title);
    }
    if (b.score !== a.score) {
      return b.score - a.score;
    }
    if (Boolean(b.service.popular) !== Boolean(a.service.popular)) {
      return b.service.popular ? 1 : -1;
    }
    return a.service.title.localeCompare(b.service.title);
  });

  return results;
};

const escapeRegExp = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Splits text into matched and unmatched segments for safe React highlighting.
 */
export const getHighlightedSegments = (text, query) => {
  const source = String(text || "");
  const tokens = tokenizeQuery(query).filter((t) => t.length >= 2);
  if (!source || tokens.length === 0) {
    return [{ text: source, highlighted: false }];
  }

  const pattern = new RegExp(
    `(${tokens.sort((a, b) => b.length - a.length).map(escapeRegExp).join("|")})`,
    "gi",
  );

  const parts = source.split(pattern);
  const lowerTokens = new Set(tokens.map((t) => t.toLowerCase()));

  return parts
    .filter((part) => part.length > 0)
    .map((part) => ({
      text: part,
      highlighted: lowerTokens.has(part.toLowerCase()),
    }));
};
