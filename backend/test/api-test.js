/**
 * Civic Impact Full-Stack Automated Test Suite
 * Native Node.js test runner using native fetch & assert.
 * Validates authentication, Google OAuth guards, role-based access control,
 * complaint visibility/assignment, pickups, Green Points idempotency,
 * verified Dehradun/Uttarakhand recycling centres, and 10-topic education.
 */

const assert = require('assert');

const BASE_URL = 'http://localhost:5000/api';

async function request(url, options = {}) {
  const fullUrl = `${BASE_URL}${url}`;
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  const res = await fetch(fullUrl, {
    ...options,
    headers,
    body: options.body ? (typeof options.body === 'string' ? options.body : JSON.stringify(options.body)) : undefined
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, ok: res.ok, data };
}

async function runTests() {
  console.log('🧪 ========================================================');
  console.log('🧪 Starting Civic Impact Comprehensive Test Suite');
  console.log('🧪 ========================================================\n');

  let passed = 0;
  let failed = 0;

  async function test(name, fn) {
    try {
      await fn();
      console.log(`  ✅ PASS: ${name}`);
      passed++;
    } catch (err) {
      console.error(`  ❌ FAIL: ${name}`);
      console.error(`     Error: ${err.message}`);
      failed++;
    }
  }

  // 1. System Health
  await test('GET /health returns status OK and active database type', async () => {
    const res = await request('/health');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.status, 'OK');
    assert.ok(res.data.databaseType);
  });

  // 2. Authentication: Staff & Citizen Registrations
  let serviceToken = '';
  let serviceUserId = null;
  let adminToken = '';

  const ts = Date.now();
  const citizenAEmail = `test_citizen_a_${ts}@example.org`;
  const citizenBEmail = `test_citizen_b_${ts}@example.org`;
  let citizenAToken = '';
  let citizenAId = null;
  let citizenBToken = '';

  await test('POST /auth/login - Logs in Service Team member', async () => {
    const res = await request('/auth/login', {
      method: 'POST',
      body: { email: 'service1@civicimpact.org', password: 'Password123!' }
    });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.user.role, 'service_team');
    serviceToken = res.data.token;
    serviceUserId = res.data.user.id;
  });

  await test('POST /auth/login - Logs in Admin', async () => {
    const res = await request('/auth/login', {
      method: 'POST',
      body: { email: 'admin@civicimpact.org', password: process.env.TEST_ADMIN_PASSWORD || 'Password123!' }
    });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.user.role, 'admin');
    adminToken = res.data.token;
  });

  await test('POST /auth/login - Rejects invalid password', async () => {
    const res = await request('/auth/login', {
      method: 'POST',
      body: { email: 'admin@civicimpact.org', password: 'WrongPassword' }
    });
    assert.strictEqual(res.status, 401);
  });

  await test('POST /auth/google - Gracefully rejects empty or invalid Google credential', async () => {
    const resMissing = await request('/auth/google', {
      method: 'POST',
      body: {}
    });
    assert.strictEqual(resMissing.status, 400);

    const resInvalid = await request('/auth/google', {
      method: 'POST',
      body: { credential: 'fake.invalid.token' }
    });
    assert.ok([401, 503].includes(resInvalid.status));
  });

  // 3. Citizen Registration
  await test('POST /auth/register - Registers Citizen A with +20 welcome points', async () => {
    const res = await request('/auth/register', {
      method: 'POST',
      body: {
        name: 'Automated Citizen A',
        email: citizenAEmail,
        phone: '+91-9876543210',
        address: 'Rajpur Road, Dehradun, Uttarakhand',
        password: 'Password123!',
        confirmPassword: 'Password123!'
      }
    });
    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.user.green_points, 20);
    assert.strictEqual(res.data.user.role, 'citizen');
    citizenAToken = res.data.token;
    citizenAId = res.data.user.id;
  });

  await test('POST /auth/register - Registers Citizen B with +20 welcome points', async () => {
    const res = await request('/auth/register', {
      method: 'POST',
      body: {
        name: 'Automated Citizen B',
        email: citizenBEmail,
        phone: '+91-9876543211',
        address: 'Subhash Nagar, Dehradun, Uttarakhand',
        password: 'Password123!',
        confirmPassword: 'Password123!'
      }
    });
    assert.strictEqual(res.status, 201);
    citizenBToken = res.data.token;
  });

  // 4. Admin Directory & Security Verification
  let initialStats = null;
  await test('GET /admin/users - Newly registered citizen appears in Admin directory without password_hash', async () => {
    const res = await request(`/admin/users?role=citizen&search=${encodeURIComponent(citizenAEmail)}`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.users.length, 1);
    assert.strictEqual(res.data.users[0].id, citizenAId);
    assert.strictEqual(res.data.users[0].password_hash, undefined);
  });

  await test('Role Guards - Blocks unauthorized access across roles (403 Forbidden)', async () => {
    const resStats = await request('/admin/stats', { headers: { Authorization: `Bearer ${serviceToken}` } });
    assert.strictEqual(resStats.status, 403);

    const resUsers = await request('/admin/users', { headers: { Authorization: `Bearer ${citizenAToken}` } });
    assert.strictEqual(resUsers.status, 403);

    const resStaffCreateComp = await request('/complaints', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: { title: 'Test', description: 'Test', category: 'Other', address: 'Test' }
    });
    assert.strictEqual(resStaffCreateComp.status, 403);

    const resQuizAdmin = await request('/education/quiz', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: { topicId: 1 }
    });
    assert.strictEqual(resQuizAdmin.status, 403);
  });

  await test('GET /admin/stats - Admin fetches live database KPI stats and recentActivities', async () => {
    const res = await request('/admin/stats', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(res.data.stats.users.citizens >= 2);
    assert.ok(res.data.stats.users.serviceTeam >= 1);
    assert.ok(Array.isArray(res.data.stats.recentActivities));
    initialStats = res.data.stats;
  });

  // 5. Complaint Submission -> Admin Visibility -> Assignment -> Service Team Visibility -> Resolution
  let createdComplaintId = null;
  let createdComplaintCode = null;
  await test('POST /complaints - Citizen A submits complaint (+10 pts, Critical priority)', async () => {
    const res = await request('/complaints', {
      method: 'POST',
      headers: { Authorization: `Bearer ${citizenAToken}` },
      body: {
        title: 'Dangerous live wire fell near school gate',
        description: 'Storm knocked tree onto overhead cable, sparking live on sidewalk near high school',
        category: 'Streetlight',
        address: '50 Rajpur Road, Dehradun'
      }
    });
    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.data.complaint.priority, 'Critical');
    assert.strictEqual(res.data.complaint.status, 'Submitted');
    createdComplaintId = res.data.complaint.id;
    createdComplaintCode = res.data.complaint.complaint_id;
  });

  await test('GET /admin/stats & /complaints - Admin sees live complaint count increment and full details', async () => {
    const statsRes = await request('/admin/stats', { headers: { Authorization: `Bearer ${adminToken}` } });
    assert.strictEqual(statsRes.data.stats.complaints.total, initialStats.complaints.total + 1);

    const listRes = await request('/complaints?myOnly=false', { headers: { Authorization: `Bearer ${adminToken}` } });
    const found = listRes.data.complaints.find((c) => c.id === createdComplaintId);
    assert.ok(found, 'Submitted complaint must appear in Admin list');
    assert.strictEqual(found.citizen_email, citizenAEmail);
  });

  await test('GET /complaints - Service Team does NOT see unassigned complaint before Admin assigns it', async () => {
    const res = await request('/complaints', { headers: { Authorization: `Bearer ${serviceToken}` } });
    assert.strictEqual(res.status, 200);
    const found = res.data.complaints.find((c) => c.id === createdComplaintId);
    assert.strictEqual(found, undefined);
  });

  await test('PATCH /complaints/:id/assign - Admin assigns complaint to Service Team member', async () => {
    const res = await request(`/complaints/${createdComplaintId}/assign`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: { serviceTeamUserId: serviceUserId, note: 'Immediate field dispatch requested.' }
    });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.complaint.status, 'Assigned');
    assert.strictEqual(res.data.complaint.assigned_to_user_id, serviceUserId);
  });

  await test('GET /complaints - Assigned Service Team member NOW sees the complaint in their dashboard list', async () => {
    const res = await request('/complaints', { headers: { Authorization: `Bearer ${serviceToken}` } });
    assert.strictEqual(res.status, 200);
    const found = res.data.complaints.find((c) => c.id === createdComplaintId);
    assert.ok(found, 'Assigned complaint must be visible to assigned Service Team member');
  });

  await test('PATCH /complaints/:id/status - Service Team marks In Progress -> Resolved (+25 pts without duplicates)', async () => {
    const res1 = await request(`/complaints/${createdComplaintId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${serviceToken}` },
      body: { status: 'In Progress', note: 'Technicians on site repairing severed insulation.' }
    });
    assert.strictEqual(res1.status, 200);
    assert.strictEqual(res1.data.complaint.status, 'In Progress');

    const res2 = await request(`/complaints/${createdComplaintId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${serviceToken}` },
      body: { status: 'Resolved', note: 'Wire restrung, power safety checks verified.' }
    });
    assert.strictEqual(res2.status, 200);
    assert.strictEqual(res2.data.complaint.status, 'Resolved');

    // Citizen checks updated complaint details via CMP-code as well as numeric ID
    const detailRes = await request(`/complaints/${createdComplaintCode}`, {
      headers: { Authorization: `Bearer ${citizenAToken}` }
    });
    assert.strictEqual(detailRes.status, 200);
    assert.strictEqual(detailRes.data.complaint.status, 'Resolved');
    assert.ok(detailRes.data.timeline.length >= 4);
  });

  // 6. Waste Pickup Lifecycle
  let createdPickupId = null;
  await test('POST /pickups -> Admin Assign -> Service Complete (+20 pts)', async () => {
    const resCreate = await request('/pickups', {
      method: 'POST',
      headers: { Authorization: `Bearer ${citizenAToken}` },
      body: {
        waste_type: 'E-waste',
        description: 'Old laptop motherboard, chargers, 3 dead batteries',
        quantity: '1-2 Bags',
        pickup_address: 'Rajpur Road, Dehradun',
        preferred_date: '2026-12-10',
        preferred_time: '10:00 AM - 12:00 PM'
      }
    });
    assert.strictEqual(resCreate.status, 201);
    createdPickupId = resCreate.data.pickup.id;

    const resAssign = await request(`/pickups/${createdPickupId}/schedule`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        scheduled_date: '2026-12-10',
        scheduled_time: '10:00 AM - 12:00 PM',
        assigned_to_user_id: serviceUserId
      }
    });
    assert.strictEqual(resAssign.status, 200);
    assert.strictEqual(resAssign.data.pickup.status, 'Assigned');

    const resComplete = await request(`/pickups/${createdPickupId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${serviceToken}` },
      body: { status: 'Completed', notes: 'Waste collected and routed to UKPCB depot.' }
    });
    assert.strictEqual(resComplete.status, 200);
    assert.strictEqual(resComplete.data.pickup.status, 'Completed');
  });

  // 7. Reuse Marketplace & Request Workflow
  let listingId = null;
  let requestId = null;
  await test('Reuse workflow - Citizen A donates (+30 pts) & Citizen B adopts (+10 pts)', async () => {
    const resList = await request('/listings', {
      method: 'POST',
      headers: { Authorization: `Bearer ${citizenAToken}` },
      body: {
        title: 'Complete Encyclopedia of Environmental Science',
        description: 'Hardbound volumes in pristine condition.',
        category: 'Books',
        listing_type: 'Donate',
        condition: 'Like New',
        location_address: 'Dehradun Public Library'
      }
    });
    assert.strictEqual(resList.status, 201);
    listingId = resList.data.listing.id;

    const resOwnReq = await request(`/listings/${listingId}/request`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${citizenAToken}` },
      body: { message: 'Self request' }
    });
    assert.strictEqual(resOwnReq.status, 400);

    const resReq = await request(`/listings/${listingId}/request`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${citizenBToken}` },
      body: { message: 'Would love these books for our school science club.' }
    });
    assert.strictEqual(resReq.status, 201);
    requestId = resReq.data.request.id;

    const resAccept = await request(`/listings/${listingId}/requests/${requestId}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${citizenAToken}` },
      body: { status: 'Accepted' }
    });
    assert.strictEqual(resAccept.status, 200);
    assert.strictEqual(resAccept.data.request.status, 'Accepted');
  });

  // 8. Educational Quiz & Green Points Exact Tally
  await test('POST /education/quiz & GET /points/my - Verifies exact points (20+10+25+20+30+15 = 120) without duplicates', async () => {
    const quiz1 = await request('/education/quiz', {
      method: 'POST',
      headers: { Authorization: `Bearer ${citizenAToken}` },
      body: { topicId: 1, quizScore: 100 }
    });
    assert.strictEqual(quiz1.status, 200);
    assert.strictEqual(quiz1.data.pointsAwarded, 15);

    // Repeat quiz request for same topicId should award 0
    const quiz2 = await request('/education/quiz', {
      method: 'POST',
      headers: { Authorization: `Bearer ${citizenAToken}` },
      body: { topicId: 1, quizScore: 100 }
    });
    assert.strictEqual(quiz2.status, 200);
    assert.strictEqual(quiz2.data.pointsAwarded, 0);

    const ptsRes = await request('/points/my', {
      headers: { Authorization: `Bearer ${citizenAToken}` }
    });
    assert.strictEqual(ptsRes.status, 200);
    assert.strictEqual(ptsRes.data.balance, 120);
  });

  // 9. Smart Assistant
  await test('POST /assistant/ask - Recommends correct disposal / reuse guidance', async () => {
    const res1 = await request('/assistant/ask', {
      method: 'POST',
      body: { query: 'I have old clothes that are still usable' }
    });
    assert.strictEqual(res1.status, 200);
    assert.strictEqual(res1.data.guidance.itemIdentified, 'Clothing / Textiles');

    const res2 = await request('/assistant/ask', {
      method: 'POST',
      body: { query: 'xyzzy 999 obscure unclassified relic' }
    });
    assert.strictEqual(res2.status, 200);
    assert.ok(res2.data.guidance.recommendedAction.includes('Inspect Condition'));
  });

  // 10. Privacy-Friendly Leaderboard & Real Citizens Only
  await test('GET /points/leaderboard - Shows real citizens without emails/phones or demo entries', async () => {
    const res = await request('/points/leaderboard');
    assert.strictEqual(res.status, 200);
    assert.ok(res.data.leaderboard.length > 0);
    res.data.leaderboard.forEach((entry) => {
      assert.strictEqual(entry.email, undefined);
      assert.strictEqual(entry.phone, undefined);
      assert.ok(!entry.name.includes('Amina Diallo'), 'Demo citizen entries must be excluded');
    });
  });

  // 11. Notifications
  await test('GET /notifications & PATCH /notifications/read-all', async () => {
    const res = await request('/notifications', { headers: { Authorization: `Bearer ${citizenAToken}` } });
    assert.strictEqual(res.status, 200);
    assert.ok(res.data.notifications.length > 0);

    const readRes = await request('/notifications/read-all', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${citizenAToken}` }
    });
    assert.strictEqual(readRes.status, 200);
  });

  // 12. Genuine Recycling Centres (Zero fabricated Metro City entries)
  await test('GET /recycling - Returns verified Dehradun/Uttarakhand centres without fabricated entries', async () => {
    const res = await request('/recycling');
    assert.strictEqual(res.status, 200);
    assert.ok(res.data.centres.length > 0);
    res.data.centres.forEach((c) => {
      assert.ok(!c.name.includes('Sample Demo Centre'));
      assert.ok(c.verification_status);
      assert.ok(c.source_reference);
    });
  });

  // 13. Comprehensive 10-Topic Waste Education with Images
  await test('GET /education - Returns all 10 waste curriculum topics with valid local image paths', async () => {
    const res = await request('/education');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.topics.length, 10);
    res.data.topics.forEach((t) => {
      assert.ok(t.image_url && t.image_url.startsWith('/images/education/'), `Missing local image_url for ${t.title}`);
      assert.ok(t.tips, `Missing practical tip for ${t.title}`);
    });
  });

  console.log('\n🧪 ========================================================');
  console.log(`🧪 Test Suite Finished: ${passed} Passed, ${failed} Failed`);
  console.log('🧪 ========================================================');

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runTests();
