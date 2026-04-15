import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding started...");

  const mannequins = [
    { name: "Zeynep", gender: "female", ethnicity: "Turkish", previewUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&h=400&fit=crop" },
    { name: "Ayşe", gender: "female", ethnicity: "Turkish", previewUrl: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=400&h=400&fit=crop" },
    { name: "Mia", gender: "female", ethnicity: "European", previewUrl: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=400&h=400&fit=crop" },
    { name: "Sophie", gender: "female", ethnicity: "European", previewUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&h=400&fit=crop" },
    { name: "Zoe", gender: "female", ethnicity: "African-American", previewUrl: "https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=400&h=400&fit=crop" },
    { name: "Ahmet", gender: "male", ethnicity: "Turkish", previewUrl: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=400&h=400&fit=crop" },
  ];

  for (const m of mannequins) {
    const exists = await prisma.mannequin.findFirst({ where: { name: m.name } });
    if (!exists) {
      await prisma.mannequin.create({ data: { ...m, isSystem: true } });
      console.log(`Created mannequin: ${m.name}`);
    }
  }

  console.log("Seeding finished.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
