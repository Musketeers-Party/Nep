export type UUID = `${string}-${string}-${string}-${string}-${string}`;

type TimeZone = "Z" | `${"+" | "-"}${number}:${number}`;
export type Timestamp =
  `${number}-${number}-${number}T${number}:${number}:${number}${TimeZone}`;

export const NilUuid = "00000000-0000-0000-0000-000000000000";

export const UuidPattern = /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i;

export interface Picture {
  uri: string;
  name: string;
  type: "image/jpeg" | "image/png";
}
