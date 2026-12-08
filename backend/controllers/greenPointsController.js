const { query, getDbType } = require('../config/db');

/**
 * Get Current User Green Points & History
 */
async function getMyPoints(req, res) {
  try {
    const userId = req.user.id;

    // Fetch user total points
    const userRes = await query('SELECT green_points FROM users WHERE id = $1', [userId]);
    const balance = userRes.rows[0]?.green_points || 0;

    // Fetch transactions (exclude demo records)
    const transRes = await query(
      `SELECT id, points, activity_type, description, reference_id, created_at
       FROM green_point_transactions
       WHERE user_id = $1 AND COALESCE(is_demo, 0) = 0
       ORDER BY created_at DESC
       LIMIT 50`,
      [userId]
    );

    // Calculate user rank among active non-demo citizens
    const rankRes = await query(
      `SELECT COUNT(*) + 1 as rank FROM users WHERE green_points > $1 AND role = 'citizen' AND COALESCE(is_demo, 0) = 0`,
      [balance]
    );

    res.json({
      success: true,
      balance,
      rank: parseInt(rankRes.rows[0]?.rank || 1, 10),
      transactions: transRes.rows
    });
  } catch (error) {
    console.error('Get points error:', error);
    res.status(500).json({ success: false, message: 'Server error fetching green points.' });
  }
}

/**
 * Get Community Leaderboard (Privacy-friendly: Name, Points, Activities count. No emails/phones!)
 */
async function getLeaderboard(req, res) {
  try {
    const { timeframe = 'overall' } = req.query;

    let sql;
    const isPostgres = getDbType() === 'PostgreSQL';

    if (timeframe === 'month') {
      const monthFilter = isPostgres
        ? `t.created_at >= DATE_TRUNC('month', CURRENT_TIMESTAMP)`
        : `strftime('%Y-%m', t.created_at) = strftime('%Y-%m', 'now')`;

      sql = `
        SELECT u.id, u.name, u.avatar_url,
               COALESCE(SUM(t.points), 0) as green_points,
               COUNT(t.id) as activity_count
        FROM users u
        JOIN green_point_transactions t ON u.id = t.user_id
        WHERE u.role = 'citizen'
          AND COALESCE(u.is_demo, 0) = 0
          AND COALESCE(t.is_demo, 0) = 0
          AND ${monthFilter}
        GROUP BY u.id, u.name, u.avatar_url
        ORDER BY green_points DESC, u.id ASC
        LIMIT 25;
      `;
    } else {
      // Overall leaderboard (real registered citizens only)
      sql = `
        SELECT u.id, u.name, u.avatar_url, u.green_points,
               (SELECT COUNT(*) FROM green_point_transactions t WHERE t.user_id = u.id AND COALESCE(t.is_demo, 0) = 0) as activity_count
        FROM users u
        WHERE u.role = 'citizen' AND COALESCE(u.is_demo, 0) = 0
        ORDER BY u.green_points DESC, u.id ASC
        LIMIT 25;
      `;
    }

    const result = await query(sql, []);

    // Add rankings
    const leaderboard = result.rows.map((row, index) => ({
      rank: index + 1,
      id: row.id,
      name: row.name,
      avatar_url: row.avatar_url,
      green_points: parseInt(row.green_points || 0, 10),
      activity_count: parseInt(row.activity_count || 0, 10)
    }));

    res.json({
      success: true,
      timeframe,
      leaderboard
    });
  } catch (error) {
    console.error('Leaderboard error:', error);
    res.status(500).json({ success: false, message: 'Server error fetching leaderboard.' });
  }
}

/**
 * Get Configurable Point Rewards Scheme
 */
function getPointsRules(req, res) {
  const rules = [
    { activity: 'Register Account', points: 20, description: 'Welcome gift for joining Civic Impact' },
    { activity: 'Submit Civic Complaint', points: 10, description: 'Report civic issues with photos and location' },
    { activity: 'Complaint Resolved', points: 25, description: 'Bonus when your reported issue gets solved' },
    { activity: 'Waste Pickup Completed', points: 20, description: 'Doorstep segregation and handover' },
    { activity: 'Donate Item', points: 30, description: 'Give usable clothes, books, and goods to someone in need' },
    { activity: 'Give Away Item', points: 20, description: 'Free distribution of household items' },
    { activity: 'Reuse Item', points: 15, description: 'Take or re-home an item instead of buying new' },
    { activity: 'Complete Educational Quiz', points: 15, description: 'Pass the waste segregation knowledge test' }
  ];

  res.json({
    success: true,
    rules
  });
}

module.exports = {
  getMyPoints,
  getLeaderboard,
  getPointsRules
};
