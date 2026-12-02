export const defined = <T extends object>(value: T) =>
  Object.fromEntries(
    Object.entries(value).filter(([, v]) => v !== undefined),
  ) as { [K in keyof T]: Exclude<T[K], undefined> };
export const coordinates = (value: {
  latitude: unknown;
  longitude: unknown;
}) =>
  value.latitude == null || value.longitude == null
    ? null
    : { lat: Number(value.latitude), lng: Number(value.longitude) };
export function shiftInstants(date: Date, startTime: string, endTime: string) {
  const key = date.toISOString().slice(0, 10);
  const startsAt = new Date(`${key}T${startTime}:00+07:00`);
  let endsAt = new Date(
    `${key}T${endTime === "24:00" ? "00:00" : endTime}:00+07:00`,
  );
  if (endsAt <= startsAt) endsAt = new Date(endsAt.getTime() + 86400000);
  return { startsAt, endsAt };
}
