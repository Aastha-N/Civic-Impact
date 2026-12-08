const { query, getDbType } = require('../config/db');
const bcrypt = require('bcryptjs');

/**
 * Get Platform-Wide Analytics & KPI Metrics (Real database records only)
 */
async function getDashboardStats(req, res) {
  try {
    const isPostgres = getDbType() === 'PostgreSQL';
    const sampleFilter = isPostgres ? '(is_sample IS NULL OR is_sample = FALSE)' : 'COALESCE(is_sample, 0) = 0';

    // Users stats (non-demo users)
    const totalUsersRes = await query('SELECT COUNT(*) as count FROM users WHERE COALESCE(is_demo, 0) = 0');
    const citizensCountRes = await query("SELECT COUNT(*) as count FROM users WHERE role = 'citizen' AND COALESCE(is_demo, 0) = 0");
    const serviceTeamCountRes = await query("SELECT COUNT(*) as count FROM users WHERE role = 'service_team' AND COALESCE(is_demo, 0) = 0");
    const adminsCountRes = await query("SELECT COUNT(*) as count FROM users WHERE role = 'admin' AND COALESCE(is_demo, 0) = 0");
    const roleStatsRes = await query('SELECT role, COUNT(*) as count FROM users WHERE COALESCE(is_demo, 0) = 0 GROUP BY role');

    // Complaints stats (non-demo complaints)
    const totalComplaintsRes = await query('SELECT COUNT(*) as count FROM complaints WHERE COALESCE(is_demo, 0) = 0');
    const pendingComplaintsRes = await query(
      "SELECT COUNT(*) as count FROM complaints WHERE COALESCE(is_demo, 0) = 0 AND status IN ('Submitted', 'Under Review', 'Assigned', 'In Progress')"
    );
    const resolvedComplaintsRes = await query(
      "SELECT COUNT(*) as count FROM complaints WHERE COALESCE(is_demo, 0) = 0 AND status IN ('Resolved', 'Closed')"
    );
    const categoryStatsRes = await query('SELECT category, COUNT(*) as count FROM complaints WHERE COALESCE(is_demo, 0) = 0 GROUP BY category');
    const priorityStatsRes = await query('SELECT priority, COUNT(*) as count FROM complaints WHERE COALESCE(is_demo, 0) = 0 GROUP BY priority');

    // Pickups stats (non-demo pickups)
    const totalPickupsRes = await query('SELECT COUNT(*) as count FROM waste_pickup_requests WHERE COALESCE(is_demo, 0) = 0');
    const pendingPickupsRes = await query(
      "SELECT COUNT(*) as count FROM waste_pickup_requests WHERE COALESCE(is_demo, 0) = 0 AND status IN ('Requested', 'Scheduled', 'Assigned', 'Picked Up')"
    );
    const completedPickupsRes = await query(
      "SELECT COUNT(*) as count FROM waste_pickup_requests WHERE COALESCE(is_demo, 0) = 0 AND status = 'Completed'"
    );

    // Reuse listings stats (non-demo listings)
    const totalListingsRes = await query('SELECT COUNT(*) as count FROM reuse_listings WHERE COALESCE(is_demo, 0) = 0');
    const activeListingsRes = await query(
      "SELECT COUNT(*) as count FROM reuse_listings WHERE COALESCE(is_demo, 0) = 0 AND availability_status = 'Available'"
    );

    // Green Points awarded (non-demo citizen points)
    const totalPointsRes = await query(
      `SELECT COALESCE(SUM(t.points), 0) as total
       FROM green_point_transactions t
       JOIN users u ON t.user_id = u.id
       WHERE COALESCE(t.is_demo, 0) = 0 AND COALESCE(u.is_demo, 0) = 0 AND u.role = 'citizen'`
    );

    // Verified Recycling centres
    const centresRes = await query(`SELECT COUNT(*) as count FROM recycling_centres WHERE ${sampleFilter}`);

    // Recent real platform activities across complaints, pickups, and citizen registrations
    const recentComplaints = await query(
      `SELECT 'complaint' as activity_kind, c.complaint_id as ref_id, c.title as summary, c.status as status, u.name as actor_name, c.created_at
       FROM complaints c
       LEFT JOIN users u ON c.user_id = u.id
       WHERE COALESCE(c.is_demo, 0) = 0
       ORDER BY c.created_at DESC LIMIT 5`
    );
    const recentPickups = await query(
      `SELECT 'pickup' as activity_kind, p.pickup_id as ref_id, p.waste_type as summary, p.status as status, u.name as actor_name, p.created_at
       FROM waste_pickup_requests p
       LEFT JOIN users u ON p.user_id = u.id
       WHERE COALESCE(p.is_demo, 0) = 0
       ORDER BY p.created_at DESC LIMIT 5`
    );
    const recentRegistrations = await query(
      `SELECT 'registration' as activity_kind, CAST(id AS TEXT) as ref_id, ('New ' || role || ' joined') as summary, role as status, name as actor_name, created_at
       FROM users
       WHERE COALESCE(is_demo, 0) = 0 AND role = 'citizen'
       ORDER BY created_at DESC LIMIT 5`
    );

    const recentActivities = [
      ...recentComplaints.rows,
      ...recentPickups.rows,
      ...recentRegistrations.rows
    ]
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 10);

    res.json({
      success: true,
      databaseType: getDbType(),
      stats: {
        users: {
          total: parseInt(totalUsersRes.rows[0]?.count || 0, 10),
          citizens: parseInt(citizensCountRes.rows[0]?.count || 0, 10),
          serviceTeam: parseInt(serviceTeamCountRes.rows[0]?.count || 0, 10),
          admins: parseInt(adminsCountRes.rows[0]?.count || 0, 10),
          roles: roleStatsRes.rows
        },
        complaints: {
          total: parseInt(totalComplaintsRes.rows[0]?.count || 0, 10),
          pending: parseInt(pendingComplaintsRes.rows[0]?.count || 0, 10),
          resolved: parseInt(resolvedComplaintsRes.rows[0]?.count || 0, 10),
          byCategory: categoryStatsRes.rows,
          byPriority: priorityStatsRes.rows
        },
        pickups: {
          total: parseInt(totalPickupsRes.rows[0]?.count || 0, 10),
          pending: parseInt(pendingPickupsRes.rows[0]?.count || 0, 10),
          completed: parseInt(completedPickupsRes.rows[0]?.count || 0, 10)
        },
        listings: {
          total: parseInt(totalListingsRes.rows[0]?.count || 0, 10),
          active: parseInt(activeListingsRes.rows[0]?.count || 0, 10)
        },
        greenPointsAwarded: parseInt(totalPointsRes.rows[0]?.total || 0, 10),
        recyclingCentresCount: parseInt(centresRes.rows[0]?.count || 0, 10),
        recentActivities
      }
    });
  } catch (error) {
    console.error('Admin stats error:', error);
    res.status(500).json({ success: false, message: 'Server error calculating dashboard stats.' });
  }
}

/**
 * Manage Users (List, Filter, Search - never exposes passwords or hashes)
 */
async function getUsers(req, res) {
  try {
    const { role, search, includeDemo } = req.query;

    let sql = `
      SELECT id, name, email, phone, address, role, green_points, avatar_url, COALESCE(is_demo, 0) as is_demo, created_at,
             (SELECT COUNT(*) FROM complaints WHERE user_id = users.id AND COALESCE(is_demo, 0) = 0) as complaints_count,
             (SELECT COUNT(*) FROM waste_pickup_requests WHERE user_id = users.id AND COALESCE(is_demo, 0) = 0) as pickups_count,
             (SELECT COUNT(*) FROM reuse_listings WHERE user_id = users.id AND COALESCE(is_demo, 0) = 0) as listings_count
      FROM users
      WHERE 1=1
    `;
    const params = [];

    if (includeDemo !== 'true') {
      sql += ` AND COALESCE(is_demo, 0) = 0`;
    }

    if (role && role !== 'All') {
      params.push(role);
      sql += ` AND role = $${params.length}`;
    }

    if (search && search.trim()) {
      params.push(`%${search.trim().toLowerCase()}%`);
      sql += ` AND (LOWER(name) LIKE $${params.length} OR LOWER(email) LIKE $${params.length} OR LOWER(phone) LIKE $${params.length} OR LOWER(address) LIKE $${params.length})`;
    }

    sql += ' ORDER BY created_at DESC';

    const result = await query(sql, params);

    res.json({
      success: true,
      count: result.rows.length,
      users: result.rows
    });
  } catch (error) {
    console.error('Admin get users error:', error);
    res.status(500).json({ success: false, message: 'Server error fetching user directory.' });
  }
}

/**
 * Update User Role (Admin only)
 */
async function updateUserRole(req, res) {
  try {
    const { id } = req.params;
    const { role } = req.body;

    const allowedRoles = ['citizen', 'service_team', 'admin'];
    if (!role || !allowedRoles.includes(role)) {
      return res.status(400).json({ success: false, message: `Invalid role. Allowed: ${allowedRoles.join(', ')}` });
    }

    if (parseInt(id, 10) === req.user.id && role !== 'admin') {
      return res.status(400).json({ success: false, message: 'You cannot demote yourself from admin role.' });
    }

    const result = await query(
      'UPDATE users SET role = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING id, name, email, role',
      [role, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    res.json({
      success: true,
      message: `User ${result.rows[0].name} role updated to '${role}'.`,
      user: result.rows[0]
    });
  } catch (error) {
    console.error('Update user role error:', error);
    res.status(500).json({ success: false, message: 'Server error updating user role.' });
  }
}

/**
 * Get Service Team Members List (with workload stats for assignment dropdowns & team tab)
 */
async function getServiceTeamMembers(req, res) {
  try {
    const result = await query(
      `SELECT id, name, email, phone, address, role, created_at,
              (SELECT COUNT(*) FROM complaints WHERE assigned_to_user_id = users.id AND COALESCE(is_demo, 0) = 0 AND status NOT IN ('Resolved', 'Closed')) as active_complaints_count,
              (SELECT COUNT(*) FROM waste_pickup_requests WHERE assigned_to_user_id = users.id AND COALESCE(is_demo, 0) = 0 AND status != 'Completed') as active_pickups_count,
              (SELECT COUNT(*) FROM complaints WHERE assigned_to_user_id = users.id AND COALESCE(is_demo, 0) = 0 AND status IN ('Resolved', 'Closed')) +
              (SELECT COUNT(*) FROM waste_pickup_requests WHERE assigned_to_user_id = users.id AND COALESCE(is_demo, 0) = 0 AND status = 'Completed') as completed_tasks_count
       FROM users
       WHERE role = 'service_team' AND COALESCE(is_demo, 0) = 0
       ORDER BY name ASC`
    );

    res.json({
      success: true,
      members: result.rows
    });
  } catch (error) {
    console.error('Get service team error:', error);
    res.status(500).json({ success: false, message: 'Server error fetching service team members.' });
  }
}

/**
 * Create a Service Team account (Admin only)
 */
async function createServiceTeamMember(req, res) {
  try {
    const { name, email, phone, password, address } = req.body;

    if (!name || !email || !phone || !password || !address) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required.'
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters long.'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await query(
      'SELECT id FROM users WHERE LOWER(email) = $1',
      [normalizedEmail]
    );

    if (existingUser.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.'
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const result = await query(
      `INSERT INTO users
       (name, email, phone, password_hash, address, role, green_points, is_demo)
       VALUES ($1, $2, $3, $4, $5, 'service_team', 0, 0)
       RETURNING id, name, email, phone, address, role, created_at`,
      [
        name.trim(),
        normalizedEmail,
        phone.trim(),
        passwordHash,
        address.trim()
      ]
    );

    res.status(201).json({
      success: true,
      message: 'Service Team account created successfully.',
      member: result.rows[0]
    });

  } catch (error) {
    console.error('Create service team member error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error creating Service Team account.'
    });
  }
}

module.exports = {
  getDashboardStats,
  getUsers,
  updateUserRole,
  getServiceTeamMembers,
  createServiceTeamMember
};