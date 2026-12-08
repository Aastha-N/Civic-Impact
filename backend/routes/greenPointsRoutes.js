const express = require('express');
const router = express.Router();
const greenPointsController = require('../controllers/greenPointsController');
const { requireAuth } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

router.get('/my', requireAuth, authorizeRoles('citizen'), greenPointsController.getMyPoints);
router.get('/leaderboard', greenPointsController.getLeaderboard);
router.get('/rules', greenPointsController.getPointsRules);

module.exports = router;
