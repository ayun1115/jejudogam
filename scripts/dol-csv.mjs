// 돌하르방 CSV 읽기와 검사. 틀린 줄이 하나라도 있으면 데이터베이스에 넣지 않아요.

export const COLUMNS = [
  "id", "name", "official_name", "region", "lat", "lng", "location_desc", "origin",
  "description", "features", "pair_group", "ref_photo_path", "collected_on", "source_detail",
];
const REQUIRED = ["id", "name", "region", "lat", "lng"];
/** 제주 본섬과 부속 섬, 추자도 근처 [서, 남, 동, 북] (src/lib/map-config.ts 의 JEJU_AREAS 와 같아요) */
const AREAS = [
  [126.05, 32.95, 127.05, 33.65],
  [126.2, 33.9, 126.45, 34.03],
];

/** CSV 글자를 줄과 칸으로 나눠요 (따옴표로 감싼 쉼표·줄바꿈도 알아들어요) */
export function parseCsv(text) {
  const rows = [];
  let row = [], cell = "", quoted = false;
  const src = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const endRow = () => {
    row.push(cell);
    if (row.some((c) => c.trim())) rows.push(row);
    row = [];
    cell = "";
  };
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n") endRow();
    else cell += ch;
  }
  if (quoted) throw new Error("따옴표가 닫히지 않은 칸이 있어요.");
  if (cell || row.length) endRow();
  return rows;
}

/** @returns {{ rows: Record<string, string | number | null>[], errors: string[] }} memo_ 로 시작하는 칸은 우리끼리 보는 메모라 넣지 않아요 */
export function checkRows(text) {
  const [head = [], ...lines] = parseCsv(text);
  const names = head.map((h) => h.trim());
  const errors = [];
  for (const c of REQUIRED) if (!names.includes(c)) errors.push(`첫 줄에 "${c}" 칸이 없어요.`);
  for (const n of names) if (!COLUMNS.includes(n) && !n.startsWith("memo_")) errors.push(`모르는 칸이에요: "${n}"`);
  if (errors.length) return { rows: [], errors };

  const seen = new Set();
  const rows = lines.map((cells, i) => {
    const line = `${i + 2}번째 줄`;
    if (cells.length !== names.length) errors.push(`${line}: 칸 수가 ${names.length}개가 아니라 ${cells.length}개예요.`);
    const row = {};
    names.forEach((n, k) => {
      if (COLUMNS.includes(n)) row[n] = cells[k]?.trim() || null;
    });
    for (const c of REQUIRED) if (!row[c]) errors.push(`${line}: "${c}"가 비어 있어요.`);
    if (seen.has(row.id)) errors.push(`${line}: 번호 ${row.id}가 겹쳐요.`);
    seen.add(row.id);
    row.lat = Number(row.lat);
    row.lng = Number(row.lng);
    if (!AREAS.some(([w, s, e, n]) => row.lng >= w && row.lng <= e && row.lat >= s && row.lat <= n)) {
      errors.push(`${line}: 좌표가 제주도 밖이에요. 위도와 경도가 바뀌지 않았는지 봐주세요.`);
    }
    if (row.collected_on && !/^\d{4}-\d{2}-\d{2}$/.test(row.collected_on)) errors.push(`${line}: 날짜는 2026-12-22 처럼 적어주세요.`);
    return row;
  });
  if (!rows.length) errors.push("돌하르방이 한 줄도 없어요.");
  return { rows, errors };
}
