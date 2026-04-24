/**
 * 认证相关 API 接口
 * 包含登录、登出、密码管理等功能
 */

import { post, get, put, BASE_URL, API_PREFIX, getToken } from '@/utils/api.js';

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
    // 与 Apifox 一致：基址 + /auth/student/auth/login（不拼 /admin 前缀，避免与直连网关行为不一致）
    '/auth/student/auth/login',
    {
      phone,
      password,
      clientId,
      clientSecret
    },
    { skipToken: true },
    ''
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
    { skipToken: true },
    ''
  );
}

/**
 * 获取当前登录用户信息
 * GET /student/profile/me
 * @returns {Promise} - 返回用户详细信息
 */
export function getUserProfile() {
  return get('/student/profile/me');
}

/**
 * 修改用户个人信息
 * PUT /student/profile/me
 * @param {Object} profileData - 用户信息
 * @param {string} profileData.name - 姓名
 * @param {string} profileData.studentId - 学号
 * @param {string} profileData.phone - 手机号
 * @param {string} profileData.college - 学院
 * @param {string} profileData.major - 专业
 * @param {string} profileData.className - 班级
 * @param {string} profileData.grade - 年级
 * @returns {Promise} - 返回修改结果
 */
export function updateUserProfile(profileData) {
  return put('/student/profile/me', profileData);
}

/**
 * 上传人脸底图
 * POST /student/profile/me/face
 * @param {string} filePath - 图片本地路径
 * @returns {Promise} - 返回上传结果
 */
export function uploadFace(filePath) {
  return new Promise((resolve, reject) => {
    const token = getToken();
    uni.uploadFile({
      url: `${BASE_URL}${API_PREFIX}/student/profile/me/face`,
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
 * 上传头像
 * POST /student/profile/me/avatar
 * @param {string} filePath - 头像图片文件路径
 * @returns {Promise} - 返回上传结果
 */
export function uploadAvatar(filePath) {
  return new Promise((resolve, reject) => {
    const token = getToken();
    
    uni.uploadFile({
      url: `${BASE_URL}${API_PREFIX}/student/profile/me/avatar`,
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
 * 修改个人密码
 * PUT /student/profile/me
 * @param {Object} passwordData - 密码数据
 * @param {string} passwordData.password - 新密码
 * @returns {Promise} - 返回修改结果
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
