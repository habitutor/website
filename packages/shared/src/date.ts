const DAY_MS = 24 * 60 * 60 * 1000;
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

/**
 * Awal hari (jam 00.00 WIB) untuk waktu yang diberikan.
 * Tidak bergantung pada zona waktu server: server production berjalan dengan jam UTC,
 * sehingga `setHours(0)` biasa membuat hari baru baru dimulai jam 07.00 WIB.
 */
export function getStartOfDay(date = new Date()): Date {
  const wibDay = Math.floor((date.getTime() + WIB_OFFSET_MS) / DAY_MS);
  return new Date(wibDay * DAY_MS - WIB_OFFSET_MS);
}
