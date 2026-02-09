import crypto from 'crypto';

/**
 * PKCE (Proof Key for Code Exchange) 辅助函数
 * 用于OAuth2授权流程，无需Client Secret
 */

/**
 * 生成随机的code_verifier
 * @param {number} length - 长度（43-128字符）
 * @returns {string} Base64 URL编码的随机字符串
 */
export function generateCodeVerifier(length = 128) {
    // 生成随机字节
    const randomBytes = crypto.randomBytes(length);

    // 转换为Base64 URL编码（RFC 7636规范）
    return base64URLEncode(randomBytes);
}

/**
 * 根据code_verifier计算code_challenge
 * @param {string} codeVerifier - code verifier字符串
 * @returns {string} Base64 URL编码的SHA256哈希
 */
export function generateCodeChallenge(codeVerifier) {
    // 计算SHA256哈希
    const hash = crypto
        .createHash('sha256')
        .update(codeVerifier)
        .digest();

    // 转换为Base64 URL编码
    return base64URLEncode(hash);
}

/**
 * Base64 URL编码（符合RFC 4648规范）
 * @param {Buffer} buffer - 要编码的buffer
 * @returns {string} Base64 URL编码的字符串
 */
function base64URLEncode(buffer) {
    return buffer
        .toString('base64')
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=/g, '');
}

/**
 * 生成一对code_verifier和code_challenge
 * @returns {Object} { codeVerifier, codeChallenge }
 */
export function generatePKCEPair() {
    const codeVerifier = generateCodeVerifier();
    const codeChallenge = generateCodeChallenge(codeVerifier);

    return {
        codeVerifier,
        codeChallenge
    };
}

/**
 * 验证code_verifier是否与code_challenge匹配
 * @param {string} codeVerifier - code verifier
 * @param {string} codeChallenge - code challenge
 * @returns {boolean} 是否匹配
 */
export function verifyPKCE(codeVerifier, codeChallenge) {
    const computedChallenge = generateCodeChallenge(codeVerifier);
    return computedChallenge === codeChallenge;
}
