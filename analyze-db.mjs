import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const models = ['project', 'review', 'b2bCaseStudy', 'inquiry', 'marketingCampaign', 'marketingPostAd'];
  for (const model of models) {
    try {
      const count = await prisma[model].count();
      if (count > 0) {
        const data = await prisma[model].findMany({ take: 3 });
        console.log(`${model}: ${count} entries`);
        console.log(JSON.stringify(data, null, 2).slice(0, 500));
      }
    } catch(e) {
      console.log(`${model}: error - ${e.message}`);
    }
  }
  await prisma.$disconnect();
}

main().catch(e => console.error(e));