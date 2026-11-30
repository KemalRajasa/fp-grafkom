/** Elemen DOM kecil: tag, kelas, dan teks (dipakai panel info, petunjuk, dan pemilih tampilan). */
export function el(tag, className, text) {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text !== undefined) e.textContent = text;
  return e;
}
