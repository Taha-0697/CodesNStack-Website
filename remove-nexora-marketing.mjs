import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  console.log('=== Removing Nexora Marketing Data from DB ===\n');
  
  // 1. Remove Nexora-related MarketingAccountConnection entries
  console.log('1. Removing Nexora MarketingAccountConnection entries...');
  const marketingConnCount = await prisma.marketingAccountConnection.count({
    where: {
      OR: [
        { accountName: { contains: 'Nexora' } },
        { accountId: { contains: 'Nexora' } }
      ]
    }
  });
  console.log(`   Found ${marketingConnCount} Nexora MarketingAccountConnection entries to remove`);
  
  if (marketingConnCount > 0) {
    const deleted = await prisma.marketingAccountConnection.deleteMany({
      where: {
        OR: [
          { accountName: { contains: 'Nexora' } },
          { accountId: { contains: 'Nexora' } }
        ]
      }
    });
    console.log(`   ✓ Deleted ${deleted.count} Nexora MarketingAccountConnection entries`);
  }
  
  // 2. Remove Nexora-related TeamMember entry
  console.log('\n2. Removing Nexora TeamMember entry...');
  const teamMemberCount = await prisma.teamMember.count({
    where: {
      OR: [
        { email: { contains: 'nexora' } },
        { name: { contains: 'Nexora' } }
      ]
    }
  });
  console.log(`   Found ${teamMemberCount} Nexora TeamMember entries to remove`);
  
  if (teamMemberCount > 0) {
    const deleted = await prisma.teamMember.deleteMany({
      where: {
        OR: [
          { email: { contains: 'nexora' } },
          { name: { contains: 'Nexora' } }
        ]
      }
    });
    console.log(`   ✓ Deleted ${deleted.count} Nexora TeamMember entries`);
  }
  
  // 3. Verify removal
  console.log('\n3. Verifying removal...');
  const remainingMarketing = await prisma.marketingAccountConnection.count({
    where: {
      OR: [
        { accountName: { contains: 'Nexora' } },
        { accountId: { contains: 'Nexora' } }
      ]
    }
  });
  const remainingTeam = await prisma.teamMember.count({
    where: {
      OR: [
        { email: { contains: 'nexora' } },
        { name: { contains: 'Nexora' } }
      ]
    }
  });
  
  console.log(`\n   Remaining Nexora MarketingAccountConnection: ${remainingMarketing}`);
  console.log(`   Remaining Nexora TeamMember: ${remainingTeam}`);
  
  if (remainingMarketing === 0 && remainingTeam === 0) {
    console.log('\n✓ Successfully removed all Nexora marketing data from DB!');
  } else {
    console.log('\n⚠ Some Nexora data may remain. Check the entries above.');
  }
  
  await prisma.$disconnect();
}

main().catch(e => {
  console.error('Error:', e);
  process.exit(1);
});