const { setupDatabase, query } = require('../config/db');

/**
 * Non-destructive script that marks pre-seeded demo citizen accounts, demo complaints,
 * demo pickups, demo listings, and automated test user leftovers with is_demo = 1.
 * Real registered accounts (e.g. Gmail users, custom citizens) and their activities
 * remain untouched with is_demo = 0.
 */
async function tagDemoData() {
  console.log('🏷️ Tagging pre-seeded demo records safely without deleting genuine data...');
  await setupDatabase();

  // 1. Mark seeded demo citizen accounts (keep admin & service_team active so local evaluation works)
  const demoEmails = [
    'citizen1@civicimpact.org',
    'citizen2@civicimpact.org',
    'citizen3@civicimpact.org'
  ];
  for (const email of demoEmails) {
    await query('UPDATE users SET is_demo = 1 WHERE LOWER(email) = LOWER($1)', [email]);
  }
  await query("UPDATE users SET is_demo = 1 WHERE email LIKE 'testuser_%@test.org'");

  // 2. Mark seeded demo complaints & test artifacts
  const demoComplaintIds = ['CMP-2026-1001', 'CMP-2026-1002', 'CMP-2026-1003', 'CMP-2026-1004'];
  for (const cid of demoComplaintIds) {
    await query('UPDATE complaints SET is_demo = 1 WHERE complaint_id = $1', [cid]);
  }
  await query(
    "UPDATE complaints SET is_demo = 1 WHERE user_id IN (SELECT id FROM users WHERE COALESCE(is_demo, 0) = 1)"
  );

  // 3. Mark seeded demo waste pickups
  const demoPickupIds = ['WPK-2026-101', 'WPK-2026-102', 'WPK-2026-103'];
  for (const pid of demoPickupIds) {
    await query('UPDATE waste_pickup_requests SET is_demo = 1 WHERE pickup_id = $1', [pid]);
  }
  await query(
    "UPDATE waste_pickup_requests SET is_demo = 1 WHERE user_id IN (SELECT id FROM users WHERE COALESCE(is_demo, 0) = 1)"
  );

  // 4. Mark seeded reuse listings
  const demoListingTitles = [
    'Complete Set of Engineering Physics & Calculus Textbooks',
    'Ergonomic Mesh Study Chair with Lumbar Support',
    'Working 20-Litre Aerobic Terracotta Kitchen Compost Bin'
  ];
  for (const title of demoListingTitles) {
    await query('UPDATE reuse_listings SET is_demo = 1 WHERE title = $1', [title]);
  }
  await query(
    "UPDATE reuse_listings SET is_demo = 1 WHERE user_id IN (SELECT id FROM users WHERE COALESCE(is_demo, 0) = 1)"
  );

  // 5. Mark transactions belonging to demo users
  await query(
    "UPDATE green_point_transactions SET is_demo = 1 WHERE user_id IN (SELECT id FROM users WHERE COALESCE(is_demo, 0) = 1)"
  );

  console.log('✅ Demo records safely tagged with is_demo = 1. Genuine user records preserved!');
}

if (require.main === module) {
  tagDemoData()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('❌ Demo tagging failed:', err);
      process.exit(1);
    });
}

module.exports = { tagDemoData };
