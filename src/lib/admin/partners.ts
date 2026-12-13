"use server";
import { z } from "zod";
import { db } from "@/lib/db";
import { assertSession } from "@/lib/session";
import { SETTING_KEYS } from "@/lib/settings";
import { run } from "./result";

const text = (max: number) => z.string().trim().max(max, "INVALID").default("");
const name = z.object({
  id: z.string().trim().min(1).max(60),
  name: z.string().trim().min(1, "NAME_REQUIRED").max(80, "INVALID"),
  nameAr: text(80),
  visible: z.boolean(),
});
const list = z.array(name).max(60, "INVALID");
const schema = z.object({
  visible: z.boolean(),
  titleEn: z.string().trim().min(3, "TITLE_REQUIRED").max(200, "INVALID"),
  titleAr: text(200),
  introEn: text(1200),
  introAr: text(1200),
  inTitleEn: text(80),
  inTitleAr: text(80),
  inSubEn: text(120),
  inSubAr: text(120),
  outTitleEn: text(80),
  outTitleAr: text(80),
  outSubEn: text(120),
  outSubAr: text(120),
  hubEn: text(160),
  hubAr: text(160),
  manufacturers: list,
  operators: list,
});
export type PartnersInput = z.input<typeof schema>;

/** Saves the home page partners section (texts + both ordered lists). Editors and admins. */
export async function savePartners(input: PartnersInput) {
  return run(async () => {
    await assertSession();
    const value = JSON.stringify(schema.parse(input));
    await db.setting.upsert({ where: { key: SETTING_KEYS.partners }, update: { value }, create: { key: SETTING_KEYS.partners, value } });
  });
}
