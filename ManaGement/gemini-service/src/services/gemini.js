import { GoogleGenerativeAI } from '@google/generative-ai';
import axios from 'axios';

/**
 * 获取可用的Gemini模型列表
 * @param {string} accessToken 
 * @returns {Promise<string[]>}
 */
export async function getAvailableModels(accessToken) {
    try {
        // 使用Google Generative Language API获取模型列表
        const response = await axios.get(
            'https://generativelanguage.googleapis.com/v1beta/models',
            {
                headers: {
                    Authorization: `Bearer ${accessToken}`
                }
            }
        );

        if (response.data && response.data.models) {
            return response.data.models.map(model => model.name.replace('models/', ''));
        }

        // 如果API调用失败，返回默认模型列表
        return getDefaultModels();
    } catch (error) {
        console.error('获取模型列表失败，返回默认列表:', error.message);
        // 返回默认模型列表作为fallback
        return getDefaultModels();
    }
}

/**
 * 获取默认模型列表（fallback）
 */
function getDefaultModels() {
    return [
        'gemini-2.0-flash-exp',
        'gemini-exp-1206',
        'gemini-2.0-flash-thinking-exp-1219',
        'gemini-1.5-pro',
        'gemini-1.5-flash',
        'gemini-1.5-flash-8b',
        'gemini-1.0-pro',
        'gemini-pro-vision',
        'imagen-3.0-generate-001',
        'imagen-3.0-fast-generate-001'
    ];
}

/**
 * 文本生成
 * @param {string} accessToken 
 * @param {string} model 
 * @param {string} prompt 
 * @param {object} options 
 */
export async function generateText(accessToken, model, prompt, options = {}) {
    try {
        const genAI = new GoogleGenerativeAI(accessToken);
        const generativeModel = genAI.getGenerativeModel({ model });

        const result = await generativeModel.generateContent({
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: {
                temperature: options.temperature || 0.7,
                topP: options.topP || 0.95,
                topK: options.topK || 40,
                maxOutputTokens: options.maxOutputTokens || 2048,
            }
        });

        const response = result.response;
        return response.text();
    } catch (error) {
        console.error('文本生成失败:', error);
        throw new Error('文本生成失败: ' + error.message);
    }
}

/**
 * 图片生成
 * @param {string} accessToken 
 * @param {string} model 
 * @param {string} prompt 
 * @param {object} options 
 */
export async function generateImage(accessToken, model, prompt, options = {}) {
    try {
        // 使用Imagen API生成图片
        const response = await axios.post(
            `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateImages`,
            {
                prompt: prompt,
                number_of_images: options.numberOfImages || 1,
                aspect_ratio: options.aspectRatio || '1:1',
                safety_filter_level: options.safetyFilterLevel || 'block_some',
                person_generation: options.personGeneration || 'allow_adult'
            },
            {
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                    'Content-Type': 'application/json'
                }
            }
        );

        if (response.data && response.data.generatedImages) {
            return response.data.generatedImages[0];
        }

        throw new Error('未生成图片');
    } catch (error) {
        console.error('图片生成失败:', error);
        throw new Error('图片生成失败: ' + error.message);
    }
}
