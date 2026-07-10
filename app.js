// ====== 播客搜搜 · 交互逻辑（收藏 / 标签云 / 实时 Apple API） ======
(function () {
  "use strict";

  // 分类配色（封面渐变）
  const CATEGORY_COLORS = {
    "科技": "linear-gradient(135deg,#6c5ce7,#a29bfe)",
    "商业财经": "linear-gradient(135deg,#00b894,#55efc4)",
    "文化读书": "linear-gradient(135deg,#e17055,#fab1a0)",
    "生活方式": "linear-gradient(135deg,#0984e3,#74b9ff)",
    "教育学习": "linear-gradient(135deg,#fdcb6e,#ffeaa7)",
    "历史人文": "linear-gradient(135deg,#636e72,#b2bec3)",
    "健康心理": "linear-gradient(135deg,#e84393,#fd79a8)",
    "艺术音乐": "linear-gradient(135deg,#d63031,#ff7675)"
  };
  function coverStyle(category) {
    return CATEGORY_COLORS[category] || "linear-gradient(135deg,#6c5ce7,#a29bfe)";
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));
  }

  // ---------- 收藏（localStorage） ----------
  const FAV_KEY = "podcast_favs_v1";
  let FAVS = {}; // favKey -> 归一化播客对象
  function loadFavs() {
    try { FAVS = JSON.parse(localStorage.getItem(FAV_KEY)) || {}; }
    catch (e) { FAVS = {}; }
  }
  function saveFavs() {
    try { localStorage.setItem(FAV_KEY, JSON.stringify(FAVS)); } catch (e) {}
  }
  function favKeyOf(p) { return p.source + ":" + p.id; }
  function isFav(p) { return !!FAVS[favKeyOf(p)]; }
  function toggleFav(p) {
    const k = favKeyOf(p);
    if (FAVS[k]) { delete FAVS[k]; toast("已取消收藏"); }
    else { FAVS[k] = p; toast("已加入收藏 ♥"); }
    saveFavs();
    updateFavCount();
    // 同步当前视图里的按钮状态
    document.querySelectorAll('.fav-btn[data-key="' + cssEscape(k) + '"]').forEach(b => {
      b.classList.toggle("on", !!FAVS[k]);
      b.textContent = FAVS[k] ? "♥" : "♡";
    });
    if (state.showFavs) render();
  }
  function cssEscape(s) { return s.replace(/["\\]/g, "\\$&"); }
  function updateFavCount() {
    const n = Object.keys(FAVS).length;
    $("favCount").textContent = n;
    $("favBtn").classList.toggle("active", state.showFavs);
  }

  // ---------- 归一化：本地示例数据 ----------
  function normalizeLocal(p) {
    return {
      source: "local", id: String(p.id), title: p.title, author: p.author,
      category: p.category, desc: p.desc, tags: p.tags.slice(),
      cover: { type: "emoji", emoji: p.cover },
      listeners: p.listeners, rating: p.rating, episodes: p.episodes,
      avgMin: p.avgMin, updated: p.updated
    };
  }
  const LOCAL_DATA = PODCASTS.map(normalizeLocal);

  // ---------- 归一化：Apple 实时数据 ----------
  function bigImage(url) {
    if (!url) return url;
    return url.replace(/\/\d+x\d+bb\.(png|jpg)$/i, "/600x600bb.$1");
  }
  function normalizeLiveSearch(r) {
    const genres = (r.genres || []).filter(Boolean);
    const title = r.collectionName || r.trackName || "未命名播客";
    return {
      source: "live", id: String(r.collectionId), title: title, author: r.artistName || "未知作者",
      category: genres[0] || "其他", desc: "类型：" + genres.join("、"),
      tags: genres.slice(),
      cover: { type: "image", url: bigImage(r.artworkUrl600 || r.artworkUrl100) },
      listeners: null, rating: null, episodes: (r.trackCount != null ? r.trackCount : null),
      avgMin: null, updated: (r.releaseDate || "").slice(0, 10)
    };
  }
  function normalizeLiveTop(e) {
    const cat = (e.category && e.category.attributes && e.category.attributes.label) || "其他";
    const imgs = e["im:image"] || [];
    const last = imgs[imgs.length - 1];
    return {
      source: "live", id: String(e.id.attributes["im:id"]), title: e["im:name"].label,
      author: e["im:artist"].label, category: cat,
      desc: (e.summary && e.summary.label) || "",
      tags: [cat],
      cover: { type: "image", url: bigImage(last ? last.label : "") },
      listeners: null, rating: null, episodes: null,
      avgMin: null, updated: (e["im:releaseDate"] && e["im:releaseDate"].attributes && e["im:releaseDate"].attributes.label) || ""
    };
  }

  // ---------- 状态 ----------
  const state = {
    source: "local",      // local | live
    keyword: "",
    category: "",
    author: "",
    activeTag: "",
    sort: "listeners-desc",
    showFavs: false
  };

  let LIVE_DATA = [];        // 当前实时数据集（归一化）
  let BY_KEY = {};           // favKey -> 当前渲染对象（用于点击详情）
  let liveController = null; // 用于取消进行中的请求

  // ---------- DOM ----------
  const $ = (id) => document.getElementById(id);
  const grid = $("grid");
  const emptyState = $("emptyState");
  const resultCount = $("resultCount");
  const categoryFilter = $("categoryFilter");
  const authorFilter = $("authorFilter");
  const sortSelect = $("sortSelect");
  const searchInput = $("searchInput");
  const clearSearch = $("clearSearch");
  const resetBtn = $("resetBtn");
  const modal = $("modal");
  const modalBody = $("modalBody");
  const tagCloud = $("tagCloud");
  const loading = $("loading");
  const toastEl = $("toast");
  const liveHint = $("liveHint");
  const activeTagLabel = $("activeTagLabel");
  const favBtn = $("favBtn");

  // ---------- 收藏计数初始化 ----------
  loadFavs();
  updateFavCount();

  // ---------- 构建分类 chips / 作者下拉 / 标签云（基于当前数据源） ----------
  function activeBase() { return state.source === "live" ? LIVE_DATA : LOCAL_DATA; }

  function rebuildFacets() {
    const base = activeBase();
    // 分类
    const cats = [...new Set(base.map(p => p.category))];
    categoryFilter.innerHTML = "";
    const allChip = document.createElement("button");
    allChip.className = "chip" + (state.category === "" ? " active" : "");
    allChip.textContent = "全部";
    allChip.addEventListener("click", () => { state.category = ""; rebuildFacets(); render(); });
    categoryFilter.appendChild(allChip);
    cats.forEach(cat => {
      const chip = document.createElement("button");
      chip.className = "chip" + (state.category === cat ? " active" : "");
      chip.textContent = cat;
      chip.addEventListener("click", () => { state.category = cat; rebuildFacets(); render(); });
      categoryFilter.appendChild(chip);
    });

    // 作者
    const authors = [...new Set(base.map(p => p.author))].sort((a, b) => a.localeCompare(b, "zh"));
    authorFilter.innerHTML = '<option value="">全部作者</option>';
    authors.forEach(a => {
      const opt = document.createElement("option");
      opt.value = a; opt.textContent = a;
      authorFilter.appendChild(opt);
    });
    authorFilter.value = state.author;

    // 标签云（按频率）
    const counts = {};
    base.forEach(p => p.tags.forEach(t => { counts[t] = (counts[t] || 0) + 1; }));
    const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    const maxC = entries.length ? entries[0][1] : 1;
    const minC = entries.length ? entries[entries.length - 1][1] : 1;
    tagCloud.innerHTML = "";
    if (!entries.length) return;
    entries.forEach(([tag, c]) => {
      const ratio = maxC === minC ? 1 : (c - minC) / (maxC - minC);
      const size = 13 + Math.round(ratio * 9); // 13~22px
      const op = 0.6 + ratio * 0.4;
      const btn = document.createElement("button");
      btn.className = "tcil" + (state.activeTag === tag ? " active" : "");
      btn.textContent = tag;
      btn.style.fontSize = size + "px";
      btn.style.opacity = op.toFixed(2);
      btn.addEventListener("click", () => {
        state.activeTag = state.activeTag === tag ? "" : tag;
        rebuildFacets(); render();
      });
      tagCloud.appendChild(btn);
    });
  }

  // ---------- 筛选 + 排序 ----------
  function getFiltered() {
    const base = state.showFavs ? Object.values(FAVS) : activeBase();
    const kw = state.keyword.toLowerCase();
    let list = base.filter(p => {
      if (!state.showFavs) {
        if (state.category && p.category !== state.category) return false;
        if (state.author && p.author !== state.author) return false;
        if (state.activeTag && !p.tags.includes(state.activeTag)) return false;
      }
      if (kw) {
        const hay = (p.title + " " + p.author + " " + p.desc + " " + p.tags.join(" ")).toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });

    const sorters = {
      "listeners-desc": (a, b) => (b.listeners || 0) - (a.listeners || 0),
      "listeners-asc": (a, b) => (a.listeners || 0) - (b.listeners || 0),
      "rating-desc": (a, b) => (b.rating || 0) - (a.rating || 0),
      "episodes-desc": (a, b) => (b.episodes || 0) - (a.episodes || 0),
      "updated-desc": (a, b) => String(b.updated).localeCompare(String(a.updated)),
      "title-asc": (a, b) => a.title.localeCompare(b.title, "zh")
    };
    list.sort(sorters[state.sort] || sorters["listeners-desc"]);
    return list;
  }

  function fmtListeners(n) {
    if (n == null) return "—";
    return n >= 100 ? (n / 100).toFixed(1) + " 亿" : n + " 万";
  }

  // ---------- 封面 HTML ----------
  function coverHTML(p, isModal) {
    const grad = coverStyle(p.category);
    const fav = isFav(p);
    const favBtnHTML = `<button class="fav-btn${fav ? " on" : ""}" data-key="${esc(favKeyOf(p))}" title="收藏">${fav ? "♥" : "♡"}</button>`;
    if (p.cover.type === "image" && p.cover.url) {
      return `<div class="card-cover" style="background:${grad}">
        <img src="${esc(p.cover.url)}" alt="" loading="lazy" onerror="this.style.display='none'"/>
        <span class="cover-fallback" style="opacity:0">${esc(p.title.slice(0,1))}</span>
        ${favBtnHTML}
      </div>`;
    }
    return `<div class="card-cover" style="background:${grad}">
      <span class="cover-fallback">${esc(p.cover.emoji || p.title.slice(0,1))}</span>
      ${favBtnHTML}
    </div>`;
  }

  function cardHTML(p) {
    const liveBadge = p.source === "live" ? '<span class="tag-live">实时</span>' : "";
    const hot = p.listeners != null
      ? `<span class="tag-hot">🔥 ${fmtListeners(p.listeners)} 听众</span>` : "";
    return `
      <article class="card" data-key="${esc(favKeyOf(p))}">
        ${coverHTML(p, false)}
        <div class="card-body">
          <h3 class="card-title">${esc(p.title)}</h3>
          <div class="card-author">${esc(p.author)}</div>
          <div class="card-meta">
            <span class="tag-cat">${esc(p.category)}</span>
            ${liveBadge}${hot}
          </div>
          <p class="card-desc">${esc(p.desc)}</p>
          <div class="card-foot">
            <span>${p.rating != null ? "⭐ " + p.rating.toFixed(1) : "—"}</span>
            <span>${p.episodes != null ? p.episodes + " 期" : "期数未知"}</span>
          </div>
        </div>
      </article>`;
  }

  // ---------- 渲染 ----------
  function render() {
    BY_KEY = {};
    const list = getFiltered();
    list.forEach(p => { BY_KEY[favKeyOf(p)] = p; });

    resultCount.textContent = state.showFavs
      ? `我的收藏 · 共 ${list.length} 档`
      : `共 ${list.length} 档播客`;
    const hasFilter = !state.showFavs && (state.keyword || state.category || state.author || state.activeTag);
    resetBtn.hidden = !hasFilter;

    if (state.activeTag) {
      activeTagLabel.hidden = false;
      activeTagLabel.innerHTML = '当前标签：<b>' + esc(state.activeTag) + '</b>（点击取消）';
    } else {
      activeTagLabel.hidden = true;
    }

    if (list.length === 0) {
      grid.innerHTML = "";
      emptyState.hidden = false;
      emptyState.querySelector("p").textContent = state.showFavs
        ? "还没有收藏任何播客，点卡片上的 ♡ 即可收藏。"
        : "没有匹配的播客，换个关键词或筛选条件试试？";
      return;
    }
    emptyState.hidden = true;
    grid.innerHTML = list.map(cardHTML).join("");

    [...grid.children].forEach(card => {
      const key = card.dataset.key;
      card.addEventListener("click", (e) => {
        if (e.target.closest(".fav-btn")) return; // 收藏按钮不触发详情
        openModal(BY_KEY[key]);
      });
      const fb = card.querySelector(".fav-btn");
      if (fb) fb.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleFav(BY_KEY[key]);
      });
    });
  }

  // ---------- 详情弹窗 ----------
  function openModal(p) {
    if (!p) return;
    const fav = isFav(p);
    const liveBadge = p.source === "live" ? '<span class="tag-live">实时</span>' : "";
    const hot = p.listeners != null
      ? `<span class="tag-hot">🔥 ${fmtListeners(p.listeners)} 听众</span>` : "";
    const coverInner = p.cover.type === "image" && p.cover.url
      ? `<img src="${esc(p.cover.url)}" alt="" onerror="this.style.display='none'"/><span class="cover-fallback" style="opacity:0">${esc(p.title.slice(0,1))}</span>`
      : `<span class="cover-fallback">${esc(p.cover.emoji || p.title.slice(0,1))}</span>`;
    modalBody.innerHTML = `
      <div class="m-cover" style="background:${coverStyle(p.category)}">${coverInner}</div>
      <div class="m-content">
        <h2>${esc(p.title)}</h2>
        <p class="m-author">主播 / 作者：${esc(p.author)}</p>
        <button class="sub-btn${fav ? " on" : ""}" data-key="${esc(favKeyOf(p))}">${fav ? "♥ 已订阅" : "♡ 订阅"}</button>
        <div class="m-badges">
          <span class="tag-cat">${esc(p.category)}</span>
          ${liveBadge}${hot}
        </div>
        <p class="m-desc">${esc(p.desc)}</p>
        <div class="m-stats">
          <div class="m-stat"><div class="k">听众热度</div><div class="v">${fmtListeners(p.listeners)}</div></div>
          <div class="m-stat"><div class="k">评分</div><div class="v">${p.rating != null ? "⭐ " + p.rating.toFixed(1) : "—"}</div></div>
          <div class="m-stat"><div class="k">已发布</div><div class="v">${p.episodes != null ? p.episodes + " 期" : "未知"}</div></div>
          <div class="m-stat"><div class="k">单集均长</div><div class="v">${p.avgMin != null ? p.avgMin + " 分钟" : "—"}</div></div>
        </div>
        <div class="m-stats" style="grid-template-columns:1fr 1fr;margin-top:-6px">
          <div class="m-stat"><div class="k">最近更新</div><div class="v">${esc(p.updated || "—")}</div></div>
          <div class="m-stat"><div class="k">标签数</div><div class="v">${p.tags.length}</div></div>
        </div>
        <div class="m-tags">
          ${p.tags.map(t => `<span class="m-tag" data-tag="${esc(t)}">#${esc(t)}</span>`).join("")}
        </div>
      </div>`;

    const subBtn = modalBody.querySelector(".sub-btn");
    subBtn.addEventListener("click", () => toggleFavState(p, subBtn));
    modalBody.querySelectorAll(".m-tag").forEach(t => {
      t.addEventListener("click", () => {
        closeModal();
        state.activeTag = t.dataset.tag;
        if (state.showFavs) { state.showFavs = false; favBtn.classList.remove("active"); }
        rebuildFacets(); render();
      });
    });

    modal.hidden = false;
    document.body.style.overflow = "hidden";
  }
  function toggleFavState(p, btn) {
    toggleFav(p);
    const on = isFav(p);
    btn.classList.toggle("on", on);
    btn.textContent = on ? "♥ 已订阅" : "♡ 订阅";
  }

  function closeModal() { modal.hidden = true; document.body.style.overflow = ""; }
  modal.addEventListener("click", (e) => { if (e.target.hasAttribute("data-close")) closeModal(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !modal.hidden) closeModal(); });

  // ---------- Toast ----------
  let toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.hidden = true; }, 1800);
  }

  // ---------- 实时 API ----------
  function setLoading(on) { loading.hidden = !on; }

  async function fetchLive(keyword) {
    if (liveController) liveController.abort();
    liveController = new AbortController();
    setLoading(true);
    const term = keyword.trim();
    const url = term
      ? "https://itunes.apple.com/search?media=podcast&term=" + encodeURIComponent(term) + "&country=CN&limit=40"
      : "https://itunes.apple.com/cn/rss/toppodcasts/limit=40/json";
    try {
      const res = await fetch(url, { signal: liveController.signal });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      const raw = term ? data.results : (data.feed && data.feed.entry) || [];
      LIVE_DATA = (term ? raw.map(normalizeLiveSearch) : raw.map(normalizeLiveTop)).filter(Boolean);
      // 数据集变更，重置分类/作者/标签筛选
      state.category = ""; state.author = ""; state.activeTag = "";
      liveHint.hidden = false;
      rebuildFacets();
      render();
    } catch (err) {
      if (err.name === "AbortError") return; // 被新请求取代
      toast("实时数据加载失败，已切回示例数据");
      setSource("local");
    } finally {
      setLoading(false);
    }
  }

  // 实时数据没有听众/评分字段，隐藏对应排序项
  function applySortOptions() {
    const hideForLive = { "listeners-desc": 1, "listeners-asc": 1, "rating-desc": 1 };
    [...sortSelect.options].forEach(o => {
      o.disabled = state.source === "live" && hideForLive[o.value];
    });
    if (state.source === "live" && hideForLive[state.sort]) {
      state.sort = "episodes-desc";
      sortSelect.value = "episodes-desc";
    }
  }

  function setSource(src) {
    state.source = src;
    $("sourceLocal").classList.toggle("active", src === "local");
    $("sourceLive").classList.toggle("active", src === "live");
    liveHint.hidden = src !== "live";
    state.category = ""; state.author = ""; state.activeTag = "";
    applySortOptions();
    rebuildFacets();
    if (src === "live") fetchLive(state.keyword);
    else render();
  }

  // ---------- 事件绑定 ----------
  searchInput.addEventListener("input", (e) => {
    state.keyword = e.target.value.trim();
    clearSearch.hidden = state.keyword === "";
    if (state.source === "live") {
      // 防抖
      clearTimeout(searchInput._t);
      searchInput._t = setTimeout(() => fetchLive(state.keyword), 350);
    } else {
      render();
    }
  });
  clearSearch.addEventListener("click", () => {
    searchInput.value = ""; state.keyword = ""; clearSearch.hidden = true; searchInput.focus();
    if (state.source === "live") fetchLive(""); else render();
  });
  authorFilter.addEventListener("change", (e) => { state.author = e.target.value; render(); });
  sortSelect.addEventListener("change", (e) => { state.sort = e.target.value; render(); });
  resetBtn.addEventListener("click", () => {
    state.keyword = ""; state.category = ""; state.author = ""; state.activeTag = "";
    searchInput.value = ""; clearSearch.hidden = true;
    authorFilter.value = "";
    rebuildFacets(); render();
  });
  favBtn.addEventListener("click", () => {
    state.showFavs = !state.showFavs;
    favBtn.classList.toggle("active", state.showFavs);
    render();
  });
  $("sourceLocal").addEventListener("click", () => setSource("local"));
  $("sourceLive").addEventListener("click", () => setSource("live"));

  // ---------- 初始化 ----------
  applySortOptions();
  rebuildFacets();
  render();
})();
