const express = require('express');
const router = express.Router();

// This would normally pull from a DB; for demo, returns mock data
router.get('/', (req, res) => {
  res.json({
    pipeline: {
      totalBuilds: 48,
      successfulBuilds: 44,
      failedBuilds: 4,
      successRate: '91.7%',
      avgBuildTime: '3m 24s',
      lastBuild: new Date().toISOString()
    },
    deployments: {
      total: 12,
      production: 8,
      staging: 4,
      lastDeployment: new Date(Date.now() - 3600000).toISOString()
    },
    coverage: {
      lines: 94,
      functions: 91,
      branches: 87,
      statements: 93
    }
  });
});

module.exports = router;
