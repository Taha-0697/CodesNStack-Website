/**
 * SAFE, OPT-IN review replacement script for CodesNStack.
 *
 * NOTE: Does NOT run automatically. Requires explicit confirmation via:
 *   npx tsx prisma/replace-reviews.ts --confirm-replace
 *
 * Before production use, replace the sample placeholder entries below with
 * verified reviews submitted by real CodesNStack clients (and verify image rights).
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const NEW_REVIEWS = [
  {
    clientName: 'Faisal Al-Balushi',
    role: 'Head of Operations',
    company: 'Muscat Supply Chain Partners',
    location: 'Muscat, Oman',
    rating: 4.6,
    reviewText:
      'CodesNStack delivered our custom warehouse and procurement ERP on schedule with clean reporting, fast APIs, and responsive post-launch support.',
    reviewTextAr:
      'قامت CodesNStack بتسليم نظام ERP المخصص لإدارة المستودعات والمشتريات في الموعد المحدد مع تقارير دقيقة ودعم ممتاز بعد الإطلاق.',
    avatarUrl:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=240&q=80',
    hasVideo: false,
    verified: false,
    featured: true,
    isVisible: true,
    techCategory: 'dotnet',
    isGoogleReview: false,
  },
  {
    clientName: 'Nadia Al-Harthy',
    role: 'Finance Director',
    company: 'Gulf Horizon Trading',
    location: 'Riyadh, Saudi Arabia',
    rating: 4.8,
    reviewText:
      'Their Odoo implementation streamlined our multi-branch accounting, automated invoicing, and cut manual reconciliation time significantly.',
    reviewTextAr:
      'ساهم تنفيذ نظام Odoo في تبسيط المحاسبة متعددة الفروع وأتمتة الفواتير وتقليل وقت المطابقة اليدوية بشكل ملحوظ.',
    avatarUrl:
      'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=240&q=80',
    hasVideo: false,
    verified: false,
    featured: true,
    isVisible: true,
    techCategory: 'odoo',
    isGoogleReview: false,
  },
  {
    clientName: 'Omar Haddad',
    role: 'CTO',
    company: 'Vertex Cloud Logistics',
    location: 'Dubai, UAE',
    rating: 4.5,
    reviewText:
      'From cloud architecture to n8n lead automation, the engineering team modernized our platform without disrupting daily operations.',
    reviewTextAr:
      'من البنية السحابية إلى أتمتة العملاء المحتملين عبر n8n، قام فريق الهندسة بتحديث منصتنا دون أي توقف في العمليات اليومية.',
    avatarUrl:
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=240&q=80',
    hasVideo: false,
    verified: false,
    featured: false,
    isVisible: true,
    techCategory: 'general',
    isGoogleReview: false,
  },
  {
    clientName: 'Sara Al-Mansoori',
    role: 'Product Manager',
    company: 'Marina Retail Group',
    location: 'Doha, Qatar',
    rating: 4,
    reviewText:
      'Our mobile app and customer portal launch exceeded expectations. Clean UX, bilingual Arabic/English support, and rock-solid uptime.',
    reviewTextAr:
      'تجاوز إطلاق تطبيق الجوال وبوابة العملاء توقعاتنا. تجربة مستخدم أنيقة ودعم ثنائي اللغة عربي/إنجليزي واستقرار عالٍ.',
    avatarUrl:
      'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=240&q=80',
    hasVideo: false,
    verified: false,
    featured: false,
    isVisible: true,
    techCategory: 'general',
    isGoogleReview: false,
  },
];

async function main() {
  if (!process.argv.includes('--confirm-replace')) {
    console.error(
      'Aborted: This script deletes all existing rows in the Review table.\n' +
      'Re-run with --confirm-replace after confirming you want to replace DB reviews.'
    );
    process.exit(1);
  }

  const deleted = await prisma.review.deleteMany({});
  console.log(`Deleted ${deleted.count} existing reviews.`);

  for (const review of NEW_REVIEWS) {
    await prisma.review.create({ data: review });
  }
  console.log(`Inserted ${NEW_REVIEWS.length} replacement reviews with avatars.`);
}

main()
  .catch((err) => {
    console.error('Review replacement failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
