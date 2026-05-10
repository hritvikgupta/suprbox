export function isOutsideWindow(windowValue: string, time: Date | string | undefined): boolean {
  const date = time instanceof Date ? time : new Date(time || Date.now());
  const match = windowValue.match(/(\d{2}):(\d{2})-(\d{2}):(\d{2})/);
  if (!match) return false;

  const day = date.getDay(); // 0=Sun, 1=Mon ... 6=Sat
  const minutes = date.getHours() * 60 + date.getMinutes();
  const start = Number(match[1]) * 60 + Number(match[2]);
  const end = Number(match[3]) * 60 + Number(match[4]);

  const dayMap: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  const prefix = windowValue.replace(/\d{2}:\d{2}-\d{2}:\d{2}.*/, '').trim();
  let allowedDays: Set<number>;
  if (!prefix || /^Mon-Sun$/i.test(prefix) || /^All$/i.test(prefix)) {
    allowedDays = new Set([0, 1, 2, 3, 4, 5, 6]);
  } else if (/^Mon-Fri$/i.test(prefix)) {
    allowedDays = new Set([1, 2, 3, 4, 5]);
  } else if (/^Mon-Sat$/i.test(prefix)) {
    allowedDays = new Set([1, 2, 3, 4, 5, 6]);
  } else if (/^Sat-Sun$/i.test(prefix)) {
    allowedDays = new Set([0, 6]);
  } else {
    allowedDays = new Set();
    for (const token of prefix.split(/[,\s]+/)) {
      const key = Object.keys(dayMap).find((k) => k.toLowerCase() === token.toLowerCase());
      if (key) allowedDays.add(dayMap[key]);
    }
    if (allowedDays.size === 0) allowedDays = new Set([1, 2, 3, 4, 5]);
  }

  const outsideDay = !allowedDays.has(day);
  const outsideTime = minutes < start || minutes > end;
  return outsideDay || outsideTime;
}
