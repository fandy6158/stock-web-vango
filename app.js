

// ==================== 基础配置 ====================
const DEFAULT_CSV_CN = "./data/stocks.csv";
const DEFAULT_CSV_US = "./data/us-stocks.csv";
const DEFAULT_CSV_HK = "./data/hk-stocks.csv";   // ← 新增（本地兜底用，可有可无）
const DEFAULT_CSV = DEFAULT_CSV_CN;


const STORAGE_KEY = "stock-pwa-csv-url";
const SESSION_KEY = "vango-session";
const STORE_KEY = "vango-local-db";
const DEMO_OTP = "123456";

const CSV_MAP = {
  cn: DEFAULT_CSV_CN,
  us: DEFAULT_CSV_US,
  hk: DEFAULT_CSV_HK          // ← 新增
};

let currentMarket = "cn";   // 当前市场：cn / us/hk


const PAY = {
  enabled: true,
  amount: "4.9",
  qrSrc: "./icons/wechat-pay.jpg",
  wechat: "WuFan",
  paidListUrl: "./data/paid.json",
  apiBase: "https://vango-member-hhjebqnncv.cn-hangzhou.fcapp.run"
};

const PLANS = {

 query: {
    id: "query", 
    name: "A股专属估值VIP",
    price: 699,
    days: 365,
    rank: 0,
    queries: "365天内不限次数查询 5000多只A股多种估值模型",
    articles: "不含任何会员专栏文章，仅限估值查询系统",
    extras: ["专为只需要估值工具的用户设计，性价比更高"]
  },


usquery: {
  id: "usquery",
  name: "美股专属估值VIP",
  price: 799,          // 你自己定价格
  days: 365,
  rank: 0,              // 和 foreign、query 一样，不参与专栏等级
  queries: "365天内不限次数查询 3000多只美股多种估值模型",
  articles: "不含任何会员专栏文章，仅限美股估值查询",
  extras: ["专为只需要美股估值工具的用户设计"]
},


hkquery: {
  id: "hkquery",
  name: "港股专属估值VIP",
  price: 399,          // 自己定价格
  days: 365,
  rank: 0,
  queries: "365天内不限次数查询 500多只港股多种估值模型",
  articles: "不含任何会员专栏文章，仅限港股估值查询",
  extras: ["专为只需要港股估值工具的用户设计"]
},


  

//------隐藏了  体验栏 + 普通VIP 取消隐藏会员----开始------ //  
  trial: {
    id: "trial", name: "体验VIP", price: 399, days: 7, rank: 1,
    
      hidden: true,   // ← 加上这行就隐藏了
    
    queries: "7 天100次免费查询 5000多只A股多种估值模型",
    articles: "体验档文章及分析数据",
    extras: [ "体验栏文章:1进2策略，盘前5min量化选出1-3支，短线强势"]
  },
  
  vip: {
    id: "vip", name: "普通VIP", price: 999, days: 180, rank: 2,
   // hidden: true,   // ← 加上这行就隐藏了
    queries: "180天不限次数查询 5000多只A股多种估值模型查询",
    articles: "体验+VIP等级专栏文章及分析数据",
    extras: ["普通vip（盘中量化逻辑荐股）"]
  },
//------隐藏了  体验栏 + 普通VIP 取消隐藏会员----结束------ //  


  

  
  svip: {
    id: "svip", name: "超级VIP", price: 2299, days: 365, rank: 3,
    queries: "365天不限次数查询：A股5000多只+美股3000多只多种估值模型",
    articles: "体验+VIP+SVIP等级专栏文章及分析数据",
    extras: [ "超级svip（一对一咨询服务++资产配置计划 ）"]
  },

  ssvip: {
    id: "ssvip", name: "尊享VIP", price: 5999, days: 365, rank: 4,
    queries: "365天不限次数查询：A股5000多只+美股3000多只多种估值模型",
    articles: "全部专栏文章及分析数据",
    extras: [ "尊享服务1：一对一资产组合配置服务",
              "尊享服务2：提供3倍股追踪计划，为职业投资者节省投研时间成本",
              "尊享服务3：不定期腾讯视频讲解缠波理论速成课程，提高双向交易胜率"  ]
  },

  foreign: {
    id: "foreign", name: "外盘VIP", price: 1699, days: 365, rank: 0,
    queries:  "赠送365天内100次内免费查询 A股5000多只+美股3000多只多种估值模型查询",
    articles: "仅查外盘栏，每周更新1-2篇，极高胜率才发文。",
    extras: [ "外盘栏vip：提供追踪BTC/黄金/原油/外汇/美股/国内期货 投资机会的策略文章服务" ]
  }
 
};


const LEVEL_LABEL = {
  none: "注册用户",
  trial: "体验VIP",
  vip: "普通VIP",
  svip: "超级VIP",
  ssvip: "尊享vip",
  foreign: "外盘栏vip",
  query: "A股专属估值VIP",
  usquery: "美股专属估值VIP",
   hkquery: "港股专属估值VIP",   // ← 新增
  admin: "管理员"
};


function apiUrl(path, params) {
  const base = currentApiBase();
  const url = new URL(base + path);
  Object.entries(params || {}).forEach(function (entry) {
    const k = entry[0];
    const v = entry[1];
    if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, v);
  });
  return url.toString();
}

function currentApiBase() {
  return (localStorage.getItem("stock-pwa-api") || PAY.apiBase || "").replace(/\/$/, "");
}

const $ = function (id) { return document.getElementById(id); };

const state = {
  rows: [],
  total: 0,
  source: "",
  loadedAt: null,
  pending: null,
  paid: [],
  user: null,
  articles: [],
  view: "lookup",
  lastArticleList: "public",
  memberLevel: "trial",
  articlesLoaded: false
};



function loadStore() {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY) || "{}");
  } catch (e) {
    return {};
  }
}

function saveStore(db) {
  localStorage.setItem(STORE_KEY, JSON.stringify(db));
}

function defaultArticles() {
  return [
    {
      id: "pub-welcome",
      title: "公开说明：如何阅读估值与专栏",
      summary: "游客可阅读的公开文章。",
      visibility: "public",
      minLevel: "trial",
      publicBody: "本站公开专栏谁都能看。估值查询需登录、付费或开通会员。",
      publicImages: [],
      privateBody: "",
      privateImages: [],
      published: true
    }
  ];
}

function ensureStore() {
  const db = loadStore();
  if (!db.users) db.users = {};
  if (!db.otps) db.otps = {};
  if (!db.orders) db.orders = [];
  if (!db.articles || !db.articles.length) db.articles = defaultArticles();
  saveStore(db);
  return db;
}

function isExpired(u) {
  if (!u || !u.level || u.level === "none" || u.level === "admin") return false;
  return !u.expireAt || Date.now() > u.expireAt;
}

function normalizeUser(u) {
  if (!u) return null;
  if (u.level !== "none" && u.level !== "admin" && isExpired(u)) {
    return Object.assign({}, u, { level: "none", expireAt: 0 });
  }
  return u;
}

function currentUser() {
  if (state.user && !isExpired(state.user)) return normalizeUser(state.user);
  if (state.user && isExpired(state.user)) {
    state.user.level = "none";
    state.user.expireAt = 0;
  }
  return state.user;
}

function rankOf(level) {
  if (level === "admin") return 9;
  if (level === "ssvip") return 4;
  if (level === "svip") return 3;
  if (level === "vip") return 2;
  if (level === "trial") return 1;
  if (level === "query" || level === "foreign" || level === "usquery" || level === "hkquery") return 0;
  
  return 0;
}

function maskPhone(phone) {
  const s = String(phone || "");
  return s.length === 11 ? s.slice(0, 3) + "****" + s.slice(7) : s;
}

function saveSession(user) {
  state.user = user;
  if (user) localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  else localStorage.removeItem(SESSION_KEY);
  renderAccount();
}

function restoreSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return;
    state.user = JSON.parse(raw);
    renderAccount();
  } catch (e) {
    state.user = null;
  }
}

async function apiTry(method, path, body, headers) {
  const base = currentApiBase();
  if (!base) return null;
  try {
    const res = await fetch(base + path, {
      method: method,
      headers: Object.assign({ "Content-Type": "application/json" }, headers || {}),
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store"
    });
    if (res.status === 404) return null;
    const data = await res.json().catch(function () { return null; });
    if (!res.ok) return data || null;
    return data;
  } catch (e) {
    return null;
  }
}


// ==================== 网站统计 ====================
async function loadStats() {
  try {
    const data = await apiTry("GET", "/stats");
    if (data && data.ok) {
      if ($("stat-query")) $("stat-query").textContent = data.queryCount || 0;
      if ($("stat-login")) $("stat-login").textContent = data.loginCount || 0;
      if ($("stat-member")) $("stat-member").textContent = data.memberViewCount || 0;
    }
  } catch (e) {
    console.warn("loadStats failed", e);
  }
}

async function trackMemberView() {
  try {
    await apiTry("POST", "/stats/member-view", {});
    loadStats();
  } catch (e) {}
}



function authHeaders() {
  const u = currentUser();
  return u && u.token ? { Authorization: "Bearer " + u.token } : {};
}

async function sendSms(phone) {
  const remote = await apiTry("POST", "/sms/send", { phone: phone });
  if (remote && remote.ok) return remote;
  const db = ensureStore();
  db.otps[phone] = { code: DEMO_OTP, expireAt: Date.now() + 5 * 60 * 1000 };
  saveStore(db);
  return { ok: true, demo: true, message: "短信已发送，请查看手机验证码" };
}

async function loginWithSms(phone, code) {
  const remote = await apiTry("POST", "/auth/login", { phone: phone, code: code });
  if (remote && remote.ok && remote.user) {
    saveSession(remote.user);
    await loadArticles();
    return remote.user;
  }

  if (currentApiBase()) {
    throw new Error((remote && remote.message) || "云端登录失败，请重新发送验证码");
  }
  const db = ensureStore();
  const otp = db.otps[phone];
  if (!otp || otp.code !== String(code).trim() || Date.now() > otp.expireAt) {
    throw new Error("验证码不正确或已过期");
  }

  delete db.otps[phone];
  const existing = db.users[phone];
  const user = existing || {
    phone: phone,
    level: "none",
    expireAt: 0,
    freeQueriesLeft: 5,
    token: "local-" + phone,
    createdAt: Date.now()
  };
  db.users[phone] = user;
  saveStore(db);
  saveSession(user);
  return user;
}

function normalizeCode(value) {
  return String(value || "").trim().toUpperCase().replace(/\s+/g, "").replace(/\.SS$|\.SZ$|\.HK$|\.US$/i, "");
}

function currentCsvUrl() {
  if (CSV_MAP[currentMarket]) {
    return CSV_MAP[currentMarket];
  }
  return localStorage.getItem(STORAGE_KEY) || DEFAULT_CSV;
}

function parseCsv(text) {
  const rows = [];
  const lines = String(text || "").replace(/\r/g, "").split("\n").filter(function (ln) { return ln.trim(); });
  if (!lines.length) return [];
  const header = lines[0].split(",").map(function (h) { return h.trim(); });
  for (var i = 1; i < lines.length; i++) {
    const cols = lines[i].split(",");
    const obj = {};
    header.forEach(function (key, idx) { obj[key] = (cols[idx] || "").trim(); });
    rows.push(obj);
  }
  return rows;
}

async function loadCsv(url) {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error("无法读取 CSV（HTTP " + res.status + "）");
  const text = await res.text();
  const rows = parseCsv(text);
  if (!rows.length) throw new Error("CSV 是空的，或表头无法识别");
  state.rows = rows;
  state.total = rows.length;
  state.source = url;
  state.loadedAt = new Date();
  return rows;
}


async function switchMarket(market) {
  if (market === currentMarket) return;
  currentMarket = market;

  document.querySelectorAll(".market-btn").forEach(function (btn) {
    btn.classList.toggle("active", btn.dataset.market === market);
  });

  const input = $("query");
  if (input) {
    if (market === "us") {
      input.placeholder = "输入美股代码或名称，如 AAPL / TSLA";
    } else if (market === "hk") {
      input.placeholder = "输入港股代码或名称，如 00700 / 腾讯";
    } else {
      input.placeholder = "输入A股股票代码或名称，如 600519";
    }
    input.value = "";
  }

  if ($("result")) $("result").classList.remove("show");
  if ($("paywall")) $("paywall").classList.remove("show");

  const marketName = market === "us" ? "美股" : (market === "hk" ? "港股" : market === "cn" ? "A股");
  setStatus("正在加载" + marketName + "数据…");

  try {
    if (currentApiBase()) {
      await loadCatalog();
      setStatus(marketName + "数据已加载，共 " + (state.total || state.rows.length) + " 只");
      renderChips();
    } else {
      await loadCsv(currentCsvUrl());
      setStatus(marketName + "数据已加载，共 " + state.rows.length + " 只");
      renderChips();
    }
  } catch (err) {
    setStatus("加载失败：" + err.message);
  }
}







function restoreCache() {
  try {
    const raw = localStorage.getItem("stock-pwa-cache");
    if (!raw) return false;
    const cached = JSON.parse(raw);
    state.rows = parseCsv(cached.text);
    return state.rows.length > 0;
  } catch (e) {
    return false;
  }
}

function findStock(query) {
  const q = normalizeCode(query);
  if (!q) return null;
  const exact = state.rows.find(function (row) { return normalizeCode(row["代码"] || row.code) === q; });
  if (exact) return exact;
  return state.rows.find(function (row) {
    const name = String(row["名称"] || row.name || "");
    const code = normalizeCode(row["代码"] || row.code);
    return name.indexOf(String(query || "").trim()) >= 0 || code.indexOf(q) >= 0;
  });
}

function filterFields(row) {
  return row;
}




function accessMode(market = "cn") {
  const u = currentUser();

  // 管理员永远可以
  if (u && u.level === "admin") {
    return { type: "member", mode: "full", reason: "admin" };
  }

  // ========== 美股权限控制 ==========
  if (market === "us") {
    const unlimitedUsLevels = ["svip", "ssvip", "usquery"];
    if (u && unlimitedUsLevels.includes(u.level)) {
      return { type: "member", mode: "full", reason: u.level };
    }
    // 外盘VIP：有次数限制
    if (u && u.level === "foreign") {
      if ((u.trialQueriesLeft || 0) > 0) {
        return { type: "free", mode: "full", reason: "foreign-quota" };
      } else {
        return { type: "pay", mode: "full", reason: "no-us-permission" };
      }
    }
    return { type: "pay", mode: "full", reason: u ? "no-us-permission" : "guest" };
  }

  // ========== 港股权限控制（新增，和美股对称） ==========
  if (market === "hk") {
    const unlimitedHkLevels = ["svip", "ssvip", "hkquery"];
    if (u && unlimitedHkLevels.includes(u.level)) {
      return { type: "member", mode: "full", reason: u.level };
    }
    // 外盘VIP：有次数限制
    if (u && u.level === "foreign") {
      if ((u.trialQueriesLeft || 0) > 0) {
        return { type: "free", mode: "full", reason: "foreign-quota" };
      } else {
        return { type: "pay", mode: "full", reason: "no-hk-permission" };
      }
    }
    return { type: "pay", mode: "full", reason: u ? "no-hk-permission" : "guest" };
  }

  // ========== A股逻辑 ==========
  // 注意：usquery / hkquery 不能查 A股
  if (u && (u.level === "foreign" || u.level === "query" || rankOf(u.level) >= 1)) {
    return { type: "member", mode: "full", reason: u.level };
  }
  if (u && (u.freeQueriesLeft || 0) > 0) {
    return { type: "free", mode: "full", reason: "quota" };
  }
  return { type: "pay", mode: "full", reason: u ? "no-quota" : "guest" };
}









function consumeFreeQuery() {
  const u = currentUser();
  if (!u) return;

  if (u.level === "foreign" || u.level === "trial") {
    if ((u.trialQueriesLeft || 0) <= 0) return;
    u.trialQueriesLeft -= 1;
  } else {
    if ((u.freeQueriesLeft || 0) <= 0) return;
    u.freeQueriesLeft -= 1;
  }

  const db = ensureStore();
  if (db.users[u.phone]) {
    db.users[u.phone].trialQueriesLeft = u.trialQueriesLeft;
    db.users[u.phone].freeQueriesLeft = u.freeQueriesLeft;
  }
  saveStore(db);
  saveSession(u);
}










function renderResult(row, meta) {
  const box = $("result");
  $("r-code").textContent = row["代码"] || row.code || "";
  $("r-name").textContent = row["名称"] || row.name || "未知标的";
  $("r-industry").textContent = meta || "已解锁计算结果";
  $("r-rating").textContent = "已解锁";
  $("r-rating").className = "badge buy";
  const skip = { "代码": 1, "名称": 1, "行业": 1, code: 1, name: 1 };
  const grid = $("r-fields");
  grid.innerHTML = "";
  Object.keys(row).forEach(function (key) {
    if (skip[key]) return;
    const val = String(row[key] == null ? "" : row[key]).trim();
    if (!val) return;
    const cell = document.createElement("div");
    cell.className = "cell";
    cell.innerHTML = '<div class="k"></div><div class="v"></div>';
    cell.querySelector(".k").textContent = key;
    cell.querySelector(".v").textContent = val;
    grid.appendChild(cell);
  });

  $("r-note").innerHTML = `
<strong  style="color:#111111;font-size:13px;margin:2px 0 0 0;">说明：</strong> <span style="color:#111111;font-size:13px;">以上为作者维护的计算结果，仅供投资参考，不保证绝对收益。</span><br><br>
<strong  style="color:#dc2626;font-size:13px;margin:2px 0 0 0;">估值数据查询后如何使用：</strong> <span style="color:#dc2626;font-size:13px;"> 1】一般情况下，纯估值角度：若收盘价低于参考估价，低得越多安全性越高。</span><br>
<span style="color:#dc2626;font-size:13px;"> 2】一般情况下，若收盘价高于参考估价+趋势向上，可根据涨幅情况，适时适仓参与。若收盘价高于X2GJ X3GJ 慎重考量。 </span><br><br>
<ol style="margin:2px 0 0 0;padding-left:1.2em;list-style-position:inside;">
   <li style="color:#111111; font-size:12.5px; margin:2px 0;">若您查询的个股为：银行、保险、证券、中国石油、中国石化等大蓝筹，主要参考估价 GXLGJ、X0GJ、MLGJ 的数值；</li>
   <li style="color:#111111; font-size:12.5px; margin:2px 0;">若您查询的个股为：制造业、ICT 类、医药类，主要参考估价 X0GJ、MLGJ、X1GJ、YFGJ、YZHEYJ 的数值；</li>
   <li style="color:#111111; font-size:12.5px; margin:2px 0;">若您查询的个股为：商贸类及暂时性亏损企业，主要参考估价 MLGJ、YZMLGJ、ML3GJ 的数值；</li>
   <li style="color:#111111; font-size:12.5px; margin:2px 0;">若您查询的个股为：次新股或新股上市几年后暴跌，可参考调整后的首发价CQIPOJ 的数值；</li>
</ol>
`;

  box.classList.add("show");
}

function setStatus(msg) {
  if ($("status")) $("status").textContent = msg || "";
}

function showEmpty(msg) {
  $("result").classList.remove("show");
  $("paywall").classList.remove("show");
  setStatus(msg);
}

function makeOrderId(prefix, extra) {
  const n = Math.random().toString(36).slice(2, 6).toUpperCase();
  const mid = extra ? String(extra).replace(/-+$/g, "") + "-" : "";
  return (prefix + mid + n).replace(/-+/g, "-");
}

function isUnlocked(code, orderId) {
  const c = normalizeCode(code);
  const u = currentUser();
  const db = ensureStore();
  const all = [].concat(state.paid || [], db.orders || []);
  const now = Date.now();
  const week = 7 * 24 * 60 * 60 * 1000;
  return all.some(function (item) {
    if (item.type && item.type !== "query") return false;
    if (item.status && item.status !== "paid") return false;
    const start = Number(item.createdAt || item.at || item.paidAt || 0);
    const exp = Number(item.expireAt || (start ? start + week : 0));
    if (exp && now > exp) return false;
    const paidCode = normalizeCode(item.code || item.代码 || "");
    const paidOrder = String(item.order || item.orderId || "").toUpperCase();
    if (orderId && paidOrder && paidOrder === String(orderId).toUpperCase()) return true;
    if (u && item.phone && item.phone === u.phone && paidCode === c) return true;
    return paidCode && paidCode === c && item.unlocked !== false && !item.phone;
  });
}

async function loadPaidList() {
  try {
    const res = await fetch(PAY.paidListUrl + "?t=" + Date.now(), { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    state.paid = Array.isArray(data) ? data : data.orders || [];
  } catch (e) {
    state.paid = [];
  }
}

function showPaywall(row, reason) {
  $("result").classList.remove("show");
  const code = row["代码"] || row.code || "";
  const orderId = makeOrderId("GU", normalizeCode(code));
  state.pending = { row: row, orderId: orderId, type: "query" };
  sessionStorage.setItem("pending-order", JSON.stringify({ code: code, orderId: orderId, name: row["名称"] || row.name, type: "query" }));
  $("p-code").textContent = code;
  $("p-name").textContent = row["名称"] || row.name || "未知标的";
  $("p-industry").textContent = reason || "已找到记录，单次付费或开通会员后显示完整估值";
  $("p-amount").textContent = PAY.amount;
  $("p-qr").src = PAY.qrSrc;
  $("p-order").textContent = orderId;
  $("p-note").textContent = "付款后如遇不显示查询结果，请加微信：TrustFan 或私信推特 X:@ai18431588";
  $("paywall").classList.add("show");
}

async function loadCatalog() {
  const res = await fetch(apiUrl("/catalog", { market: currentMarket }), {
    cache: "no-store"
  });
  if (!res.ok) throw new Error("云函数 catalog 失败");
  const data = await res.json();
  state.rows = data.items || [];
  state.total = data.total || state.rows.length;
  state.source = currentApiBase();
}

async function loadArticles() {
  var publicItems = [];
  try {
    const res = await fetch("./data/articles.json?t=" + Date.now(), { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      const items = Array.isArray(data) ? data : (data.items || []);
      publicItems = items.filter(function (a) {
        return a.published !== false && a.visibility === "public";
      });
    }
  } catch (e) {}

  var memberItems = [];
  const remote = await apiTry("GET", "/articles", null, authHeaders());
  if (remote && Array.isArray(remote.items)) {
    memberItems = remote.items.filter(function (a) {
      return a.published !== false && a.visibility === "members";
    });
  }

  state.articles = publicItems.concat(memberItems);
  state.articles.forEach(function (a) {
    if (String(a.title || "").indexOf("缠波完美理论简介及收费定价") >= 0) a.pinned = true;
  });
}

function renderChips() {
  const wrap = $("chips");
  if (!wrap) return;
  wrap.innerHTML = "";
  state.rows.slice(0, 8).forEach(function (row) {
    const btn = document.createElement("button");
    btn.className = "chip";
    btn.type = "button";
    btn.textContent = (row["代码"] || row.code || "") + " " + (row["名称"] || row.name || "");
    btn.addEventListener("click", function () {
      $("query").value = row["代码"] || row.code || "";
      lookup();
    });
    wrap.appendChild(btn);
  });
}

async function reveal(code, orderId) {
  const u = currentUser();
  const url = apiUrl("/reveal", {
    code: code,
    order: orderId,
    phone: u ? u.phone : "",
    token: u ? u.token : "",
    market: currentMarket
  });

  const res = await fetch(url, { cache: "no-store", headers: authHeaders() });
  const data = await res.json();
  if (data.ok && data.item) {
    $("paywall").classList.remove("show");
    renderResult(data.item, "已确认并解锁");
    return true;
  }
  return false;
}

async function tryUnlockQuery(item, orderId) {
  const code = item["代码"] || item.code;
  if (currentApiBase()) {
    const ok = await reveal(code, orderId);
    if (ok) return true;
  }
  if (isUnlocked(code, orderId)) {
    $("paywall").classList.remove("show");
    renderResult(item, "单次付费已解锁");
    return true;
  }
  return false;
}

async function lookup() {
  const q = $("query").value;
  setStatus("正在查询…");
  try {
    var item = null;
    if (currentApiBase()) {
      const res = await fetch(apiUrl("/lookup", { code: q, market: currentMarket }), {
        cache: "no-store",
        headers: authHeaders()
      });

      const data = await res.json();
      if (!data.found) {
        showEmpty(data.message || ("没有找到「" + q + "」"));
        return;
      }

      item = data.item;
      if (data.trialQueriesLeft != null && currentUser()) {
        var u = currentUser();
        u.trialQueriesLeft = data.trialQueriesLeft;
        saveSession(u);
        renderAccount();
      }
    } else {
      if (!state.rows.length) {
        showEmpty("估值表还没加载成功。");
        return;
      }
      item = findStock(q);
      if (!item) {
        showEmpty("没有找到「" + q + "」。");
        return;
      }
    }

    const pending = JSON.parse(sessionStorage.getItem("pending-order") || "null");
    const same = pending && pending.type !== "vip" && normalizeCode(pending.code) === normalizeCode(item["代码"] || item.code);
   // const access = accessMode();


 //    const currentMarket = document.querySelector(".market-btn.active")?.dataset.market || "cn";
 //   const access = accessMode(currentMarket);
   const access = accessMode(currentMarket); 





    

    if (access.type === "member") {
      setStatus("");
      $("paywall").classList.remove("show");
      if (currentApiBase()) {
        const revealed = await reveal(item["代码"] || item.code, pending && same ? pending.orderId : "MEMBER");
        if (revealed) return;
        showEmpty("云端还没有完整估值，请稍后重试。");
        return;
      }
      renderResult(item, "会员已解锁");
      return;
    }

    if (access.type === "free") {
      setStatus("");
      $("paywall").classList.remove("show");
      if ((currentUser().freeQueriesLeft || 0) <= 0) {
        showPaywall(item, "注册查询次数已用完。");
        return;
      }
      const revealed = await reveal(item["代码"] || item.code, "FREE");
      if (!revealed) {
        showEmpty("云端还没有完整估值，请稍后重试。");
        return;
      }
      consumeFreeQuery();
      $("r-industry").textContent = "注册体验查询，剩余 " + currentUser().freeQueriesLeft + " 次";
      return;
    }

    if (same && (await tryUnlockQuery(item, pending.orderId))) return;
    setStatus("");
    showPaywall(item, access.reason === "guest" ? "登录获5次免费查询，开通会员不限次数。" : "注册查询次数已用完。");
  } catch (err) {
    showEmpty("查询失败：" + err.message);
  }
}



async function showView(name) {
  state.view = name;
  document.querySelectorAll(".view").forEach(function (el) { el.classList.remove("show"); });
  const map = {
    lookup: "view-lookup",
    public: "view-public",
    members: "view-members",
    article: "view-article",
    plans: "view-plans",
    me: "view-me"
  };
  const id = map[name] || "view-lookup";
  $(id).classList.add("show");

  document.querySelectorAll("#tabs .tab").forEach(function (btn) {
    btn.classList.toggle("on", btn.dataset.view === name || (name === "article" && btn.dataset.view === state.lastArticleList));
  });

  if (name === "public" || name === "members") {
    if (!state.articlesLoaded) {
      await loadArticles();
      state.articlesLoaded = true;
    }
  }
  if (name === "public") renderPublicList();
  if (name === "members") {
    renderMemberList();
    trackMemberView();   // 查看会员专栏次数 +1
  }
  if (name === "plans") renderPlans();
  if (name === "me") renderMe();
}





function renderAccount() {
  const btn = $("btn-account");
  const u = currentUser();
  if (!u) {
    btn.textContent = "登录";
    $("header-sub").textContent = "公开文章可阅读 · 估值按会员或单次付费";
    return;
  }
  const lv = LEVEL_LABEL[u.level] || "注册用户";
  btn.textContent = maskPhone(u.phone);

  if (u.level && u.level !== "none") {
    var extra = "";
    if (u.level === "trial" || u.level === "foreign") {
      extra = " · 剩余 " + (u.trialQueriesLeft == null ? "—" : u.trialQueriesLeft) + " 次";
    }
    $("header-sub").textContent = lv + (u.expireAt ? " · 至 " + new Date(u.expireAt).toLocaleDateString() : "") + extra;
    if ($("lookup-hint")) {
      $("lookup-hint").textContent = (u.level === "trial" || u.level === "foreign")
        ? "剩余 " + (u.trialQueriesLeft == null ? "—" : u.trialQueriesLeft) + " 次"
        : "会员有效期内估值按档位开放。";
    }
  } else {
    $("header-sub").textContent = lv + " · 剩余免费查询 " + (u.freeQueriesLeft || 0) + " 次";
    if ($("lookup-hint")) {
      $("lookup-hint").textContent = "已登录。注册查询剩余 " + (u.freeQueriesLeft || 0) + " 次。";
    }
  }
}

function levelTagText(a) {
  if (a.visibility === "public") return "公开";
  const min = a.minLevel || "trial";
  if (min === "ssvip") return "尊享";
  if (min === "svip") return "SVIP、尊享";
  if (min === "vip") return "VIP、SVIP、尊享";
  if (min === "foreign") return "外盘栏";
  return "体验、VIP、SVIP、尊享";
}

function articleCard(a) {
  const el = document.createElement("section");
  el.className = "card article-card";
  el.innerHTML = '<span class="level-tag"></span><h2></h2><p></p>';
  el.querySelector(".level-tag").textContent = levelTagText(a);
  el.querySelector("h2").textContent = (a.pinned ? "【置顶】" : "") + (a.title || "");
  el.querySelector("p").textContent = a.summary || "";
  el.addEventListener("click", function () { openArticle(a.id); });
  return el;
}

function renderPublicList() {
  const box = $("public-list");
  box.innerHTML = "";
  const list = (state.articles || []).filter(function (a) {
    return a.published !== false && a.visibility === "public";
  }).sort(byNewest);

  if (!list.length) {
    box.innerHTML = '<section class="card notice"><h3>暂无公开文章</h3></section>';
    return;
  }
  list.forEach(function (a) { box.appendChild(articleCard(a)); });
}

function articleTime(a) {
  var t = Number(a.publishedAt || a.createdAt || 0);
  if (t) return t;
  var m = String(a.id || "").match(/(\d{13})/);
  return m ? Number(m[1]) : 0;
}

function byNewest(a, b) {
  var pa = a.pinned ? 1 : 0;
  var pb = b.pinned ? 1 : 0;
  if (pa !== pb) return pb - pa;
  return articleTime(b) - articleTime(a);
}

function renderMemberList() {
  const u = currentUser();
  if ($("members-gate")) $("members-gate").style.display = u ? "none" : "block";
  const box = $("member-list");
  if (!box) return;
  box.innerHTML = "";
  const level = state.memberLevel || "trial";
  document.querySelectorAll("#member-tabs .tab").forEach(function (btn) {
    btn.classList.toggle("on", btn.dataset.level === level);
  });

// 每个栏的公告（只写你需要的那一句）
const announcements = {
  trial:   "【体验栏：1进2策略，9:25-9:30由量化推送】",
  vip:     "【VIP栏： 超跌反弹策略，14：30-14：50由量化推送】",
  svip:    "【SVIP栏：从估值+技术走势角度追踪中线 <超30%> 机会】",
  ssvip:   "【尊享栏：从宏观+行业+估值+技术角度追踪中长线翻翻机会。】",
  foreign: "【外盘栏：追踪（BTC/黄金/原油/美股/外汇/内盘期货）极高胜率的择时策略，每周1-2篇。】"
};

const ann = $("member-announcement");
if (ann) {
  ann.textContent = announcements[level] || "";
}





  
  const list = (state.articles || []).filter(function (a) {
    return a.published !== false && a.visibility === "members" && (a.minLevel || "trial") === level;
  }).sort(byNewest);

  if (!list.length) {
    box.innerHTML = '<section class="card notice"><h3>暂无</h3></section>';
    return;
  }
  list.forEach(function (a) { box.appendChild(articleCard(a)); });
}

function canSeePrivate(article) {
  const u = currentUser();
  if (!u) return false;
  if (u.level === "admin") return true;

  const min = article.minLevel || "trial";

  if (min === "foreign") {
    return u.level === "foreign" || u.level === "ssvip";
  }

  if (u.level === "foreign" || u.level === "query") return false;

  return rankOf(u.level) >= rankOf(min);
}

function openArticle(id) {
  const a = (state.articles || []).find(function (x) { return x.id === id; });
  if (!a) return;
  state.lastArticleList = a.visibility === "public" ? "public" : "members";
  const box = $("article-box");
  box.innerHTML = '<span class="level-tag"></span><h2></h2><div class="body" id="art-public"></div><div id="art-public-imgs" class="shots"></div><div id="art-private"></div>';
  box.querySelector("h2").textContent = a.title || "";
  box.querySelector("#art-public").textContent = a.publicBody || a.summary || "";
  const pub = box.querySelector("#art-public-imgs");
  (a.publicImages || []).forEach(function (src) {
    const img = document.createElement("img");
    img.src = src;
    pub.appendChild(img);
  });
  const priv = box.querySelector("#art-private");
  if (!currentUser() && a.visibility === "members") {
    priv.innerHTML = '<div class="lock-box"><p>登录注册会员可查更多内容。</p></div>';
    showView("article");
    return;
  }
  if (a.visibility === "members" && !canSeePrivate(a)) {
    priv.innerHTML = '<div class="lock-box"><p>完整内容需开通对应会员。</p></div>';
    showView("article");
    return;
  }
  const body = document.createElement("div");
  body.className = "body";
  body.textContent = a.privateBody || "";
  priv.appendChild(body);
  (a.privateImages || []).forEach(function (src) {
    const img = document.createElement("img");
    img.src = src;
    img.style.width = "100%";
    priv.appendChild(img);
  });
  showView("article");
}

function renderPlans() {
  const grid = $("plan-grid");
  grid.innerHTML = "";
  Object.keys(PLANS).forEach(function (id) {
    const plan = PLANS[id];
    
    if (plan.hidden) return;   // ← 加上这行，隐藏的就不显示，隐藏的 不显示
    
    const card = document.createElement("section");
    card.className = "card plan-card";
    card.innerHTML =
      '<div class="level-tag">' + plan.name + "</div>" +
      '<div class="price">' + plan.price + " 元</div>" +
      '<p class="hint">' + plan.days + " 天</p>" +
      "<ul><li>" + plan.queries + "</li><li>" + plan.articles + "</li>" +
      (plan.extras || []).map(function (t) { return "<li>" + t + "</li>"; }).join("") +
      "</ul>" +
      '<button class="primary" type="button">开通' + plan.name + "</button>";
    card.querySelector("button").addEventListener("click", function () { startVipOrder(plan.id); });
    grid.appendChild(card);
  });
}

function startVipOrder(planId) {
  const u = currentUser();
  if (!u) {
    openLogin();
    return;
  }
  const plan = PLANS[planId];
  const orderId = makeOrderId("VIP-", plan.id.toUpperCase() + "-" + plan.days + "D");
  const pending = { type: "vip", planId: planId, orderId: orderId, phone: u.phone };
  sessionStorage.setItem("pending-vip", JSON.stringify(pending));
  const db = ensureStore();
  db.orders.push({
    orderId: orderId,
    type: "vip",
    planId: planId,
    phone: u.phone,
    amount: plan.price,
    status: "pending",
    createdAt: Date.now()
  });
  saveStore(db);
  $("v-plan-name").textContent = plan.name;
  $("v-amount").textContent = String(plan.price);
  $("v-order").textContent = orderId;
  $("vip-paywall").classList.add("show");
  $("vip-paywall").scrollIntoView({ behavior: "smooth", block: "start" });
}

async function refreshVip() {
  const pending = JSON.parse(sessionStorage.getItem("pending-vip") || "null");
  const phone = (pending && pending.phone) || (currentUser() && currentUser().phone) || "";
  const remote = await apiTry("POST", "/vip/status", {
    phone: phone,
    order: pending && pending.orderId,
    plan: pending && pending.planId
  }, authHeaders());
  if (remote && remote.ok && remote.user && rankOf(remote.user.level) > 0) {
    saveSession(remote.user);
    if ($("vip-paywall")) $("vip-paywall").classList.remove("show");
    showView("me");
    return;
  }
  const me = await apiTry("GET", "/me", null, authHeaders());
  if (me && me.user && rankOf(me.user.level) > 0) {
    saveSession(me.user);
    if ($("vip-paywall")) $("vip-paywall").classList.remove("show");
    showView("me");
    return;
  }
  alert("还没查到会员开通记录。请确认管理页开通的是当前登录手机号，然后退出重新登录。");
}

function applyPlan(phone, planId) {
  const plan = PLANS[planId];
  const db = ensureStore();
  const user = db.users[phone] || { phone: phone, level: "none", freeQueriesLeft: 5, token: "local-" + phone };
  user.level = plan.id;
  user.expireAt = Date.now() + plan.days * 24 * 60 * 60 * 1000;
  db.users[phone] = user;
  saveStore(db);
  if (currentUser() && currentUser().phone === phone) saveSession(user);
}

function renderMe() {
  const box = $("me-box");
  const u = currentUser();
  if (!u) {
    box.innerHTML = "<h3>未登录</h3><p>登录后可查看会员档位与到期时间。</p>";
    return;
  }
  const exp = u.expireAt ? new Date(u.expireAt).toLocaleString() : "未开通";
  var extra = "";
  if (!u.level || u.level === "none") {
    extra = "<p>注册免费估值剩余：" + (u.freeQueriesLeft || 0) + " 次</p>";
  }
  box.innerHTML =
    "<h3>我的账号</h3>" +
    "<p>手机号：" + maskPhone(u.phone) + "</p>" +
    "<p>当前身份：" + (LEVEL_LABEL[u.level] || u.level) + "</p>" +
    "<p>到期时间：" + (u.level === "none" ? "—" : exp) + "</p>" +
    extra +
    '<div class="actions" style="margin-top:12px">' +
    '<button class="primary" id="me-plans" type="button">开通 / 升级</button>' +
    '<button class="ghost" id="me-logout" type="button">退出登录</button>' +
    "</div>";
  $("me-plans").onclick = function () { showView("plans"); };
  $("me-logout").onclick = function () {
    saveSession(null);
    showView("lookup");
  };
}

function openLogin() {
  $("login-modal").hidden = false;
  $("login-msg").textContent = "";
}

function closeLogin() {
  $("login-modal").hidden = true;
}



// 市场切换按钮绑定
document.querySelectorAll(".market-btn").forEach(function (btn) {
  btn.addEventListener("click", function () {
    // 1. 先执行原来的切换逻辑
    switchMarket(this.dataset.market);

    // 2. 切换选中样式
    document.querySelectorAll(".market-btn").forEach(function (b) {
      b.classList.remove("active");
    });
    this.classList.add("active");
  });
});











async function boot() {
  restoreSession();
  const me = await apiTry("GET", "/me", null, authHeaders());
  if (me && me.user) saveSession(me.user);
  else if (currentUser()) saveSession(null);
  ensureStore();

  if ($("csv-url")) $("csv-url").value = currentCsvUrl();
  if ($("api-url")) $("api-url").value = currentApiBase();
  renderAccount();
  renderPlans();
  loadStats();   // 加载统计数字
  setStatus("正在连接数据源…");


  
  try {
    await loadArticles();
    state.articlesLoaded = true;
    if (state.view === "public") renderPublicList();
    if (state.view === "members") renderMemberList();

    if (currentApiBase()) {
      PAY.apiBase = currentApiBase();
      await loadCatalog();
      setStatus("已连接云函数，共 " + (state.total || state.rows.length) + " 只");
      renderChips();
      return;
    }
    await Promise.all([loadCsv(currentCsvUrl()), loadPaidList()]);
    setStatus("本地演示表 " + state.rows.length + " 只");
    renderChips();
  } catch (err) {
    setStatus("加载失败：" + err.message);
  }
}

function saveUrl() {
  const url = $("csv-url").value.trim() || DEFAULT_CSV;
  localStorage.setItem(STORAGE_KEY, url);
  if ($("api-url")) {
    const api = $("api-url").value.trim();
    if (api) localStorage.setItem("stock-pwa-api", api);
    else localStorage.removeItem("stock-pwa-api");
    PAY.apiBase = api;
  }
  boot().then(function () { setStatus("已更新数据源并重新加载。"); });
}

function resetUrl() {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem("stock-pwa-api");
  if ($("csv-url")) $("csv-url").value = DEFAULT_CSV;
  if ($("api-url")) $("api-url").value = PAY.apiBase || "";
  boot();
}

$("copy-order").addEventListener("click", async function () {
  const text = $("p-order").textContent || "";
  try {
    await navigator.clipboard.writeText(text);
    setStatus("订单号已复制");
  } catch (e) {
    setStatus("请长按订单号复制");
  }
});

$("paid-refresh").addEventListener("click", async function () {
  setStatus("正在核对付款…");
  const pending = JSON.parse(sessionStorage.getItem("pending-order") || "null");
  if (currentApiBase() && pending) {
    const ok = await reveal(pending.code, pending.orderId);
    setStatus(ok ? "已确认付款，估值已解锁。" : "还没查到这笔订单。");
    return;
  }
  await lookup();
});

$("lookup").addEventListener("click", lookup);
$("query").addEventListener("keydown", function (e) {
  if (e.key === "Enter") lookup();
});
$("toggle-settings").addEventListener("click", function () { $("settings").classList.toggle("open"); });
$("save-url").addEventListener("click", saveUrl);
$("reset-url").addEventListener("click", resetUrl);
$("btn-account").addEventListener("click", function () {
  if (currentUser()) showView("me");
  else openLogin();
});
$("close-login").addEventListener("click", closeLogin);
$("members-login").addEventListener("click", openLogin);
$("members-plans").addEventListener("click", function () { showView("plans"); });
$("go-plans").addEventListener("click", function () { showView("plans"); });
$("article-back").addEventListener("click", function () { showView(state.lastArticleList || "public"); });
$("send-sms").addEventListener("click", async function () {
  const phone = $("login-phone").value.trim();
  if (!/^1[3-9]\d{9}$/.test(phone)) {
    $("login-msg").textContent = "请输入 11 位大陆手机号";
    return;
  }
  try {
    const data = await sendSms(phone);
    $("login-msg").textContent = data.message || "验证码已发送";
  } catch (err) {
    $("login-msg").textContent = err.message;
  }
});
$("do-login").addEventListener("click", async function () {
  const phone = $("login-phone").value.trim();
  const code = $("login-code").value.trim();
  try {
    await loginWithSms(phone, code);
    closeLogin();
    renderMemberList();
  } catch (err) {
    $("login-msg").textContent = err.message;
  }
});
$("copy-vip-order").addEventListener("click", async function () {
  try {
    await navigator.clipboard.writeText($("v-order").textContent || "");
    alert("订单号已复制");
  } catch (e) {
    alert("请长按订单号复制");
  }
});
$("vip-refresh").addEventListener("click", refreshVip);
$("tabs").addEventListener("click", function (e) {
  const btn = e.target.closest("[data-view]");
  if (!btn) return;
  showView(btn.dataset.view);
});

const memberTabs = $("member-tabs");
if (memberTabs) {
  memberTabs.addEventListener("click", function (e) {
    const btn = e.target.closest("[data-level]");
    if (!btn) return;
    state.memberLevel = btn.dataset.level;
    renderMemberList();
  });
}

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch(function () {});
}



// ==================== 市场概览（纯前端免费） ====================
const MARKET_ITEMS = [
  { id: 'btc', name: 'BTC', type: 'btc' },
  { id: 'dji', name: '道琼斯', symbol: '^DJI', type: 'us' },
  { id: 'gspc', name: '标普500', symbol: '^GSPC', type: 'us' },
  { id: 'ixic', name: '纳斯达克', symbol: '^IXIC', type: 'us' },
  { id: 'sh', name: '上证指数', sina: 's_sh000001', type: 'cn' },
  { id: 'sz', name: '深证成指', sina: 's_sz399001', type: 'cn' },
  { id: 'cyb', name: '创业板指', sina: 's_sz399006', type: 'cn' }
];

async function fetchBTC() {
  try {
    // CoinGecko（免费无Key）
    const res = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd&include_24hr_change=true');
    const data = await res.json();
    const price = data.bitcoin.usd;
    const change = data.bitcoin.usd_24h_change;
    return { price, change };
  } catch (e) {
    // 备用 Coinbase
    try {
      const res = await fetch('https://api.coinbase.com/v2/prices/BTC-USD/spot');
      const data = await res.json();
      return { price: parseFloat(data.data.amount), change: null };
    } catch (e2) {
      return null;
    }
  }
}

async function fetchUSIndex(symbol) {
  try {
    // 使用免费CORS代理 + Yahoo
    const url = `https://proxy.cors.dev/https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=1d&interval=1d`;
    const res = await fetch(url);
    const data = await res.json();
    const meta = data.chart.result[0].meta;
    const price = meta.regularMarketPrice;
    const prev = meta.chartPreviousClose || meta.previousClose;
    const change = ((price - prev) / prev) * 100;
    return { price, change };
  } catch (e) {
    return null;
  }
}

// 新浪A股指数（JSONP方式，绕过CORS）
function fetchSinaIndex(list) {
  return new Promise((resolve) => {
    const callbackName = 'sina_cb_' + Date.now();
    window[callbackName] = function (data) {
      // 新浪返回的是字符串，需要自己解析
      resolve(data);
      delete window[callbackName];
      script.remove();
    };
    const script = document.createElement('script');
    // 注意：新浪实际是返回 var hq_str_xxx=... 的形式，这里用一个兼容写法
    script.src = `https://hq.sinajs.cn/list=${list.join(',')}&_=${Date.now()}`;
    script.onerror = () => resolve(null);
    document.body.appendChild(script);

    // 因为新浪不是标准JSONP，我们改用另一种更可靠的方式
    // 实际推荐用下面的备用方案
  });
}


// 更稳定的A股指数获取（腾讯接口）
async function fetchCNIndices() {
  const codes = ['s_sh000001', 's_sz399106', 's_sz399102', 's_sh000680']; // 上证、深证综指、创业板综指、科创板综指



  
  const results = {};

  try {
    // 腾讯接口，尝试直接请求 + 备用代理
    const url = `https://qt.gtimg.cn/q=${codes.join(',')}`;
    
    let text = '';
    try {
      // 先尝试直接请求（部分环境可用）
      const res = await fetch(url, { mode: 'cors' });
      text = await res.text();
    } catch (e) {
      // 直接失败就走免费代理
      const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`;
      const res = await fetch(proxyUrl);
      text = await res.text();
    }

    // 腾讯返回格式：v_s_sh000001="1~上证指数~000001~xxxx~..."
    codes.forEach(code => {
      const reg = new RegExp(`v_${code}="([^"]+)"`);
      const match = text.match(reg);
      if (match) {
        const parts = match[1].split('~');
        // 腾讯简要格式：1~名称~代码~当前价~涨跌额~涨跌幅~...
        results[code] = {
          name: parts[1],
          price: parseFloat(parts[3]),
          change: parseFloat(parts[5])  // 涨跌幅已经是百分比
        };
      }
    });
  } catch (e) {
    console.warn('A股指数获取失败', e);
  }
  return results;
}




async function updateMarketOverview() {
  const listEl = document.getElementById('market-list');
  const timeEl = document.getElementById('market-update-time');
  if (!listEl) return;

  listEl.innerHTML = '<div style="grid-column:1/-1;color:#888;">加载中...</div>';

  const [btc, dji, gspc, ixic, cn] = await Promise.all([
    fetchBTC(),
    fetchUSIndex('^DJI'),
    fetchUSIndex('^GSPC'),
    fetchUSIndex('^IXIC'),
    fetchCNIndices()
  ]);

  const items = [
    { name: 'BTC', data: btc },
    { name: '道琼斯', data: dji },
    { name: '标普500', data: gspc },
    { name: '纳斯达克', data: ixic },
    { name: '上证指数', data: cn['s_sh000001'] },
    { name: '深圳综指', data: cn['s_sz399106'] },
    { name: '创业板综指', data: cn['s_sz399102'] },
    { name: '科创综指', data: cn['s_sh000680'] }
  ];

  listEl.innerHTML = items.map(item => {
    if (!item.data) {
      return `<div style="padding:6px 8px;background:#f8f8f8;border-radius:6px;cursor:pointer;" title="点击查看 TradingView 专业图表">
        <div style="font-weight:600;">${item.name}</div>
        <div style="color:#999;">--</div>
      </div>`;
    }
    const price = item.data.price;
    const change = item.data.change;
    const color = change > 0 ? '#dc2626' : change < 0 ? '#16a34a' : '#666';
    const sign = change > 0 ? '+' : '';
    return `<div style="padding:6px 8px;background:#f8f8f8;border-radius:6px;cursor:pointer;" title="点击查看 TradingView 专业图表">
      <div style="font-weight:600;margin-bottom:2px;">${item.name}</div>
      <div style="font-size:15px;">${typeof price === 'number' ? price.toLocaleString(undefined, {maximumFractionDigits: 2}) : price}</div>
      <div style="color:${color};font-size:12px;">${change != null ? sign + change.toFixed(2) + '%' : '--'}</div>
    </div>`;
  }).join('');

  if (timeEl) {
    timeEl.textContent = '更新于 ' + new Date().toLocaleTimeString();
  }
}


// 页面加载后执行，并每30秒刷新一次
document.addEventListener('DOMContentLoaded', () => {
  updateMarketOverview();
  setInterval(updateMarketOverview, 30 * 1000);
});

// ==================== 点击打开 TradingView 专业图表 ====================
const TV_SYMBOLS = {
  'BTC':        'BINANCE:BTCUSDT',
  '道琼斯':     'DJ:DJI',
  '标普500':    'SP:SPX',
  '纳斯达克':   'NASDAQ:IXIC',
  '上证指数':   'SSE:000001',
  '深圳综指':   'SZSE:399106',
  '创业板综指': 'SZSE:399102',
  '科创综指':   'SSE:000680'
};

document.addEventListener('click', function (e) {
  const card = e.target.closest('#market-list > div');
  if (!card) return;

  const name = card.querySelector('div')?.textContent?.trim();
  if (!name || !TV_SYMBOLS[name]) return;

  const symbol = TV_SYMBOLS[name];
  const url = `https://www.tradingview.com/chart/?symbol=${encodeURIComponent(symbol)}`;
  window.open(url, '_blank');
});





boot();
