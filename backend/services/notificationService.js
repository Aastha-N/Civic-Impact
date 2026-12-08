const { query } = require('../config/db');

/**
 * Dispatches an in-app notification to a user
 */
async function createNotification({ userId, title, message, type = 'general', referenceId = null }) {
  try {
    const sql = `
      INSERT INTO notifications (user_id, title, message, type, reference_id, is_read, created_at)
      VALUES ($1, $2, $3, $4, $5, 0, CURRENT_TIMESTAMP)
      RETURNING id, user_id, title, message, type, reference_id, is_read, created_at;
    `;
    const res = await query(sql, [userId, title, message, type, referenceId ? String(referenceId) : null]);
    return res.rows[0];
  } catch (error) {
    console.error('Error creating notification:', error.message);
  }
}

/**
 * Awards Green Points and records transaction history (Citizens only, idempotent per referenceId)
 */
async function awardGreenPoints({ userId, points, activityType, description, referenceId = null }) {
  try {
    if (!points || points <= 0) return null;

    // Verify recipient is a citizen (never award points to admin or service_team)
    const roleCheck = await query('SELECT id, role FROM users WHERE id = $1', [userId]);
    if (roleCheck.rows.length === 0 || roleCheck.rows[0].role !== 'citizen') {
      return null;
    }

    // Prevent duplicate awards for the same reference_id and activity_type
    const refStr = referenceId !== null && referenceId !== undefined ? String(referenceId) : null;
    if (refStr) {
      const existing = await query(
        'SELECT id FROM green_point_transactions WHERE user_id = $1 AND activity_type = $2 AND reference_id = $3',
        [userId, activityType, refStr]
      );
      if (existing.rows.length > 0) {
        return null;
      }
    }

    // 1. Record transaction in green_point_transactions
    const transSql = `
      INSERT INTO green_point_transactions (user_id, points, activity_type, description, reference_id, is_demo, created_at)
      VALUES ($1, $2, $3, $4, $5, 0, CURRENT_TIMESTAMP)
      RETURNING id, points;
    `;
    await query(transSql, [userId, points, activityType, description, refStr]);

    // 2. Increment user's total green points
    const userSql = `
      UPDATE users
      SET green_points = COALESCE(green_points, 0) + $1,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
      RETURNING id, name, green_points;
    `;
    const userRes = await query(userSql, [points, userId]);

    // 3. Notify user of points earned
    await createNotification({
      userId,
      title: '🌱 Green Points Earned!',
      message: `You earned +${points} Green Points for: ${activityType} (${description})!`,
      type: 'points',
      referenceId
    });

    return userRes.rows[0];
  } catch (error) {
    console.error('Error awarding green points:', error.message);
  }
}

module.exports = {
  createNotification,
  awardGreenPoints
};
