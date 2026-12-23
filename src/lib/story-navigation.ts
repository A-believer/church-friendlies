export const librarySlug = (s: string) => s === "Law (Pentateuch / Torah)" ? "law" : s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const sectionSlug = (title: string, testament: string) => title === "History" && testament === "New Testament" ? "new-testament-history" : librarySlug(title);

