export const decodeHtmlEntities = (text: string) => {
  const parser = new DOMParser();
  const decoded = parser.parseFromString(text.replaceAll("<", "&lt;").replaceAll(">", "&gt;"), "text/html").body.textContent;
  return decoded || "";
};