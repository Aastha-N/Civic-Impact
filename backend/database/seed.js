const bcrypt = require('bcryptjs');
const { setupDatabase, query } = require('../config/db');
const { syncReferenceData } = require('./syncReferenceData');

/**
 * Seeds essential municipal operational accounts (Admin & Service Team)
 * plus verified reference data (recycling centres & waste education).
 * Any optional demo citizen records are clearly flagged with is_demo = 1
 * so they never pollute production/live platform analytics.
 */
async function seedData() {
  console.log('🌱 Starting Civic Impact database setup & reference sync...');
  await setupDatabase();

  // Always sync verified Dehradun/Uttarakhand centres & waste education topics
  await syncReferenceData();

  const defaultPassword = 'Password123!';
  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash(defaultPassword, salt);

  // Operational staff accounts (is_demo = 0) and optional sample citizens (is_demo = 1)
  const usersToInsert = [
    {
      name: 'Municipal Admin',
      email: 'admin@civicimpact.org',
      phone: '+91-135-2653572',
      address: 'Nagar Nigam Dehradun, Near Doon Hospital, New Road, Dehradun 248001',
      role: 'admin',
      green_points: 0,
      is_demo: 0
    },
    {
      name: 'Alex Rivera (Zone Sanitation Lead)',
      email: 'service1@civicimpact.org',
      phone: '+91-987-6500101',
      address: 'Municipal Depot 4, Saharanpur Road, Ward 7, Dehradun 248001',
      role: 'service_team',
      green_points: 0,
      is_demo: 0
    },
    {
      name: 'Priya Sharma (Public Works Engineer)',
      email: 'service2@civicimpact.org',
      phone: '+91-987-6500102',
      address: 'Civic Works Division, Rajpur Road, Ward 12, Dehradun 248001',
      role: 'service_team',
      green_points: 0,
      is_demo: 0
    }
  ];

  for (const u of usersToInsert) {
    const existing = await query('SELECT id FROM users WHERE email = $1', [u.email]);
    if (existing.rows.length === 0) {
      await query(
        `INSERT INTO users (name, email, phone, password_hash, address, role, green_points, is_demo, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
        [u.name, u.email, u.phone, passwordHash, u.address, u.role, u.green_points, u.is_demo]
      );
    }
  }

  console.log('✅ Civic Impact operational accounts and verified reference data ready!');
}

if (require.main === module) {
  seedData()
    .then(() => {
      console.log('Seeding script finished successfully.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('❌ Seeding failed with error:', err);
      process.exit(1);
    });
}

module.exports = { seedData };
