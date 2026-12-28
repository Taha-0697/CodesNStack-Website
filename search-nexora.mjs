import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  console.log('=== Searching for Nexora in DB ===\n');
  
  const tables = [
    'Project', 'Review', 'B2bCaseStudy', 'B2bMarqueeSettings', 
    'Inquiry', 'MarketingAccountConnection', 'MarketingBannerPixel', 
    'MarketingPostAd', 'ChatLead', 'StorySlide', 'TeamMember'
  ];
  
  for (const table of tables) {
    try {
      const count = await prisma[table].count();
      if (count > 0) {
        const data = await prisma[table].findMany({ take: Math.min(count, 100) });
        const jsonStr = JSON.stringify(data);
        if (jsonStr.includes('Nexora') || jsonStr.includes('nexora') || jsonStr.includes('NEXORA')) {
          console.log(`\n${table}: ${count} entries - FOUND Nexora references!`);
          const entriesWithNexora = data.filter(d => 
            JSON.stringify(d).includes('Nexora') || 
            JSON.stringify(d).includes('nexora') || 
            JSON.stringify(d).includes('NEXORA')
          );
          console.log('Entries:', JSON.stringify(entriesWithNexora, null, 2).slice(0, 1000));
        } else {
          console.log(`\n${table}: ${count} entries - no Nexora references`);
        }
      }
    } catch(e) {
      console.log(`${table}: error - ${e.message}`);
    }
  }
  
  await prisma.$disconnect();
}

main().catch(e => console.error(e));