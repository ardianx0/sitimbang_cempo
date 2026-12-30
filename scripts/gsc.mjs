import { token } from "./gsc-auth.mjs";
const origin = "https://www.tpaputricempo.site";
const api = "https://www.googleapis.com/webmasters/v3/sites";
const action = process.argv[2];
async function run() {
  const access = await token(action === "login");
  async function call(url, body) {
    const res = await fetch(url, {
      redirect: "error",
      signal: AbortSignal.timeout(25000),
      method: body ? "POST" : "GET",
      headers: {
        authorization: "Bearer " + access,
        "content-type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok)
      throw Error("Search Console API gagal dengan HTTP " + res.status);
    return res.json();
  }
  const sites = (await call(api)).siteEntry ?? [];
  const site = ["sc-domain:tpaputricempo.site", origin + "/"]
    .map((s) =>
      sites.find(
        (r) => r.siteUrl === s && r.permissionLevel !== "siteUnverifiedUser",
      ),
    )
    .find(Boolean);
  if (!site)
    throw Error(
      "Akun ini tidak memiliki akses terverifikasi ke properti SiTimbang.",
    );
  console.log(site.siteUrl, site.permissionLevel);
  if (action === "login") return;
  const base = api + "/" + encodeURIComponent(site.siteUrl);
  if (action === "sitemap") {
    const result = await call(base + "/sitemaps");
    console.log(JSON.stringify(result.sitemap ?? [], null, 2));
    return;
  }
  if (action === "inspect") {
    const url = new URL(process.argv[3] || "/publikasi", origin);
    if (url.origin !== origin || url.username || url.password)
      throw Error("Hanya URL SiTimbang yang didukung.");
    const r = await call(
      "https://searchconsole.googleapis.com/v1/urlInspection/index:inspect",
      { inspectionUrl: url.href, siteUrl: site.siteUrl, languageCode: "id-ID" },
    );
    const { verdict, coverageState, lastCrawlTime, googleCanonical } =
      r.inspectionResult.indexStatusResult;
    console.log({
      url: url.href,
      verdict,
      coverageState,
      lastCrawlTime,
      googleCanonical,
    });
    return;
  }
  const day = (n) =>
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Los_Angeles",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date(Date.now() - n * 86400000));
  const range = { startDate: day(30), endDate: day(3) };
  const dimensions = { overview: [], keywords: ["query"], pages: ["page"] }[
    action
  ];
  if (!dimensions) throw Error("Perintah tidak dikenal.");
  const result = await call(base + "/searchAnalytics/query", {
    ...range,
    dimensions,
    rowLimit: 20,
    type: "web",
    dataState: "final",
  });
  console.log(range);
  console.table(
    (result.rows ?? []).map((r) => ({
      hasil: r.keys?.[0] ?? "Total",
      klik: r.clicks,
      tayangan: r.impressions,
      ctr: (100 * r.ctr).toFixed(2) + "%",
      posisi: r.position.toFixed(2),
    })),
  );
}
run().catch((e) => {
  console.error(
    e instanceof SyntaxError
      ? "Format kredensial atau respons tidak valid."
      : e.message,
  );
  process.exitCode = 1;
});
