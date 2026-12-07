import type { Locale } from "./i18n";
import type { MenuCategoryId, MenuTag } from "./menu";

export const sceneIds = ["hero", "signature", "layers", "oven", "collection", "craft", "reserve"] as const;
export type SceneId = (typeof sceneIds)[number];

type Story = { title: string; body: string; cta: string };

export type Dictionary = {
  brand: string;
  tagline: string;
  nav: { menu: string; pizza: string; story: string; reserve: string };
  controls: { language: string; theme: string; chat: string; scene: string };
  scenes: {
    hero: Story;
    signature: Story;
    layers: Story & { eyebrow: string };
    oven: Story;
    collection: { title: string; items: [string, string, string] };
    craft: Story;
    reserve: { title: string; body: string; primary: string; secondary: string };
  };
  menu: {
    title: string;
    description: string;
    note: string;
    navLabel: string;
    currency: string;
    categories: Record<MenuCategoryId, string>;
    tags: Record<MenuTag, string>;
  };
  cart: {
    title: string;
    open: string;
    close: string;
    empty: string;
    emptyHint: string;
    clear: string;
    keepBrowsing: string;
    total: string;
    currency: string;
    count: { one: string; other: string };
    add: string;
    increase: string;
    decrease: string;
    remove: string;
    added: string;
    removed: string;
    maxReached: string;
    order: {
      title: string;
      send: string;
      copy: string;
      copied: string;
      share: string;
      whatsapp: string;
      telegram: string;
      call: string;
      note: string;
    };
  };
  footer: {
    about: string;
    columns: { title: string; links: { label: string; href: string }[] }[];
    social: string[];
    rights: string;
  };
};

const toLinks = (pairs: [string, string][]) => pairs.map(([label, href]) => ({ label, href }));

const en: Dictionary = {
  brand: "Fornello",
  tagline: "Crafted by fire",
  nav: { menu: "Menu", pizza: "Our pizza", story: "Story", reserve: "Reserve" },
  controls: { language: "فارسی", theme: "Switch between dark and light theme", chat: "Reserve a table", scene: "Go to section" },
  scenes: {
    hero: {
      title: "Crafted by fire.",
      body: "Authentic Italian pizza, naturally leavened, hand-stretched and baked in under ninety seconds in a wood-fired oven.",
      cta: "Explore the menu",
    },
    signature: {
      title: "The Fornello Signature",
      body: "San Marzano tomato, fior di latte and basil picked this morning. One pie we have not changed since opening night.",
      cta: "Explore the menu",
    },
    layers: {
      eyebrow: "Ingredients",
      title: "Every layer matters",
      body: "A slow-risen base, a bright tomato sauce and cheese that stretches. Each layer is made in-house every day.",
      cta: "Explore more",
    },
    oven: {
      title: "Finished by fire",
      body: "Our dome oven runs at 450°C. The flames leave the blistered crust and smoky edge you only get from wood.",
      cta: "Explore the menu",
    },
    collection: { title: "The Collection", items: ["Margherita", "Fornello", "Diavola"] },
    craft: {
      title: "Simple ingredients. Serious craft.",
      body: "Flour, water, salt and time. We add only what is in season and let the fire do the rest.",
      cta: "Explore the menu",
    },
    reserve: {
      title: "Your table is waiting.",
      body: "Book an evening by the oven. Walk-ins are welcome when there is space, but tables go quickly on weekends.",
      primary: "Reserve your table",
      secondary: "View full menu",
    },
  },
  menu: {
    title: "Our menu",
    description: "Wood-fired pizzas, starters, desserts and drinks.",
    note: "Prices are in Toman.",
    navLabel: "Menu categories",
    currency: "Toman",
    categories: { pizzas: "Pizzas", starters: "Starters", desserts: "Desserts", drinks: "Drinks" },
    tags: { vegetarian: "Vegetarian", spicy: "Spicy" },
  },
  cart: {
    title: "Your order",
    open: "Open your order",
    close: "Close",
    empty: "Your order is empty.",
    emptyHint: "Add dishes from the menu and they will appear here.",
    clear: "Clear order",
    keepBrowsing: "Keep browsing",
    total: "Total",
    currency: "Toman",
    count: { one: "{count} item", other: "{count} items" },
    add: "Add {name} to your order",
    increase: "One more {name}",
    decrease: "One less {name}",
    remove: "Remove {name}",
    added: "{name} added. {count} in your order.",
    removed: "{name} removed.",
    maxReached: "You can order up to {max} of one dish.",
    order: {
      title: "Fornello order",
      send: "Send your order",
      copy: "Copy order",
      copied: "Copied",
      share: "Share",
      whatsapp: "WhatsApp",
      telegram: "Telegram",
      call: "Call to order",
      note: "This sends your order as a message and the restaurant confirms it. There is no online payment yet.",
    },
  },
  footer: {
    about: "Wood-fired pizza made from simple ingredients, baked fresh to order.",
    columns: [
      { title: "Menu", links: toLinks([["Pizzas","/menu#pizzas"],["Starters","/menu#starters"],["Desserts","/menu#desserts"],["Drinks","/menu#drinks"]]) },
      { title: "Our pizza", links: toLinks([["Story","#craft"],["Ingredients","#layers"],["The oven","#oven"]]) },
      { title: "Reserve", links: toLinks([["Contact","#reserve"],["Location","#reserve"]]) },
    ],
    social: ["Instagram", "Facebook", "YouTube"],
    rights: "All rights reserved.",
  },
};

const fa: Dictionary = {
  brand: "فورنلو",
  tagline: "ساخته‌شده با آتش",
  nav: { menu: "منو", pizza: "پیتزاهای ما", story: "داستان ما", reserve: "رزرو" },
  controls: { language: "English", theme: "تغییر تم تیره و روشن", chat: "رزرو میز", scene: "رفتن به بخش" },
  scenes: {
    hero: {
      title: "ساخته‌شده با آتش.",
      body: "پیتزای اصیل ایتالیایی با خمیر طبیعی، کشیده‌شده با دست و پخته‌شده در کمتر از نود ثانیه در کوره هیزمی.",
      cta: "دیدن منو",
    },
    signature: {
      title: "پیتزای امضای فورنلو",
      body: "گوجه سن‌مارزانو، موتزارلای تازه و ریحانی که همان صبح چیده شده. پیتزایی که از شب افتتاحیه تغییرش نداده‌ایم.",
      cta: "دیدن منو",
    },
    layers: {
      eyebrow: "مواد اولیه",
      title: "هر لایه اهمیت دارد",
      body: "خمیری که آرام ور آمده، سس گوجهٔ شاداب و پنیری که کش می‌آید. همهٔ لایه‌ها هر روز در همین آشپزخانه تهیه می‌شوند.",
      cta: "بیشتر بدانید",
    },
    oven: {
      title: "تمام‌شده با آتش",
      body: "کورهٔ گنبدی ما روی ۴۵۰ درجه کار می‌کند. شعله، لبهٔ تاول‌زده و عطر دودی‌ای را می‌دهد که فقط هیزم می‌سازد.",
      cta: "دیدن منو",
    },
    collection: { title: "مجموعه", items: ["مارگاریتا", "فورنلو", "دیاولا"] },
    craft: {
      title: "مواد ساده. هنر جدی.",
      body: "آرد، آب، نمک و زمان. فقط آنچه در فصل خودش است را اضافه می‌کنیم و بقیه را به آتش می‌سپاریم.",
      cta: "دیدن منو",
    },
    reserve: {
      title: "میز شما آماده است.",
      body: "یک شب کنار کوره رزرو کنید. اگر جا باشد بدون رزرو هم می‌پذیریم، ولی آخر هفته‌ها میزها زود پر می‌شوند.",
      primary: "رزرو میز",
      secondary: "منوی کامل",
    },
  },
  menu: {
    title: "منوی ما",
    description: "پیتزاهای هیزمی، پیش‌غذا، دسر و نوشیدنی.",
    note: "قیمت‌ها به تومان است.",
    navLabel: "دسته‌بندی منو",
    currency: "تومان",
    categories: { pizzas: "پیتزاها", starters: "پیش‌غذاها", desserts: "دسرها", drinks: "نوشیدنی‌ها" },
    tags: { vegetarian: "گیاهی", spicy: "تند" },
  },
  cart: {
    title: "سفارش شما",
    open: "باز کردن سفارش",
    close: "بستن",
    empty: "سفارش شما خالی است.",
    emptyHint: "غذاها را از منو اضافه کنید تا اینجا نمایش داده شوند.",
    clear: "پاک کردن سفارش",
    keepBrowsing: "ادامهٔ مرور منو",
    total: "جمع کل",
    currency: "تومان",
    count: { one: "{count} مورد", other: "{count} مورد" },
    add: "افزودن {name} به سفارش",
    increase: "یکی بیشتر {name}",
    decrease: "یکی کمتر {name}",
    remove: "حذف {name}",
    added: "{name} اضافه شد. {count} مورد در سفارش شماست.",
    removed: "{name} حذف شد.",
    maxReached: "از هر غذا حداکثر {max} عدد می‌توانید سفارش دهید.",
    order: {
      title: "سفارش فورنلو",
      send: "ارسال سفارش",
      copy: "کپی سفارش",
      copied: "کپی شد",
      share: "اشتراک‌گذاری",
      whatsapp: "واتساپ",
      telegram: "تلگرام",
      call: "تماس برای سفارش",
      note: "سفارش شما به‌صورت پیام ارسال می‌شود و رستوران آن را تأیید می‌کند. هنوز پرداخت آنلاین وجود ندارد.",
    },
  },
  footer: {
    about: "پیتزای هیزمی از مواد ساده که تازه و سفارشی پخته می‌شود.",
    columns: [
      { title: "منو", links: toLinks([["پیتزاها","/menu#pizzas"],["پیش‌غذاها","/menu#starters"],["دسرها","/menu#desserts"],["نوشیدنی‌ها","/menu#drinks"]]) },
      { title: "پیتزاهای ما", links: toLinks([["داستان ما","#craft"],["مواد اولیه","#layers"],["کوره","#oven"]]) },
      { title: "رزرو", links: toLinks([["تماس","#reserve"],["آدرس","#reserve"]]) },
    ],
    social: ["اینستاگرام", "فیسبوک", "یوتیوب"],
    rights: "تمامی حقوق محفوظ است.",
  },
};

const dictionaries: Record<Locale, Dictionary> = { en, fa };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}
