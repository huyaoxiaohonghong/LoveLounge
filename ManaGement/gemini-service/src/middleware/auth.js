/**
 * 认证中间件
 * 验证请求中的Bearer Token
 */
export function authMiddleware(req, res, next) {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                success: false,
                error: '未提供认证信息'
            });
        }

        const token = authHeader.substring(7); // 移除 "Bearer " 前缀

        if (!token) {
            return res.status(401).json({
                success: false,
                error: 'Token无效'
            });
        }

        // 将token附加到request对象
        req.accessToken = token;
        next();
    } catch (error) {
        console.error('认证失败:', error);
        res.status(401).json({
            success: false,
            error: '认证失败'
        });
    }
}
