import express from 'express';
import { getAvailableModels } from '../services/gemini.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

/**
 * GET /api/gemini/models
 * 获取可用的Gemini模型列表
 * 
 * Headers: Authorization: Bearer <access_token>
 */
router.get('/', authMiddleware, async (req, res) => {
    try {
        const accessToken = req.accessToken;
        const models = await getAvailableModels(accessToken);

        res.json({
            success: true,
            models: {
                text: models.filter(m =>
                    m.includes('gemini') &&
                    !m.includes('vision') &&
                    !m.includes('imagen')
                ),
                image: models.filter(m =>
                    m.includes('imagen') ||
                    (m.includes('gemini') && m.includes('vision'))
                ),
                all: models
            }
        });
    } catch (error) {
        console.error('获取模型列表失败:', error);
        res.status(500).json({
            success: false,
            error: '获取模型列表失败: ' + error.message
        });
    }
});

export default router;
