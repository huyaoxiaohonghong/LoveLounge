import dotenv from 'dotenv';

// ⚠️ 重要：必须在导入其他模块之前加载环境变量
dotenv.config();

import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.js';
import modelRoutes from './routes/models.js';
import chatRoutes from './routes/chat.js';

const app = express();
const PORT = process.env.PORT || 3001;

// 中间件
app.use(cors({
    origin: process.env.CORS_ORIGIN?.split(',') || '*',
    credentials: true
}));
app.use(express.json());

// 健康检查
app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        service: 'gemini-service',
        timestamp: new Date().toISOString()
    });
});

// 路由
app.use('/api/gemini/auth', authRoutes);
app.use('/api/gemini/models', modelRoutes);
app.use('/api/gemini', chatRoutes);

// 错误处理中间件
app.use((err, req, res, next) => {
    console.error('Error:', err);
    res.status(err.status || 500).json({
        error: err.message || 'Internal Server Error',
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    });
});

// 404处理
app.use((req, res) => {
    res.status(404).json({ error: 'Not Found' });
});

// 启动服务器
app.listen(PORT, () => {
    console.log(`🚀 Gemini Service running on http://localhost:${PORT}`);
    console.log(`📝 Environment: ${process.env.NODE_ENV || 'development'}`);
});
