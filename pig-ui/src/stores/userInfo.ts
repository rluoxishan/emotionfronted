import { defineStore } from 'pinia';
import { Session } from '/@/utils/storage';
import { customLogin, getUserInfo, login, loginByMobile, loginBySocial, refreshTokenApi } from '/@/api/login/index';
import { useMessage } from '/@/hooks/message';
import mittBus from '/@/utils/mitt';

/**
 * 网关/定制有时把 OAuth 结果包在 R 里，令牌在 data.token；标准 OAuth 在根上的 access_token。
 */
function applySessionFromLoginResponse(raw: any): {
	accessToken: string;
	refreshToken: string;
	userId: string | number | undefined;
} {
	if (!raw || typeof raw !== 'object') {
		return { accessToken: '', refreshToken: '', userId: undefined };
	}
	const nested =
		raw.data != null &&
		typeof raw.data === 'object' &&
		raw.access_token == null &&
		raw.token == null;
	const p = nested ? raw.data : raw;
	const accessToken = String(p.access_token ?? p.token ?? '').trim();
	const refreshToken = String(p.refresh_token ?? '').trim();
	const userId = p.user_id ?? p.userId ?? raw.user_id ?? raw.userId;
	return { accessToken, refreshToken, userId };
}

/**
 * 定制账号中心：`/admin/user/info` 返回 `{ base, studentInfo, teacherInfo, adminInfo }`，
 * 布局/水印等仍按原 Pig 扁平字段读 `user.username`、`user.avatar`、`user.userId`，在此对齐。
 */
function normalizeUserProfileForStore(data: any): any {
	if (!data || typeof data !== 'object') return data;
	if (data.base && typeof data.base === 'object') {
		const b = data.base;
		const uid =
			b.id ??
			data.adminInfo?.userId ??
			data.teacherInfo?.userId ??
			data.studentInfo?.userId;
		return {
			...data,
			userId: uid,
			username: String(b.loginAccount ?? b.nickname ?? '').trim(),
			name: String(b.realName ?? b.nickname ?? '').trim(),
			nickname: b.nickname,
			avatar: b.avatarUrl != null && String(b.avatarUrl).trim() !== '' ? String(b.avatarUrl) : '',
			photo: b.avatarUrl != null && String(b.avatarUrl).trim() !== '' ? String(b.avatarUrl) : '',
			phone: b.phone,
			email: b.email,
			userType: b.userType,
		};
	}
	return data;
}

/**
 * @function useUserInfo
 * @returns {UserInfosStore}
 */
export const useUserInfo = defineStore('userInfo', {
	state: (): UserInfosState => ({
		userInfos: {
			userName: '',
			photo: '',
			time: 0,
			roles: [],
			authBtnList: [],
		},
	}),

	actions: {
		/**
		 * 登录方法
		 * @function login
		 * @async
		 * @param {Object} data - 登录数据
		 * @returns {Promise<Object>}
		 */
		async login(data:any) {
			data.grant_type = 'password';
			data.scope = 'server';

			return new Promise((resolve, reject) => {
				login(data)
					.then((res) => {
						const { accessToken, refreshToken, userId } = applySessionFromLoginResponse(res);
						if (!accessToken) {
							useMessage().error('登录成功但未返回访问令牌，请检查 oauth2/token 与前端约定字段');
							reject({ msg: 'no access token in login response' });
							return;
						}
						Session.set('token', accessToken);
						Session.set('refresh_token', refreshToken || '');
						if (userId != null && userId !== '') Session.set('userId', String(userId));
						resolve(res);
					})
					.catch((err) => {
						useMessage().error(err?.msg || '系统异常请联系管理员');
						reject(err);
					});
			});
		},

		/**
		 * 手机登录方法
		 * @function loginByMobile
		 * @async
		 * @param {Object} data - 登录数据
		 * @returns {Promise<Object>}
		 */
		async loginByMobile(data) {
			return new Promise((resolve, reject) => {
				loginByMobile(data.mobile, data.code)
					.then((res) => {
						const { accessToken, refreshToken, userId } = applySessionFromLoginResponse(res);
						if (!accessToken) {
							useMessage().error('登录成功但未返回访问令牌');
							reject({ msg: 'no access token' });
							return;
						}
						Session.set('token', accessToken);
						Session.set('refresh_token', refreshToken || '');
						if (userId != null && userId !== '') Session.set('userId', String(userId));
						resolve(res);
					})
					.catch((err) => {
						useMessage().error(err?.msg || '系统异常请联系管理员');
						reject(err);
					});
			});
		},

		/**
		 * 社交账号登录方法
		 * @function loginBySocial
		 * @async
		 * @param {string} state - 状态
		 * @param {string} code - 代码
		 * @returns {Promise<Object>}
		 */
		async loginBySocial(state, code) {
			return new Promise((resolve, reject) => {
				loginBySocial(state, code)
					.then((res) => {
						const { accessToken, refreshToken, userId } = applySessionFromLoginResponse(res);
						if (!accessToken) {
							useMessage().error('登录成功但未返回访问令牌');
							reject({ msg: 'no access token' });
							return;
						}
						Session.set('token', accessToken);
						Session.set('refresh_token', refreshToken || '');
						if (userId != null && userId !== '') Session.set('userId', String(userId));
						resolve(res);
					})
					.catch((err) => {
						useMessage().error(err?.msg || '系统异常请联系管理员');
						reject(err);
					});
			});
		},
		/**
		 * 身份登录方法
		 * @function loginByIdentity
		 * @async
		 * @param {Object} data - 登录数据
		 * @returns {Promise<Object>}
		 */
		async loginByIdentity(data:any) {
			return new Promise((resolve, reject) => {
				customLogin(data)
					.then((res) => {
						const { accessToken, refreshToken, userId } = applySessionFromLoginResponse(res);
						if (!accessToken) {
							useMessage().error('登录成功但未返回访问令牌');
							reject({ msg: 'no access token' });
							return;
						}
						Session.set('token', accessToken);
						Session.set('refresh_token', refreshToken || '');
						if (userId != null && userId !== '') Session.set('userId', String(userId));
						resolve(res);
					})
					.catch((err) => {
						useMessage().error(err?.msg || '系统异常请联系管理员');
						reject(err);
					});
			});
		},

		/**
		 * 刷新token方法
		 * @function refreshToken
		 * @async
		 * @returns {Promise<any>}
		 */
		async refreshToken() {
			return new Promise((resolve, reject) => {
				const refreshToken = Session.get('refresh_token');
				refreshTokenApi(refreshToken)
					.then((res) => {
						const { accessToken, refreshToken: nextRt } = applySessionFromLoginResponse(res);
						if (!accessToken) {
							reject({ msg: 'refresh: no access token' });
							return;
						}
						Session.set('token', accessToken);
						if (nextRt) Session.set('refresh_token', nextRt);
						resolve(res);
					})
					.catch((err) => {
						useMessage().error(err.msg);
						reject(err);
					});
			});
		},

		/**
		 * 获取用户信息方法
		 * @function setUserInfos
		 * @async
		 */
		async setUserInfos() {
			await getUserInfo().then((res) => {
				let data: any = res?.data;
				// 兼容 R 双层：{ code, data: { data: 用户 } }
				if (data && typeof data === 'object' && data.data != null && typeof data.data === 'object' && !Array.isArray(data.data)) {
					const inner = data.data;
					if ('userId' in inner || 'username' in inner || 'roleList' in inner) {
						data = inner;
					}
				}
				if (!data || typeof data !== 'object' || Array.isArray(data)) {
					this.userInfos = {
						user: null,
						time: new Date().getTime(),
						roles: [],
						authBtnList: [],
					};
					mittBus.emit('updateWartermark');
					return;
				}
				const user = normalizeUserProfileForStore(data);
				const uid = user?.userId ?? data.userId;
				if (uid != null && uid !== '') {
					Session.set('userId', String(uid));
				}
				const roles = Array.isArray(data.roleList) ? data.roleList : Array.isArray(data.roles) ? data.roles : [];
				const authBtnList = Array.isArray(data.permissions) ? data.permissions : [];
				const userInfo: any = {
					user,
					time: new Date().getTime(),
					roles,
					authBtnList,
					userName: user?.username ?? user?.name ?? '',
					photo: user?.photo ?? user?.avatar ?? '',
				};
				this.userInfos = userInfo;
				mittBus.emit('updateWartermark');
			});
		},
	},
});
