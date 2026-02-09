import axios from 'axios';

/**
 * 获取Google用户信息
 * @param {string} accessToken 
 * @returns {Promise<{email: string, name: string, picture: string}>}
 */
export async function getUserInfo(accessToken) {
    try {
        const response = await axios.get('https://www.googleapis.com/oauth2/v2/userinfo', {
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        });

        return {
            email: response.data.email,
            name: response.data.name,
            picture: response.data.picture,
            verified_email: response.data.verified_email
        };
    } catch (error) {
        console.error('获取用户信息失败:', error);
        throw new Error('获取用户信息失败');
    }
}
