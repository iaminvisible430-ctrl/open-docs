import { nanoid } from "nanoid";

export function createDocId(): string {
  return nanoid(10);
}
