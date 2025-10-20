import jwt from 'jsonwebtoken';

/**
 * JWT工具函数
 */

/**
 * 生成JWT令牌
 * @param {Object} payload 令牌载荷
 * @param {string} secret 密钥
 * @param {string} expiresIn 过期时间
 * @returns {string} JWT令牌
 */
export const generateToken = (payload, secret, expiresIn = '24h') => {
  return jwt.sign(payload, secret, {
    expiresIn,
    issuer: 'roi-calculator-api',
    audience: 'roi-calculator-app'
  });
};

/**
 * 验证JWT令牌
 * @param {string} token JWT令牌
 * @param {string} secret 密钥
 * @returns {Object} 解码后的载荷
 */
export const verifyToken = (token, secret) => {
  try {
    return jwt.verify(token, secret, {
      issuer: 'roi-calculator-api',
      audience: 'roi-calculator-app'
    });
  } catch (error) {
    throw new Error(`Invalid token: ${error.message}`);
  }
};

/**
 * 解码JWT令牌（不验证）
 * @param {string} token JWT令牌
 * @returns {Object} 解码后的载荷
 */
export const decodeToken = (token) => {
  try {
    return jwt.decode(token);
  } catch (error) {
    throw new Error(`Failed to decode token: ${error.message}`);
  }
};

/**
 * 生成刷新令牌
 * @param {string} userId 用户ID
 * @param {string} secret 密钥
 * @returns {string} 刷新令牌
 */
export const generateRefreshToken = (userId, secret) => {
  return generateToken(
    {
      userId,
      type: 'refresh',
      jti: crypto.randomUUID()
    },
    secret,
    '7d' // 7天过期
  );
};

/**
 * 生成访问令牌
 * @param {Object} user 用户信息
 * @param {string} secret 密钥
 * @returns {string} 访问令牌
 */
export const generateAccessToken = (user, secret) => {
  return generateToken(
    {
      userId: user.id,
      email: user.email,
      name: user.name,
      type: 'access',
      jti: crypto.randomUUID()
    },
    secret,
    '15m' // 15分钟过期
  );
};

/**
 * 从请求头中提取令牌
 * @param {Request} req HTTP请求对象
 * @returns {string|null} JWT令牌
 */
export const extractTokenFromRequest = (req) => {
  const authHeader = req.headers.get('Authorization');

  if (!authHeader) {
    return null;
  }

  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return null;
  }

  return parts[1];
};