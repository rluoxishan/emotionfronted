import request from '/@/utils/request';

/** 大屏 / 控制台：情绪管理统计 */
export type EmotionDashboardSummary = {
	todayJudgeUsers?: number;
	todayJudgeCount?: number;
	totalStudents?: number;
};

export type EmotionDashboardRecognitionFeedItem = {
	recordId?: number;
	studentName?: string;
	judgeTime?: string;
	aiEmotionType?: string;
	aiEmotionScore?: number;
};

export type EmotionDashboardWarningFeedItem = {
	statusId?: number;
	studentName?: string;
	emotionStatus?: number;
	emotionStatusText?: string;
	abnormalInfo?: string;
	checkTime?: string;
};

export type EmotionDashboardDistributionItem = {
	type?: string;
	count?: number;
};

export type EmotionDashboardTrendPoint = {
	date?: string;
	judgeCount?: number;
	judgeUserCount?: number;
};

export type EmotionDashboardWarningTrendPoint = {
	date?: string;
	warningRowCount?: number;
};

export type EmotionDashboardData = {
	statDate?: string;
	summary?: EmotionDashboardSummary;
	recognitionFeed?: EmotionDashboardRecognitionFeedItem[];
	warningFeed?: EmotionDashboardWarningFeedItem[];
	emotionDistribution?: EmotionDashboardDistributionItem[];
	handledWarnings?: unknown[];
	trends?: {
		recognitionTrend?: EmotionDashboardTrendPoint[];
		warningTrend?: EmotionDashboardWarningTrendPoint[];
	};
	cumulative?: {
		totalJudgeUsers?: number;
		currentWarningUsers?: number;
		totalClearedWarnings?: number | null;
	};
};

export type EmotionDashboardQuery = {
	statDate?: string;
	trendDays?: number;
	feedLimit?: number;
};

/** GET /admin/student/emotion/dashboard */
export const fetchEmotionDashboard = (params?: EmotionDashboardQuery) => {
	return request({
		url: '/admin/student/emotion/dashboard',
		method: 'get',
		params,
	});
};
