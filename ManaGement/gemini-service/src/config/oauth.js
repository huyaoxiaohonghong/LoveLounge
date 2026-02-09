import { OAuth2Client } from 'google-auth-library';

// OAuth2客户端实例（延迟初始化）
let oauth2ClientInstance = null;

/**
 * 获取OAuth2Client单例
 * 延迟初始化确保环境变量已加载
 */
function getOAuth2Client() {
    if (!oauth2ClientInstance) {
        console.log(' 🔧 初始化OAuth2Client:', {
            clientId: process.env.GOOGLE_CLIENT_ID?.substring(0, 20) + '...',
            redirectUri: process.env.OAUTH_REDIRECT_URI
        });

        oauth2ClientInstance = new OAuth2Client(
            process.env.GOOGLE_CLIENT_ID,
            process.env.GOOGLE_CLIENT_SECRET,
            process.env.OAUTH_REDIRECT_URI
        );
    }
    return oauth2ClientInstance;
}

// 导出oauth2Client（向后兼容）
export const oauth2Client = new Proxy({}, {
    get(target, prop) {
        return getOAuth2Client()[prop];
    }
});

// OAuth2配置
// 使用Antigravity OAuth客户端支持的scope
export const OAUTH_SCOPES = [
    'https://www.googleapis.com/auth/cloud-platform',  // 访问Google Cloud Platform（包含Gemini API）
    'https://www.googleapis.com/auth/userinfo.email',  // 获取用户邮箱
    'https://www.googleapis.com/auth/userinfo.profile'  // 获取用户资料
    // 注意：移除了generative-language.retriever和tuning，因为Antigravity OAuth未注册这些scope
];

// 生成授权URL（支持PKCE）
export function generateAuthUrl(options = {}) {
    const { codeChallenge, state } = options;

    const client = getOAuth2Client();

    const authUrlOptions = {
        access_type: 'offline',
        scope: OAUTH_SCOPES,
        prompt: 'consent',
        include_granted_scopes: true
    };

    // 如果提供了code_challenge，使用PKCE流程
    if (codeChallenge) {
        authUrlOptions.code_challenge = codeChallenge;
        authUrlOptions.code_challenge_method = 'S256';
    }

    // 如果提供了state参数
    if (state) {
        authUrlOptions.state = state;
    }

    return client.generateAuthUrl(authUrlOptions);
}

// 通过授权码获取Token（支持PKCE）
export async function getTokenFromCode(code, codeVerifier = null) {
    const client = getOAuth2Client();

    const options = { code };

    // 如果提供了code_verifier，使用PKCE流程
    if (codeVerifier) {
        options.codeVerifier = codeVerifier;
        console.log('🔐 使用PKCE验证器交换token');
    }

    const { tokens } = await client.getToken(options);
    return tokens;
}

// 刷新Access Token
export async function refreshAccessToken(refreshToken) {
    const client = getOAuth2Client();
    client.setCredentials({
        refresh_token: refreshToken
    });

    const { credentials } = await client.refreshAccessToken();
    return credentials;
}

// 验证Token
export async function verifyToken(accessToken) {
    try {
        const client = getOAuth2Client();
        const ticket = await client.verifyIdToken({
            idToken: accessToken,
            audience: process.env.GOOGLE_CLIENT_ID
        });
        return ticket.getPayload();
    } catch (error) {
        throw new Error('Invalid token');
    }
}

// 撤销Token
export async function revokeToken(token) {
    const client = getOAuth2Client();
    return client.revokeToken(token);
}
