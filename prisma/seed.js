import dotenv from "dotenv";
import { existsSync } from "node:fs";

// .env перебивает системные переменные windows
dotenv.config({ override: true });

// Prisma Client не хранится в git — он создается командой `npm run generate`.
// Генератор 7.10 создает client.ts; проверяем и client.js на случай будущих версий.
const clientDir = new URL("../src/generated/prisma/", import.meta.url);
if (!existsSync(new URL("client.ts", clientDir)) && !existsSync(new URL("client.js", clientDir))) {
  console.error("Prisma Client не сгенерирован. Сначала выполните: npm run generate");
  process.exit(1);
}

// Заливка данных требует подключение к базе: проверяем переменную заранее
// и показываем понятную инструкцию вместо ошибки подключения.
if (!process.env.DATABASE_URL) {
  console.error(
    "Переменная окружения DATABASE_URL не задана. Скопируйте .env.example в .env " +
      "(Windows: copy .env.example .env), заполните её и повторите команду."
  );
  process.exit(1);
}

const { PrismaClient } = await import("../src/generated/prisma/client.js");
const { PrismaPg } = await import("@prisma/adapter-pg");
const { default: bcrypt } = await import("bcryptjs");

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const CATEGORIES = [
  "Смартфоны",
  "Ноутбуки",
  "Наушники",
  "Смарт-часы",
  "Планшеты",
  "Аксессуары",
];

const PRODUCTS = [
  { category: "Смартфоны", name: "Smartphone A15 128 ГБ", description: "6.5\" IPS, 8 ГБ ОЗУ, камера 50 Мп, батарея 5000 мА·ч", price: 89990, stock: 25 },
  { category: "Смартфоны", name: "Smartphone X Pro 256 ГБ", description: "OLED 120 Гц, 12 ГБ ОЗУ, двойная камера 108 Мп, быстрая зарядка", price: 189990, stock: 12 },
  { category: "Смартфоны", name: "Smartphone Lite 64 ГБ", description: "6.1\" HD+, 4 ГБ ОЗУ, компактный и недорогой", price: 54990, stock: 40 },
  { category: "Ноутбуки", name: "Laptop Pro 14 Ryzen 7", description: "14\" 2.8K, Ryzen 7, 16 ГБ ОЗУ, SSD 512 ГБ, алюминиевый корпус", price: 329990, stock: 8 },
  { category: "Ноутбуки", name: "Laptop Air 15 i5", description: "15.6\" FHD, Core i5, 8 ГБ ОЗУ, SSD 256 ГБ, 1.4 кг", price: 219990, stock: 15 },
  { category: "Наушники", name: "Headphones Studio BT", description: "Беспроводные, активное шумоподавление, 30 часов работы", price: 44990, stock: 30 },
  { category: "Наушники", name: "Earbuds Mini", description: "Компактные TWS-наушники, кейс с зарядкой, IPX4", price: 15990, stock: 60 },
  { category: "Смарт-часы", name: "Smart Watch Fit 2", description: "Пульс, SpO2, GPS, 14 дней автономности", price: 34990, stock: 22 },
  { category: "Смарт-часы", name: "Smart Watch Sport GPS", description: "AMOLED, 120 тренировок, водозащита 5 ATM", price: 52990, stock: 18 },
  { category: "Планшеты", name: "Tablet 11 LTE", description: "11\" 2K, 6 ГБ ОЗУ, 128 ГБ, стилус в комплекте", price: 149990, stock: 10 },
  { category: "Планшеты", name: "Tablet Kids 8", description: "8\" HD, защитный чехол, родительский контроль", price: 64990, stock: 20 },
  { category: "Аксессуары", name: "PowerBank 20000 мА·ч", description: "Быстрая зарядка 65 Вт, два USB-C, дисплей", price: 11990, stock: 80 },
  { category: "Аксессуары", name: "Механическая клавиатура K87", description: "87 клавиш, хот-свап, RGB, синие свитчи", price: 23990, stock: 35 },
  { category: "Аксессуары", name: "Беспроводная мышь M3 Silent", description: "Тихие клики, 4000 dpi, до 18 месяцев от одной батарейки", price: 8990, stock: 100 },
];

async function main() {
  console.log("Заполнение базы данными (seed)...");

  // Администратор по умолчанию: admin@shop.kz / admin123 (см. README)
  const adminPassword = await bcrypt.hash("admin123", 10);
  const admin = await prisma.user.upsert({
    where: { email: "admin@shop.kz" },
    update: {},
    create: {
      email: "admin@shop.kz",
      passwordHash: adminPassword,
      name: "Администратор магазина",
      role: "ADMIN",
    },
  });

  const demoPassword = await bcrypt.hash("demo1234", 10);
  await prisma.user.upsert({
    where: { email: "demo@shop.kz" },
    update: {},
    create: {
      email: "demo@shop.kz",
      passwordHash: demoPassword,
      name: "Демо покупатель",
      role: "CUSTOMER",
    },
  });

  const categories = {};
  for (const name of CATEGORIES) {
    categories[name] = await prisma.category.upsert({
      where: { name },
      update: {},
      create: { name },
    });
  }

  const productsCount = await prisma.product.count();
  if (productsCount === 0) {
    await prisma.product.createMany({
      data: PRODUCTS.map((p) => ({
        name: p.name,
        description: p.description,
        price: p.price,
        stock: p.stock,
        categoryId: categories[p.category].id,
      })),
    });
    console.log(`Добавлено товаров: ${PRODUCTS.length}`);
  } else {
    console.log(`Товары уже есть (${productsCount} шт.) — пропускаем`);
  }

  console.log("Готово. Учетные записи:");
  console.log("  Админ:    admin@shop.kz / admin123");
  console.log("  Покупатель: demo@shop.kz / demo1234");
  console.log(`ID администратора: ${admin.id}`);
}

main()
  .catch((error) => {
    console.error("Ошибка заполнения базы:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
