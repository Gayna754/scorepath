(() => {
  "use strict";

  const API = "https://api.github.com";
  const TRACK_KEY = "scorepath-tracked-issues-v1";
  const REPO_CACHE_KEY = "scorepath-repo-cache-v1";
  const CACHE_TTL = 12 * 60 * 60 * 1000;
  const statuses = [
    ["saved", "Saved"],
    ["checking", "Checking fit"],
    ["working", "Working on it"],
    ["pr-open", "PR open"],
    ["merged", "Merged"],
  ];

  const $ = (selector) => document.querySelector(selector);
  const searchForm = $("#issue-search");
  const resultBox = $("#issue-results");
  const trackedBox = $("#tracked-issues");
  const searchButton = $("#find-issues");
  let latestIssues = [];

  function loadJson(key, fallback) {
    try {
      const value = JSON.parse(localStorage.getItem(key) || "null");
      return value ?? fallback;
    } catch {
      return fallback;
    }
  }

  function saveJson(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function safeGitHubUrl(value) {
    try {
      const url = new URL(value);
      return url.protocol === "https:" && url.hostname === "github.com" ? url.href : "https://github.com";
    } catch {
      return "https://github.com";
    }
  }

  function setStatus(message, isError = false) {
    const status = $("#radar-status");
    status.textContent = message;
    status.classList.toggle("error", isError);
  }

  function relativeDays(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "recently";
    const days = Math.max(0, Math.floor((Date.now() - date.getTime()) / 86400000));
    if (days === 0) return "today";
    if (days === 1) return "yesterday";
    return `${days} days ago`;
  }

  function repoName(issue) {
    const parts = (issue.repository_url || "").split("/");
    return parts.slice(-2).join("/") || "GitHub repository";
  }

  function repoUrl(issue) {
    const parts = (issue.repository_url || "").split("/");
    return parts.length >= 2 ? `https://github.com/${parts.slice(-2).join("/")}` : "https://github.com";
  }

  function makeElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function createIssueCard(issue, repository) {
    const card = makeElement("article", "issue-card");
    const title = makeElement("h3", "issue-title");
    const titleLink = makeElement("a", "", issue.title || "Untitled issue");
    titleLink.href = safeGitHubUrl(issue.html_url);
    titleLink.target = "_blank";
    titleLink.rel = "noopener noreferrer";
    title.append(titleLink);

    const metadata = makeElement("div", "issue-meta");
    const repoLink = makeElement("a", "", repoName(issue));
    repoLink.href = safeGitHubUrl(repoUrl(issue));
    repoLink.target = "_blank";
    repoLink.rel = "noopener noreferrer";
    const repoStats = repository
      ? `${Number(repository.stargazers_count || 0).toLocaleString()} stars · ${repository.language || "language not set"}`
      : "Repository details unavailable";
    metadata.append(repoLink, document.createTextNode(` · ${repoStats} · updated ${relativeDays(issue.updated_at)}`));

    const labels = makeElement("div", "badges");
    for (const label of (issue.labels || []).slice(0, 4)) {
      labels.append(makeElement("span", "badge", label.name || "label"));
    }

    const body = makeElement("p", "issue-body", issue.body || "No issue description provided. Open the issue to review its discussion and acceptance criteria.");
    const actions = makeElement("div", "issue-actions");
    const trackButton = makeElement("button", "secondary", "Track this issue");
    trackButton.type = "button";
    trackButton.addEventListener("click", () => trackIssue(issue, repository));
    actions.append(trackButton);

    card.append(title, metadata, labels, body, actions);
    return card;
  }

  function renderSearchResults(issues, repositories) {
    resultBox.replaceChildren();
    if (!issues.length) {
      resultBox.append(makeElement("div", "empty", "No matching open issues came back. Try another language, label, or topic."));
      return;
    }

    for (const issue of issues) {
      const repository = repositories.get(issue.repository_url);
      resultBox.append(createIssueCard(issue, repository));
    }
  }

  async function getRepositoryDetails(issueList) {
    const cached = loadJson(REPO_CACHE_KEY, {});
    const now = Date.now();
    for (const [url, entry] of Object.entries(cached)) {
      if (!entry?.savedAt || now - entry.savedAt >= CACHE_TTL) delete cached[url];
    }
    const result = new Map();
    const unique = [...new Map(issueList.map((issue) => [issue.repository_url, issue])).values()].slice(0, 10);
    const missing = unique.filter((issue) => {
      const entry = cached[issue.repository_url];
      if (entry && now - entry.savedAt < CACHE_TTL) {
        result.set(issue.repository_url, entry.data);
        return false;
      }
      return true;
    });

    const fetched = await Promise.allSettled(missing.map(async (issue) => {
      const response = await fetch(issue.repository_url, {
        headers: { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" },
      });
      if (!response.ok) throw new Error(`Repository details unavailable (${response.status})`);
      const data = await response.json();
      cached[issue.repository_url] = { savedAt: now, data };
      result.set(issue.repository_url, data);
    }));

    saveJson(REPO_CACHE_KEY, cached);
    return { result, failed: fetched.filter((item) => item.status === "rejected").length };
  }

  function makeSearchQuery() {
    const language = $("#issue-language").value;
    const label = $("#issue-label").value;
    const freshness = Number($("#issue-freshness").value);
    const keywords = $("#issue-keywords").value.trim().replace(/[\r\n]+/g, " ").slice(0, 60);
    const query = ["is:issue", "is:open", "no:assignee", `label:\"${label}\"`];
    if (language !== "Any") query.push(`language:\"${language}\"`);
    if (freshness > 0) {
      const date = new Date(Date.now() - freshness * 86400000).toISOString().slice(0, 10);
      query.push(`updated:>=${date}`);
    }
    if (keywords) query.push(`in:title,body ${keywords}`);
    return query.join(" ");
  }

  async function searchIssues(event) {
    event.preventDefault();
    searchButton.disabled = true;
    resultBox.replaceChildren();
    setStatus("Searching recent, unassigned public issues…");
    const query = makeSearchQuery();
    const endpoint = `${API}/search/issues?q=${encodeURIComponent(query)}&sort=updated&order=desc&per_page=15`;

    try {
      const response = await fetch(endpoint, {
        headers: { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" },
      });
      if (response.status === 403 || response.status === 429) {
        throw new Error("GitHub’s public search limit was reached. Wait a minute and try again.");
      }
      if (!response.ok) throw new Error(`GitHub returned HTTP ${response.status}. Try a simpler search.`);

      const data = await response.json();
      latestIssues = (data.items || []).filter((issue) => issue.pull_request == null);
      if (!latestIssues.length) {
        renderSearchResults([], new Map());
        setStatus("No issues matched those filters.");
        return;
      }

      setStatus(`Checking recent activity for ${latestIssues.length} matching issues…`);
      const { result: repositories, failed } = await getRepositoryDetails(latestIssues);
      const minStars = Number($("#issue-stars").value);
      const rankedIssues = latestIssues.filter((issue) => {
        if (!minStars) return true;
        const repository = repositories.get(issue.repository_url);
        return repository && !repository.archived && Number(repository.stargazers_count || 0) >= minStars;
      });
      renderSearchResults(rankedIssues, repositories);
      const rateRemaining = response.headers.get("X-RateLimit-Remaining");
      const rateHint = rateRemaining ? ` GitHub search requests remaining this window: ${rateRemaining}.` : "";
      const detailsHint = failed ? " Some repository star counts could not be loaded." : "";
      const starHint = minStars ? ` from non-archived repositories with ${minStars.toLocaleString()}+ stars` : "";
      setStatus(`Showing ${rankedIssues.length} of ${latestIssues.length} matching issues${starHint}. Confirm each issue is still available before starting.${detailsHint}${rateHint}`);
    } catch (error) {
      setStatus(error.message || "Could not reach GitHub. Check your connection and try again.", true);
      resultBox.append(makeElement("div", "empty", "Search failed. You can still track issues you already know by opening them on GitHub and adding them to your log after a future search."));
    } finally {
      searchButton.disabled = false;
    }
  }

  function trackIssue(issue, repository) {
    const tracked = loadJson(TRACK_KEY, []);
    if (tracked.some((item) => item.id === issue.id)) {
      setStatus("That issue is already in your contribution log.");
      return;
    }
    tracked.unshift({
      id: issue.id,
      title: issue.title || "Untitled issue",
      url: safeGitHubUrl(issue.html_url),
      repo: repoName(issue),
      stars: repository?.stargazers_count ?? null,
      status: "saved",
      notes: "",
      savedAt: new Date().toISOString(),
      updatedAt: issue.updated_at || "",
    });
    saveJson(TRACK_KEY, tracked);
    renderTrackedIssues();
    setStatus("Issue added to your local contribution log.");
  }

  function renderTrackedIssues() {
    const tracked = loadJson(TRACK_KEY, []);
    trackedBox.replaceChildren();
    $("#tracked-count").textContent = `${tracked.length} tracked ${tracked.length === 1 ? "issue" : "issues"} · stored only in this browser`;

    if (!tracked.length) {
      trackedBox.append(makeElement("div", "empty", "Your log is empty. Search for a real issue, then save the ones you plan to investigate."));
      return;
    }

    for (const item of tracked) {
      const row = makeElement("article", "tracked-item");
      const titleCell = document.createElement("div");
      const link = makeElement("a", "", item.title);
      link.href = safeGitHubUrl(item.url);
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      titleCell.append(link, makeElement("span", "tracked-repo", `${item.repo}${item.stars == null ? "" : ` · ${Number(item.stars).toLocaleString()} stars`}`));

      const select = document.createElement("select");
      select.className = "field-select";
      select.setAttribute("aria-label", `Progress for ${item.title}`);
      for (const [value, label] of statuses) {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = label;
        option.selected = item.status === value;
        select.append(option);
      }
      select.addEventListener("change", () => updateTracked(item.id, { status: select.value }));

      const note = document.createElement("input");
      note.className = "note-input";
      note.type = "text";
      note.maxLength = 180;
      note.placeholder = "Next step or maintainer guidance";
      note.setAttribute("aria-label", `Private note for ${item.title}`);
      note.value = item.notes || "";
      note.addEventListener("change", () => updateTracked(item.id, { notes: note.value }));

      const remove = makeElement("button", "secondary remove-track", "Remove");
      remove.type = "button";
      remove.addEventListener("click", () => removeTracked(item.id));
      row.append(titleCell, select, note, remove);
      trackedBox.append(row);
    }
  }

  function updateTracked(id, changes) {
    const tracked = loadJson(TRACK_KEY, []).map((item) => item.id === id ? { ...item, ...changes } : item);
    saveJson(TRACK_KEY, tracked);
  }

  function removeTracked(id) {
    saveJson(TRACK_KEY, loadJson(TRACK_KEY, []).filter((item) => item.id !== id));
    renderTrackedIssues();
    setStatus("Issue removed from your local contribution log.");
  }

  function exportTracker() {
    const tracked = loadJson(TRACK_KEY, []);
    const file = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), tracked }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = "scorepath-contribution-log.json";
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  searchForm.addEventListener("submit", searchIssues);
  $("#export-tracker").addEventListener("click", exportTracker);
  renderTrackedIssues();
})();
