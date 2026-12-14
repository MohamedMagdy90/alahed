// One-off, idempotent content update (2026-12-14): founding year 1975 everywhere + Arabic corrections in the
// content that lives in the database (leadership messages, one biography, news posts, partners section).
// Guards: every change is an exact substring replacement; text that is not found (already changed, or edited by
// the client in the admin panel) is left alone and reported as "skip".
// Run on the server as the app user against the CURRENT release's modules (DRY_RUN=1 to preview):
//   set -a; . /etc/alahed/env; set +a; cd /srv/alahed/current
//   runuser -u alahed -- env DATABASE_URL="$DATABASE_URL" NODE_PATH=/srv/alahed/current/node_modules \
//     BACKUP_PATH=/srv/alahed/shared/backups/pre-arabic-$(date -u +%Y%m%d-%H%M%S).db /usr/bin/node /tmp/arabic.js
const { PrismaClient } = require("@prisma/client");
const DRY = !!process.env.DRY_RUN;

/* Leadership messages (Setting "messages"): applied to every message's text fields. */
const MESSAGES = [
  // Founding year: the site and the companies' profiles say 1975.
  ["Since our modest beginnings in 1976,", "Since our modest beginnings in 1975,"],
  ["Since our establishment in year 1976,", "Since our establishment in year 1975,"],
  ["منذ بداياتنا المتواضعة عام 1976،", "منذ بداياتنا المتواضعة عام 1975،"],
  ["منذ تأسيسنا عام 1976،", "منذ تأسيسنا عام 1975،"],
  // Arabic wording.
  ["على شعار «شريكك في الخدمة»", "على شعار «شريككم في الخدمة»"],
  ["فرص نموّ طبيعي مجزية", "فرص نموّ ذاتي مجزية"],
  ["في جعل دولة قطر واحدة من الاقتصادات الرائدة إقليميًا ودوليًا", "في جعل دولة قطر في مصاف الاقتصادات الرائدة إقليميًا ودوليًا"],
  ["ونمضي في طريقنا لرفع سقف الطموح، مع الحفاظ على عزمنا أن نكون", "ونمضي في طريقنا رافعين سقف الطموح، وعازمين على أن نكون"],
  ["وتكمن قوتنا في كوادرنا القوية والمتحفّزة والمحترفة والموهوبة التي رافقتنا لسنوات طويلة.", "وتكمن قوتنا في كوادرنا المتمكّنة والمتحمّسة والمحترفة والموهوبة، التي رافقتنا سنوات طويلة."],
  ["ونرعى موظفينا كأسرة واحدة كبيرة", "ونرعى موظفينا بوصفهم أسرة واحدة كبيرة"],
  ["وهي ترسّخ مكانتها كإحدى القوى الاقتصادية", "وهي ترسّخ مكانتها بوصفها إحدى القوى الاقتصادية"],
];

/* People, matched by English name. */
const PEOPLE = {
  "Nirav Bavisi": {
    bioAr: [["وفي شركة الخليج للهليكوبتر بمنصب رئيس المحاسبين ونائبًا للمراقب المالي", "وفي شركة الخليج للهليكوبتر رئيسًا للمحاسبين ونائبًا للمراقب المالي"]],
  },
};

/* News posts, matched by slug. */
const POSTS = {
  "celeros-channel-partner-of-the-year-2026": {
    titleAr: [["تفوز بجائزتي «شريك القناة للعام 2026» من سيليروس فلو تكنولوجي", "تفوز بجائزتين من جوائز «أفضل شريك توزيع للعام 2026» من سيليروس فلو تكنولوجي"]],
    bodyAr: [["ضمن جوائز «شريك القناة للعام 2026»", "ضمن جوائز «أفضل شريك توزيع للعام 2026»"]],
  },
  "nov-choke-valves-management-visit": {
    excerptAr: [["التقى وفد NOV للصمامات الخانقة بالسيد جاسم المنصوري", "التقى وفد NOV للصمامات الخانقة السيد جاسم المنصوري"]],
    bodyAr: [["حيث التقى بالسيد جاسم المنصوري", "حيث التقى السيد جاسم المنصوري"]],
  },
  "adipec-highlights": {
    titleAr: [["أبرز محطات معرض أديبك", "أبرز ملامح مشاركتنا في معرض أديبك"]],
    bodyAr: [["أحدث التقنيات في معدات الدوران ومنع التسرب", "أحدث التقنيات في المعدات الدوّارة ومنع التسرب"]],
  },
  "farewell-nabil-sayed-ahmed": {
    titleAr: [["وداعًا للسيد نبيل سيد أحمد", "توديع السيد نبيل سيد أحمد"]],
    bodyAr: [["وإسهاماته على مدى السنوات،", "وإسهاماته على مدى سنوات عمله معنا،"]],
  },
};

/* Partners section (Setting "partners"): the owner's English caption names three companies; the Arabic named one. */
const PARTNERS = {
  when: { inSubEn: "Through AL AHED TRADING · DOPET · PEMCO" },
  set: { inSubAr: ["عبر العهد للتجارة والمقاولات", "عبر العهد للتجارة والمقاولات · دوبت · بمكو"] },
};

function apply(text, pairs, label, log) {
  let out = text;
  for (const [from, to] of pairs) {
    if (out.includes(from)) {
      out = out.split(from).join(to);
      log(`changed: ${label}: ${from.slice(0, 48)}…`);
    }
  }
  return out;
}

(async () => {
  const db = new PrismaClient();
  const log = (s) => console.log(`    ${DRY ? "[dry] " : ""}${s}`);
  try {
    const backup = process.env.BACKUP_PATH;
    if (backup && !DRY) {
      await db.$executeRawUnsafe(`VACUUM INTO '${backup.replace(/'/g, "''")}'`);
      log(`backup: ${backup}`);
    }

    // Leadership messages
    const msg = await db.setting.findUnique({ where: { key: "messages" } });
    if (msg) {
      const value = JSON.parse(msg.value);
      let changed = false;
      for (const item of value.items || []) {
        for (const f of ["titleEn", "titleAr", "bodyEn", "bodyAr"]) {
          if (typeof item[f] !== "string") continue;
          const next = apply(item[f], MESSAGES, `message ${item.id}.${f}`, log);
          if (next !== item[f]) {
            item[f] = next;
            changed = true;
          }
        }
      }
      if (changed && !DRY) await db.setting.update({ where: { key: "messages" }, data: { value: JSON.stringify(value) } });
      if (!changed) log("skip: leadership messages (nothing to change)");
    }

    // People
    for (const [nameEn, fields] of Object.entries(PEOPLE)) {
      for (const row of await db.person.findMany({ where: { nameEn } })) {
        const data = {};
        for (const [f, pairs] of Object.entries(fields)) {
          const next = apply(row[f], pairs, `person ${nameEn}.${f}`, log);
          if (next !== row[f]) data[f] = next;
        }
        if (Object.keys(data).length && !DRY) await db.person.update({ where: { id: row.id }, data });
        if (!Object.keys(data).length) log(`skip: person ${nameEn}`);
      }
    }

    // Posts
    for (const [slug, fields] of Object.entries(POSTS)) {
      const row = await db.post.findUnique({ where: { slug } });
      if (!row) {
        log(`skip: post ${slug} (not found)`);
        continue;
      }
      const data = {};
      for (const [f, pairs] of Object.entries(fields)) {
        const next = apply(row[f], pairs, `post ${slug}.${f}`, log);
        if (next !== row[f]) data[f] = next;
      }
      if (Object.keys(data).length && !DRY) await db.post.update({ where: { id: row.id }, data });
      if (!Object.keys(data).length) log(`skip: post ${slug}`);
    }

    // Partners
    const partners = await db.setting.findUnique({ where: { key: "partners" } });
    if (partners) {
      const value = JSON.parse(partners.value);
      const ok = Object.entries(PARTNERS.when).every(([k, v]) => value[k] === v);
      const [field, [from, to]] = Object.entries(PARTNERS.set)[0];
      if (ok && value[field] === from) {
        value[field] = to;
        if (!DRY) await db.setting.update({ where: { key: "partners" }, data: { value: JSON.stringify(value) } });
        log(`changed: partners.${field}`);
      } else log("skip: partners (caption differs from the expected text)");
    }
  } finally {
    await db.$disconnect();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
