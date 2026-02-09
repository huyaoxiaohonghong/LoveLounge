import express from 'express';
import {
    generateAuthUrl,
    getTokenFromCode,
    refreshAccessToken,
    revokeToken
} from '../config/oauth.js';
import { getUserInfo } from '../services/google.js';
import { generatePKCEPair } from '../utils/pkce.js';

const router = express.Router();

/**
 * GET /api/gemini/auth/url
 * 获取OAuth授权URL
 */
router.get('/url', (req, res) => {
    try {
        // 生成PKCE pair
        const { codeVerifier, codeChallenge } = generatePKCEPair();

        // 调试日志：输出当前配置
        console.log('📋 OAuth配置信息（PKCE模式）:');
        console.log('  CLIENT_ID:', process.env.GOOGLE_CLIENT_ID || '未配置');
        console.log('  REDIRECT_URI:', process.env.OAUTH_REDIRECT_URI || '未配置');
        console.log('  Code Challenge:', codeChallenge.substring(0, 20) + '...');

        // 生成授权URL（包含code_challenge）
        const authUrl = generateAuthUrl({ codeChallenge });
        console.log('  生成的授权URL:', authUrl);

        res.json({
            success: true,
            authUrl,
            redirectUri: process.env.OAUTH_REDIRECT_URI,
            // 返回code_verifier供后续使用
            codeVerifier,
            // code_challenge仅用于调试
            codeChallenge
        });
    } catch (error) {
        console.error('生成授权URL失败:', error);
        res.status(500).json({
            success: false,
            error: '生成授权URL失败'
        });
    }
});

/**
 * POST /api/gemini/auth/callback
 * 处理OAuth回调，exchange code for tokens
 * 
 * Body: { code: string }
 */
router.post('/callback', async (req, res) => {
    try {
        const { code, codeVerifier } = req.body;

        if (!code) {
            return res.status(400).json({
                success: false,
                error: '缺少授权码'
            });
        }

        console.log('📥 收到授权码回调:', {
            code: code.substring(0, 10) + '...',
            hasVerifier: !!codeVerifier
        });

        // 获取Token（PKCE模式）
        const tokens = await getTokenFromCode(code, codeVerifier);

        // 获取用户信息
        const userInfo = await getUserInfo(tokens.access_token);

        res.json({
            success: true,
            tokens: {
                access_token: tokens.access_token,
                refresh_token: tokens.refresh_token,
                expiry_date: tokens.expiry_date,
                token_type: tokens.token_type,
                scope: tokens.scope
            },
            userInfo: {
                email: userInfo.email,
                name: userInfo.name,
                picture: userInfo.picture
            }
        });
    } catch (error) {
        console.error('处理OAuth回调失败:', error);
        res.status(500).json({
            success: false,
            error: '授权失败: ' + error.message
        });
    }
});

/**
 * POST /api/gemini/auth/refresh
 * 刷新Access Token
 * 
 * Body: { refresh_token: string }
 */
router.post('/refresh', async (req, res) => {
    try {
        const { refresh_token } = req.body;

        if (!refresh_token) {
            return res.status(400).json({
                success: false,
                error: '缺少refresh_token'
            });
        }

        const credentials = await refreshAccessToken(refresh_token);

        res.json({
            success: true,
            tokens: {
                access_token: credentials.access_token,
                expiry_date: credentials.expiry_date,
                token_type: credentials.token_type
            }
        });
    } catch (error) {
        console.error('刷新Token失败:', error);
        res.status(500).json({
            success: false,
            error: '刷新Token失败: ' + error.message
        });
    }
});

/**
 * POST /api/gemini/auth/revoke
 * 撤销授权
 * 
 * Body: { token: string }
 */
router.post('/revoke', async (req, res) => {
    try {
        const { token } = req.body;

        if (!token) {
            return res.status(400).json({
                success: false,
                error: '缺少token'
            });
        }

        await revokeToken(token);

        res.json({
            success: true,
            message: '授权已撤销'
        });
    } catch (error) {
        console.error('撤销授权失败:', error);
        res.status(500).json({
            success: false,
            error: '撤销授权失败: ' + error.message
        });
    }
});

export default router;
