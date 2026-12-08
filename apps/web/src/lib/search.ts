// Case and accents do not matter in a search: "epicerie" finds "Épicerie".
const normalize = (text: string) =>
	text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Whether one of the fields contains the query. */
export function matchesSearch(fields: string[], query: string): boolean {
	return normalize(fields.join(" ")).includes(normalize(query.trim()));
}
