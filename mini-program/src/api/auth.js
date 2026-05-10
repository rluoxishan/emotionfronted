/**
 * 认证 / 学生个人中心（pig-student-biz `StudentSelfController`）
 * Base：`/student/profile`，鉴权：`Authorization: Bearer <access_token>`
 */

import { post, get, put, BASE_URL, getToken } from '@/utils/api.js';

/**
 * 用户登录接口
 * 根据身份返回对应信息，并生成访问令牌
 * @param {Object} loginData - 登录信息
 * @param {string} loginData.phone - 手机号 (必填)
 * @param {string} loginData.password - 密码 (加密传输后的，必填)
 * @param {string} loginData.identity - 登录时的身份 (必填，如：admin)
 * @param {string} loginData.clientId - 客户端 ID (默认：app)
 * @param {string} loginData.clientSecret - 客户端密钥 (默认：app)
 * @returns {Promise} - 返回登录结果
 */
export function login(loginData) {
  const { phone, password, identity, clientId = 'app', clientSecret = 'app' } = loginData;
  
  return post(
    '/auth/student/auth/login',
    {
      phone,
      password,
      clientId,
      clientSecret
    },
    { skipToken: true }
  );
}

/**
 * 学生登录测试接口
 * @param {Object} loginData - 登录信息
 * @param {string} loginData.phone - 手机号
 * @param {string} loginData.password - 密码
 * @returns {Promise} - 返回登录结果
 */
export function studentLogin(loginData) {
  const { phone, password } = loginData;
  
  return post(
    '/auth/student/auth/login',
    {
      phone,
      password,
      clientId: 'app',
      clientSecret: 'app'
    },
    { skipToken: true }
  );
}

/**
 * GET `/me` → 完整路径 `/student/profile/me`，返回 StudentProfileVO
 */
export function getUserProfile() {
  return get('/student/profile/me');
}

/**
 * PUT `/me`，Body：StudentSelfUpdateDTO（按需传字段）
 * @param {Object} profileData
 * @param {string} [profileData.nickname]
 * @param {string} [profileData.email]
 * @param {string} [profileData.avatarUrl]
 * @param {string} [profileData.faceUrl]
 * @param {string} [profileData.password]
 */
export function updateUserProfile(profileData) {
  return put('/student/profile/me', profileData);
}

/**
 * POST `/me/face`，multipart part 名 `file`
 * @param {string} filePath - 图片本地路径
 * @returns {Promise} - 返回上传结果
 */
export function uploadFace(filePath) {
  return new Promise((resolve, reject) => {
    const token = getToken();
    uni.uploadFile({
      url: `${BASE_URL}/student/profile/me/face`,
      filePath,
      name: 'file',
      header: {
        'Authorization': token ? `Bearer ${token}` : ''
      },
      success: (res) => {
        try {
          const data = typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
          if (res.statusCode === 200) resolve(data);
          else reject(data);
        } catch (e) {
          reject({ msg: '解析响应失败', raw: res.data });
        }
      },
      fail: (err) => reject(err),
    });
  });
}

/**
 * POST `/me/avatar`，multipart part 名 `file`
 * @param {string} filePath - 头像图片文件路径
 * @returns {Promise} - 返回上传结果
 */
export function uploadAvatar(filePath) {
  return new Promise((resolve, reject) => {
    const token = getToken();
    
    uni.uploadFile({
      url: `${BASE_URL}/student/profile/me/avatar`,
      filePath: filePath,
      name: 'file',
      header: {
        'Authorization': token ? `Bearer ${token}` : ''
      },
      success: (res) => {
        try {
          const data = JSON.parse(res.data);
          if (res.statusCode === 200) {
            resolve(data);
          } else {
            reject(data);
          }
        } catch (e) {
          reject({ msg: '解析响应失败' });
        }
      },
      fail: (err) => {
        reject(err);
      }
    });
  });
}

/**
 * 修改密码（与其它字段共用 PUT `/me`，Body 仅传 password 即可）
 */
export function updatePassword(passwordData) {
  return put('/student/profile/me', passwordData);
}

export default {
  login,
  studentLogin,
  getUserProfile,
  updateUserProfile,
  uploadFace,
  uploadAvatar,
  updatePassword
};
