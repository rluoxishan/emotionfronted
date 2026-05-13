/**
 * API 请求封装模块
 * 提供统一的请求拦截和响应处理
 */

// 基础配置
// 后端地址来自 pig-ui 项目配置：http://127.0.0.1:9999
export const BASE_URL = 'http://127.0.0.1:9999';
/** 默认不在 BASE_URL 后自动拼接前缀；需要网关 /admin 的接口请在 url 里写全路径，如 `/admin/school-org/...` */
export const API_PREFIX = '';
const TIMEOUT = 10000; // 请求超时时间 (毫秒)

/**
 * @param {string} url 请求路径（不含 BASE_URL）
 * @param {string|undefined|null} explicit 调用方传入的 pathPrefix；一般不传。仅当要临时覆盖时才传（极少用）
 */
function resolvePathPrefix(url, explicit) {
  if (explicit != null) {
    return explicit;
  }
  return API_PREFIX;
}

/**
 * 封装统一的请求方法
 * @param {Object} options - 请求配置项
 * @param {string} options.url - 请求地址
 * @param {string} options.method - 请求方法 (GET/POST/PUT/PATCH/DELETE)
 * @param {Object} options.data - 请求参数
 * @param {Object} options.header - 请求头
 * @param {string} [options.pathPrefix] - 可选路径前缀覆盖（默认不拼前缀；管理端接口请写 url=/admin/...）
 * @returns {Promise} - 返回 Promise 对象
 */
function request(options) {
  return new Promise((resolve, reject) => {
    // 获取 Token
    const token = getToken();
    const pathPrefix = resolvePathPrefix(options.url, options.pathPrefix);
    const requestPath = String(options.url || '');

    // 构建请求头
    const header = {
      'Content-Type': 'application/json',
      ...options.header
    };

    // 允许匿名接口（登录/验证码等）跳过 token，避免把历史 token 带给登录接口导致鉴权失败
    const skipToken = header.skipToken === true;
    if (skipToken) {
      delete header.skipToken;
    }
    
    // 如果有 Token，添加到请求头
    if (token && !skipToken) {
      header['Authorization'] = `Bearer ${token}`;
    }
    
    uni.request({
      url: BASE_URL + pathPrefix + requestPath,
      method: options.method || 'GET',
      data: options.data || {},
      header: header,
      timeout: TIMEOUT,
      success: (res) => {
        // 判断 HTTP 状态码
        if (res.statusCode === 200) {
          resolve(res.data);
        } else if (res.statusCode === 424) {
          // 与 pig-ui 一致：登录/匿名类接口也可能返回 424，不能一律当成「已登录态 token 过期」强退
          const path = requestPath;
          const isAnonymousAuth =
            /\/(oauth2\/)?token$/.test(path) ||
            /auth\/login/.test(path) ||
            /\/code(\?|$)/i.test(path) ||
            path.toLowerCase().includes('captcha');
          if (isAnonymousAuth) {
            reject(res.data);
            return;
          }
          // 其余按「访问令牌无效或过期」处理
          uni.showToast({
            title: '登录已过期，请重新登录',
            icon: 'none'
          });
          // 清除本地存储
          clearToken();
          clearUserInfo();
          // 延迟跳转到登录页
          setTimeout(() => {
            uni.reLaunch({
              url: '/pages/login/login'
            });
          }, 1500);
          reject(res.data);
        } else {
          uni.showToast({
            title: `请求失败：${res.statusCode}`,
            icon: 'none'
          });
          reject(res.data);
        }
      },
      fail: (err) => {
        uni.showToast({
          title: '网络错误，请稍后重试',
          icon: 'none'
        });
        reject(err);
      }
    });
  });
}

/**
 * POST 请求方法
 * @param {string} url - 请求地址
 * @param {Object} data - 请求参数
 * @param {Object} header - 请求头
 * @param {string} [pathPrefix] - 可选覆盖前缀（默认见 API_PREFIX）
 * @returns {Promise} - 返回 Promise 对象
 */
export function post(url, data = {}, header = {}, pathPrefix) {
  return request({
    url,
    method: 'POST',
    data,
    header,
    pathPrefix
  });
}

/**
 * GET 请求方法
 * @param {string} url - 请求地址
 * @param {Object} data - 请求参数
 * @param {Object} header - 请求头
 * @param {string} [pathPrefix] - 可选覆盖前缀
 * @returns {Promise} - 返回 Promise 对象
 */
export function get(url, data = {}, header = {}, pathPrefix) {
  return request({
    url,
    method: 'GET',
    data,
    header,
    pathPrefix
  });
}

/**
 * PUT 请求方法
 * @param {string} url - 请求地址
 * @param {Object} data - 请求参数
 * @param {Object} header - 请求头
 * @param {string} [pathPrefix] - 可选覆盖前缀
 * @returns {Promise} - 返回 Promise 对象
 */
export function put(url, data = {}, header = {}, pathPrefix) {
  return request({
    url,
    method: 'PUT',
    data,
    header,
    pathPrefix
  });
}

/**
 * PATCH 请求方法
 * @param {string} url - 请求地址
 * @param {Object} data - 请求参数
 * @param {Object} header - 请求头
 * @param {string} [pathPrefix] - 可选覆盖前缀
 * @returns {Promise} - 返回 Promise 对象
 */
export function patch(url, data = {}, header = {}, pathPrefix) {
  return request({
    url,
    method: 'PATCH',
    data,
    header,
    pathPrefix
  });
}

/**
 * 存储访问令牌
 * @param {string} token - 访问令牌
 */
export function setToken(token) {
  uni.setStorageSync('access_token', token);
}

/**
 * 获取访问令牌
 * @returns {string} - 访问令牌
 */
export function getToken() {
  return uni.getStorageSync('access_token') || '';
}

/**
 * 清除访问令牌
 */
export function clearToken() {
  uni.removeStorageSync('access_token');
}

/**
 * 存储用户信息
 * @param {Object} userInfo - 用户信息对象
 */
export function setUserInfo(userInfo) {
  uni.setStorageSync('user_info', JSON.stringify(userInfo));
}

/**
 * 获取用户信息
 * @returns {Object} - 用户信息对象
 */
export function getUserInfo() {
  const userInfo = uni.getStorageSync('user_info');
  return userInfo ? JSON.parse(userInfo) : null;
}

/**
 * 清除用户信息
 */
export function clearUserInfo() {
  uni.removeStorageSync('user_info');
}

export default {
  request,
  post,
  get,
  put,
  patch,
  setToken,
  getToken,
  clearToken,
  setUserInfo,
  getUserInfo,
  clearUserInfo
};
