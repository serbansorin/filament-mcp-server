import * as cheerio from "cheerio";

export interface DocPage {
  title: string;
  url: string;
  content: string;
  sections: DocSection[];
}

export interface DocSection {
  title: string;
  content: string;
  codeExamples: string[];
}

export interface DocIndex {
  version: string;
  pages: Map<string, DocPage>;
  lastIndexed: Date;
}

export interface DiscoveredDocRoute {
  category: string;
  section: string;
  url: string;
}

export interface SearchDocMatch {
  title: string;
  url: string;
  sectionTitle: string;
  snippet: string;
}

interface CacheEntry {
  expiresAt: number;
  page: DocPage;
}

const DOCS_BASE_URL = "https://filamentphp.com/docs";
const CACHE_TTL_MS = 5 * 60 * 1000;
const FETCH_TIMEOUT_MS = 12_000;
const pageCache = new Map<string, CacheEntry>();

function getCacheKey(version: string, category: string, section: string): string {
  return `${version}|${category}|${section}`;
}

function normalizeSegment(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/^\/+|\/+$/g, "");
}

async function fetchHtml(url: string): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      headers: { "User-Agent": "Filament-MCP-Server/1.0" },
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status} for ${url}`);
    }

    return await response.text();
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchDocPage(version: string, category: string, section: string): Promise<DocPage | null> {
  const normalizedVersion = normalizeSegment(version);
  const normalizedCategory = normalizeSegment(category);
  const normalizedSection = normalizeSegment(section);
  const cacheKey = getCacheKey(normalizedVersion, normalizedCategory, normalizedSection);
  const now = Date.now();
  const cached = pageCache.get(cacheKey);

  if (cached && cached.expiresAt > now) {
    return cached.page;
  }

  const url = `${DOCS_BASE_URL}/${normalizedVersion}/${normalizedCategory}/${normalizedSection}`;

  try {
    const html = await fetchHtml(url);
    const page = parseDocPage(html, url);
    pageCache.set(cacheKey, { page, expiresAt: now + CACHE_TTL_MS });
    return page;
  } catch {
    return null;
  }
}

export function parseDocPage(html: string, url: string): DocPage {
  const $ = cheerio.load(html);
  const title = $("h1").first().text().trim() || $("title").text().replace(" - Filament", "").trim();
  let mainContent = $("main").first();
  if (!mainContent.length) {
    mainContent = $("article").first();
  }
  if (!mainContent.length) {
    mainContent = $(".prose").first();
  }

  if (!mainContent.length) {
    mainContent = $("body").first();
  }
  
  const sections: DocSection[] = [];
  const headings = mainContent.find("h2, h3");
  
  headings.each((_, heading) => {
    const $heading = $(heading);
    const sectionTitle = $heading.text().trim();
    let content = "";
    let $next = $heading.next();
    while ($next.length && !$next.is("h2, h3")) {
      content += $next.text() + "\n";
      $next = $next.next();
    }
    const codeExamples: string[] = [];
    $heading.nextUntil("h2, h3").find("pre code").each((_, code) => {
      codeExamples.push($(code).text());
    });
    sections.push({ title: sectionTitle, content: content.trim(), codeExamples });
  });

  if (sections.length === 0) {
    const codeExamples: string[] = [];
    mainContent.find("pre code").each((_, code) => {
      codeExamples.push($(code).text());
    });
    sections.push({ title, content: mainContent.text().trim(), codeExamples });
  }

  const pageText = mainContent.text().trim();
  return {
    title: title || "Filament Documentation",
    url,
    content: pageText || "No readable content extracted from documentation page.",
    sections,
  };
}

export function getDocUrl(version: string, category: string, section: string): string {
  return `${DOCS_BASE_URL}/${normalizeSegment(version)}/${normalizeSegment(category)}/${normalizeSegment(section)}`;
}

export function getAvailableDocUrls(version: "v4" | "v5"): string[] {
  const urls: string[] = [];
  const versions = { v4: "4.x", v5: "5.x" };
  const categories = ["introduction", "resources", "forms", "tables", "actions"];
  const sections = ["overview", "text-input", "select", "repeater", "columns", "filters"];
  for (const cat of categories) {
    for (const sec of sections) {
      urls.push(`${DOCS_BASE_URL}/${versions[version]}/${cat}/${sec}`);
    }
  }
  return urls;
}

export async function discoverDocRoutes(version: "4.x" | "5.x"): Promise<DiscoveredDocRoute[]> {
  const docsRootUrl = `${DOCS_BASE_URL}/${version}`;

  try {
    const html = await fetchHtml(docsRootUrl);
    const $ = cheerio.load(html);
    const routes = new Map<string, DiscoveredDocRoute>();

    $("a[href]").each((_, link) => {
      const href = $(link).attr("href");
      if (!href) {
        return;
      }

      const absolute = href.startsWith("http") ? href : `https://filamentphp.com${href}`;
      const routeMatch = absolute.match(new RegExp(`/docs/${version}/([^/#?]+)/([^/#?]+)`));

      if (!routeMatch) {
        return;
      }

      const category = normalizeSegment(routeMatch[1]);
      const section = normalizeSegment(routeMatch[2]);
      const key = `${category}/${section}`;

      routes.set(key, {
        category,
        section,
        url: getDocUrl(version, category, section),
      });
    });

    return Array.from(routes.values());
  } catch {
    return [];
  }
}

export async function searchDocs(query: string, version: "4.x" | "5.x", maxResults = 5): Promise<SearchDocMatch[]> {
  const normalizedQuery = query.trim().toLowerCase();
  if (!normalizedQuery) {
    return [];
  }

  const discoveredRoutes = await discoverDocRoutes(version);
  const staticUrls = getAvailableDocUrls(version === "4.x" ? "v4" : "v5").map((url) => {
    const match = url.match(new RegExp(`/docs/${version}/([^/#?]+)/([^/#?]+)`));
    if (!match) {
      return null;
    }

    return {
      category: normalizeSegment(match[1]),
      section: normalizeSegment(match[2]),
      url,
    } satisfies DiscoveredDocRoute;
  }).filter((route): route is DiscoveredDocRoute => Boolean(route));

  const routeMap = new Map<string, DiscoveredDocRoute>();
  for (const route of [...discoveredRoutes, ...staticUrls]) {
    routeMap.set(`${route.category}/${route.section}`, route);
  }

  const rankedRoutes = Array.from(routeMap.values())
    .map((route) => {
      const haystack = `${route.category} ${route.section}`;
      const score = haystack.includes(normalizedQuery) ? 2 : normalizedQuery.split(/\s+/).some((t) => haystack.includes(t)) ? 1 : 0;
      return { route, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.route);

  const candidates = rankedRoutes.length > 0 ? rankedRoutes.slice(0, 12) : Array.from(routeMap.values()).slice(0, 12);
  const matches: SearchDocMatch[] = [];

  for (const candidate of candidates) {
    const doc = await fetchDocPage(version, candidate.category, candidate.section);
    if (!doc) {
      continue;
    }

    for (const section of doc.sections) {
      const sectionText = `${section.title}\n${section.content}`.toLowerCase();
      if (!sectionText.includes(normalizedQuery)) {
        continue;
      }

      const content = section.content.replace(/\s+/g, " ");
      const lowerContent = content.toLowerCase();
      const queryIndex = lowerContent.indexOf(normalizedQuery);
      const start = Math.max(0, queryIndex - 80);
      const end = Math.min(content.length, queryIndex + normalizedQuery.length + 120);
      const snippet = content.slice(start, end).trim();

      matches.push({
        title: doc.title,
        url: doc.url,
        sectionTitle: section.title,
        snippet,
      });

      if (matches.length >= maxResults) {
        return matches;
      }
    }
  }

  return matches;
}
