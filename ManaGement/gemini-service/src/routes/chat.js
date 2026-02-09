import express from 'express';
import { generateText, generateImage } from '../services/gemini.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

/**
 * POST /api/gemini/chat
 * 文本生成
 * 
 * Headers: Authorization: Bearer <access_token>
 * Body: { model: string, prompt: string, options?: object }
 */
router.post('/chat', authMiddleware, async (req, res) => {
    try {
        const { model, prompt, options } = req.body;

        if (!model || !prompt) {
            return res.status(400).json({
                success: false,
                error: '缺少必要参数: model 和 prompt'
            });
        }

        const accessToken = req.accessToken;
        const text = await generateText(accessToken, model, prompt, options);

        res.json({
            success: true,
            text,
            model
        });
    } catch (error) {
        console.error('文本生成失败:', error);
        res.status(500).json({
            success: false,
            error: '文本生成失败: ' + error.message
        });
    }
});

/**
 * POST /api/gemini/image
 * 图片生成
 * 
 * Headers: Authorization: Bearer <access_token>
 * Body: { model: string, prompt: string, options?: object }
 */
router.post('/image', authMiddleware, async (req, res) => {
    try {
        const { model, prompt, options } = req.body;

        if (!model || !prompt) {
            return res.status(400).json({
                success: false,
                error: '缺少必要参数: model 和 prompt'
            });
        }

        const accessToken = req.accessToken;
        const image = await generateImage(accessToken, model, prompt, options);

        res.json({
            success: true,
            image,
            model,
            prompt
        });
    } catch (error) {
        console.error('图片生成失败:', error);
        res.status(500).json({
            success: false,
            error: '图片生成失败: ' + error.message
        });
    }
});

export default router;
