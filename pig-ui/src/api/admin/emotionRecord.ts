import request from '/@/utils/request';

/** 人脸识别记录分页 */
export const faceRecordPage = (params: Record<string, any>) => {
	return request({
		url: '/admin/record/face/page',
		method: 'get',
		params,
	});
};

/** 情绪识别记录分页 */
export const emotionRecordPage = (params: Record<string, any>) => {
	return request({
		url: '/admin/record/emotion/page',
		method: 'get',
		params,
	});
};

