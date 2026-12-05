// The English research edition retains year-first dates and original currency codes.
export const displayLocale = "en-CA";
export type DisplayPart = string | { decimal: string } | { integer: number };

export function createDisplayFormat(locale: string) {
  const integer = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const measured = new Intl.NumberFormat(locale, { maximumSignificantDigits: 21 });
  const year = new Intl.NumberFormat(locale, { useGrouping: false, minimumIntegerDigits: 4 });
  const digits = Array.from({ length: 10 }, (_, i) => integer.format(i));
  const signed = new Intl.NumberFormat(locale, { minimumFractionDigits: 1 });
  const patterns = [signed.formatToParts(1.1), signed.formatToParts(-1.1)];
  const date = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { timeZone: "UTC", calendar: "gregory", ...options });
  const month = date({ year: "numeric", month: "2-digit" });
  const day = date({ year: "numeric", month: "2-digit", day: "2-digit" });
  const timestamp = date({ year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", fractionalSecondDigits: 3,
    hourCycle: "h23", timeZoneName: "short" });

  function number(value: number | string | bigint): string {
    if (typeof value === "number") return measured.format(value);
    if (typeof value === "bigint") return integer.format(value);
    const match = /^(-?)(\d+)(?:\.(\d+))?$/.exec(value);
    if (!match) throw new TypeError("Expected a PostgreSQL decimal or integer");
    const [, sign, whole, fraction] = match;
    // Format the integer and the source's entire fraction separately. PostgreSQL
    // numeric can exceed both IEEE precision and Intl's fractional-digit limit.
    const parts = patterns[sign ? 1 : 0];
    return parts.map(part => {
      if (part.type === "integer") return integer.format(BigInt(whole));
      if (part.type === "fraction") return fraction?.replace(/\d/g, d => digits[Number(d)]) ?? "";
      if (part.type === "decimal" && !fraction) return "";
      return part.value;
    }).join("");
  }

  function period(value: string | number | null): string | null {
    if (value === null) return null;
    const text = String(value);
    if (/^\d{4}$/.test(text)) return year.format(Number(text));
    const quarter = /^(\d{4})-Q([1-4])$/.exec(text);
    if (quarter) return year.format(Number(quarter[1])) + "-Q" + digits[Number(quarter[2])];
    if (/^\d{4}-\d{2}$/.test(text)) return month.format(new Date(text + "-01T00:00:00Z"));
    if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return day.format(new Date(text + "T00:00:00Z"));
    throw new TypeError("Expected a reported year, quarter, month or day");
  }

  return {
    number,
    period,
    timestamp: (value: Date | string) => timestamp.format(typeof value === "string" ? new Date(value) : value),
    currency: (value: string | null, code: string, missing: string) =>
      (value === null ? missing : number(value)) + " " + code,
    statement: (parts: DisplayPart[] | null | undefined, canonical: string) =>
      parts ? parts.map(p => typeof p === "string" ? p : number("decimal" in p ? p.decimal : p.integer)).join("") : canonical,
  };
}

export const display = createDisplayFormat(displayLocale);
