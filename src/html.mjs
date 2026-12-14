const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escapes text for use in HTML content and attributes. */
export function esc(text) {
  return String(text).replace(/[&<>"']/g, (char) => ENTITIES[char]);
}

/** Escapes text, then renders **bold** as <strong>. */
export function rich(text) {
  return esc(text).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
}
