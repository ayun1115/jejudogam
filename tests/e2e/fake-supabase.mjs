// 화면 테스트 전용 "가짜 Supabase". 내 컴퓨터 메모리에서만 돌아서, 진짜 데이터베이스는 건드리지 않아요.
// 앱이 실제로 쓰는 기능(익명·구글 로그인, 표 읽기·쓰기, 사진 보관)과 Gemini 대답만 흉내 내요.
// RLS 같은 실제 보안 규칙까지 시험하지는 못해요.
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { checkRows } from "../../scripts/dol-csv.mjs";

const PORT = 54329;
// [예시] 바다 위 좌표의 가짜 돌하르방 (진짜 데이터 아님)
const ex = (id, region, over = {}) => ({
  id, name: `[예시] 통칭 ${id}`, official_name: null, region, lat: 33.05, lng: 126.4,
  location_desc: "[예시] 바다 위", origin: "[예시] 지어낸 시험용 문장", description: null,
  features: null, ref_photo_path: `${id}.jpg`, source: "direct", source_detail: null, is_published: true, ...over,
});
const db = {
  dolharubang: [
    ex("EX-001", "예시 A"),
    ex("EX-002", "예시 A", { official_name: "[예시] 정식 이름" }),
    ex("EX-003", "예시 B", { lat: 33.2 }),
  ],
  collections: [],
  capture_token_uses: [],
  profiles: [],
  reports: [],
  report_locations: [],
  report_quota: [],
};
// 화면 미리보기용: FAKE_DATA_CSV 에 CSV 경로를 주면 [예시] 대신 그 데이터를 보여줘요 (시험에서는 안 써요)
if (process.env.FAKE_DATA_CSV) {
  const { rows } = checkRows(readFileSync(process.env.FAKE_DATA_CSV, "utf8"));
  db.dolharubang = rows.map((r) => ({ ...r, source: "direct", is_published: true }));
}
const users = new Map();
const googleUsers = new Map(); // 가짜 구글 계정 이름 → 사용자
const codes = new Map(); // 구글에서 돌아올 때 쓰는 1회용 코드
let nextId = 1;

function newUser(over) {
  const user = { id: randomUUID(), aud: "authenticated", role: "authenticated", is_anonymous: true, app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString(), ...over };
  users.set(`fake-${user.id}`, user);
  return user;
}
const session = (user) => ({ access_token: `fake-${user.id}`, refresh_token: `refresh-${user.id}`, token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user });
const files = new Map();

const readBody = async (req) => {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  return Buffer.concat(chunks);
};
const matches = (row, params) =>
  [...params].every(([k, v]) => {
    if (["select", "order", "limit", "columns", "on_conflict"].includes(k)) return true;
    const [op, ...rest] = v.split(".");
    const value = rest.join(".");
    if (op === "eq") return String(row[k]) === value;
    if (op === "lt") return String(row[k]) < value;
    throw new Error(`가짜 서버가 모르는 조건: ${k}=${v}`);
  });

createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const send = (status, body, type = "application/json") => {
    res.writeHead(status, {
      "content-type": type,
      "access-control-allow-origin": "*",
      "access-control-allow-headers": req.headers["access-control-request-headers"] ?? "*",
      "access-control-allow-methods": "*",
    });
    res.end(Buffer.isBuffer(body) ? body : body === undefined ? "" : JSON.stringify(body));
  };
  try {
    if (req.method === "OPTIONS") return send(200);
    const p = decodeURIComponent(url.pathname);
    const body = await readBody(req);
    const json = () => JSON.parse(body.toString() || "null");

    if (p === "/health") return send(200, { ok: true });
    if (p === "/__files") return send(200, [...files.keys()]);

    if (p === "/auth/v1/signup") {
      return send(200, session(newUser()));
    }
    // 가짜 구글 로그인. 어느 구글 계정인지는 시험이 넣은 쿠키(google=이름)로 정하고, "cancel"이면 취소한 것으로 봐요.
    const me = users.get((req.headers.authorization ?? "").replace("Bearer ", ""));
    if (p === "/auth/v1/settings") return send(200, { external: { google: true, anonymous_users: true } });
    if (p === "/auth/v1/user/identities/authorize") {
      if (!me) return send(401, { message: "invalid" });
      return send(200, { url: `http://127.0.0.1:${PORT}/auth/v1/authorize?link=${me.id}&redirect_to=${encodeURIComponent(url.searchParams.get("redirect_to"))}` });
    }
    if (p === "/auth/v1/authorize") {
      const back = new URL(url.searchParams.get("redirect_to"));
      const go = (query) => {
        for (const [k, v] of Object.entries(query)) back.searchParams.set(k, v);
        res.writeHead(302, { location: back.href });
        res.end();
      };
      const name = /google=([\w-]+)/.exec(req.headers.cookie ?? "")?.[1] ?? "example";
      if (name === "cancel") return go({ error: "access_denied", error_description: "cancelled" });
      const link = users.get(`fake-${url.searchParams.get("link")}`);
      const known = googleUsers.get(name);
      if (link && known && known !== link) return go({ error: "server_error", error_code: "identity_already_exists", error_description: "exists" });
      const user = known ?? link ?? newUser();
      Object.assign(user, { is_anonymous: false, email: `${name}@example.com` });
      googleUsers.set(name, user);
      const code = randomUUID();
      codes.set(code, user);
      return go({ code });
    }
    if (p === "/auth/v1/token") {
      const { auth_code, refresh_token } = json();
      const user = auth_code ? codes.get(auth_code) : users.get((refresh_token ?? "").replace("refresh-", "fake-"));
      codes.delete(auth_code);
      return user ? send(200, session(user)) : send(400, { error_code: "bad_code", message: "invalid" });
    }
    if (p === "/auth/v1/logout") return send(204);
    if (p.startsWith("/auth/v1/admin/users/")) {
      const id = p.split("/").pop();
      const user = users.get(`fake-${id}`);
      if (!user) return send(404, { error_code: "user_not_found", message: "not found" });
      if (req.method === "GET") return send(200, user);
      users.delete(`fake-${id}`);
      for (const [name, u] of googleUsers) if (u.id === id) googleUsers.delete(name);
      return send(200, {});
    }
    if (p.startsWith("/__rows/")) return send(200, db[p.slice("/__rows/".length)]); // 시험에서 저장 결과를 확인할 때
    if (p === "/auth/v1/user") {
      return me ? send(200, me) : send(401, { message: "invalid" });
    }

    if (p.startsWith("/rest/v1/")) {
      const table = p.slice("/rest/v1/".length);
      const rows = db[table];
      if (!rows) return send(404, { message: `없는 표: ${table}` });
      const hit = rows.filter((r) => matches(r, url.searchParams));
      if (req.method === "GET" && table === "reports") {
        return send(200, hit.map((r) => ({ ...r, report_locations: db.report_locations.find((l) => l.report_id === r.id) ?? null })));
      }
      if (req.method === "GET") return send(200, hit);
      if (req.method === "POST") {
        const row = json();
        // 데이터 넣기(import:data)는 여러 줄을 한 번에 보내요
        if (Array.isArray(row)) {
          for (const r of row) {
            const same = rows.find((x) => x.id === r.id);
            if (same) Object.assign(same, r);
            else rows.push(r);
          }
          return send(201);
        }
        if (table === "capture_token_uses" && rows.some((r) => r.jti === row.jti)) return send(409, { code: "23505", message: "duplicate" });
        if (table === "collections") Object.assign(row, { id: nextId++, alias: null, collected_at: new Date().toISOString() });
        if (table === "reports") Object.assign(row, { status: "pending", created_at: new Date().toISOString() });
        const keys = url.searchParams.get("on_conflict")?.split(",");
        const same = keys && rows.find((r) => keys.every((k) => r[k] === row[k]));
        if (same) return send(200, [Object.assign(same, row)]);
        rows.push({ used_at: new Date().toISOString(), ...row });
        return send(201);
      }
      if (req.method === "PATCH") {
        hit.forEach((r) => Object.assign(r, json()));
        return send(200, hit);
      }
      if (req.method === "DELETE") {
        db[table] = rows.filter((r) => !hit.includes(r));
        return send(204);
      }
    }

    if (p.startsWith("/storage/v1/object/ref-photos/") && req.method === "POST") {
      files.set(p.split("/object/")[1], body);
      return send(200, { Id: randomUUID(), Key: p.split("/object/")[1] });
    }
    // 기준 사진 흉내 (JPEG 앞부분만)
    if (p.startsWith("/storage/v1/object/ref-photos/")) return send(200, Buffer.from([0xff, 0xd8, 0xff, 0xe0]), "image/jpeg");

    // 가짜 Gemini: 시험이 사진 끝에 붙인 "AI:대답"대로 대답해요. 없으면 "돌하르방은 맞는데 어느 것인지는 모르겠음"
    if (p === "/v1beta/interactions") {
      const photo = Buffer.from(json().input.find((x) => x.type === "image").data, "base64").toString("latin1");
      const says = photo.match(/AI:(\w+)$/)?.[1] ?? "unsure";
      if (says === "limit") return send(429, { error: { code: "quota_exceeded", message: "fake" } });
      const text = JSON.stringify(says === "wall" ? { statue: false, match: "none" } : { statue: true, match: says });
      return send(200, { status: "completed", steps: [{ type: "model_output", content: [{ type: "text", text }] }] });
    }

    if (p === "/storage/v1/object/list/capture-photos") {
      const { prefix } = json();
      return send(200, [...files.keys()].filter((f) => f.startsWith(`${prefix}/`)).map((f) => ({ name: f.slice(prefix.length + 1), id: f })));
    }
    if (p === "/storage/v1/object/move") {
      const { sourceKey, destinationKey } = json();
      if (!files.has(sourceKey)) return send(404, { message: "not found" });
      files.set(destinationKey, files.get(sourceKey));
      files.delete(sourceKey);
      return send(200, { message: "ok" });
    }
    if (p.startsWith("/storage/v1/object/report-photos/") && req.method === "POST") {
      const path = p.split("/object/")[1];
      files.set(path, body);
      return send(200, { Id: randomUUID(), Key: path });
    }

    const bucket = "capture-photos";
    if (p === `/storage/v1/object/sign/${bucket}`) {
      return send(200, json().paths.map((path) => ({ path, error: null, signedURL: `/object/public-fake/${path}` })));
    }
    if (p.startsWith(`/storage/v1/object/sign/${bucket}/`)) {
      return send(200, { signedURL: `/object/public-fake/${p.split(`/sign/${bucket}/`)[1]}` });
    }
    if (p.startsWith("/storage/v1/object/public-fake/")) {
      const f = files.get(p.split("/public-fake/")[1]);
      return f ? send(200, f, "image/jpeg") : send(404, { message: "not found" });
    }
    if (p === `/storage/v1/object/${bucket}` && req.method === "DELETE") {
      json().prefixes.forEach((x) => files.delete(x));
      return send(200, []);
    }
    if (p.startsWith(`/storage/v1/object/${bucket}/`) && req.method === "POST") {
      const path = p.split(`/object/${bucket}/`)[1];
      files.set(path, body);
      return send(200, { Id: randomUUID(), Key: `${bucket}/${path}` });
    }
    send(404, { message: `가짜 서버에 없는 주소: ${req.method} ${p}` });
  } catch (e) {
    console.error(e);
    send(500, { message: String(e) });
  }
}).listen(PORT, "127.0.0.1", () => console.log(`fake supabase :${PORT}`));
