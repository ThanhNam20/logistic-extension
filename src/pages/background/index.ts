import Browser from 'webextension-polyfill';
import { isSupportedUrl } from '@src/shared/extension';

async function getActiveTab(windowId?: number): Promise<Browser.Tabs.Tab | undefined> {
	const tabs = await Browser.tabs.query(
		windowId === undefined
			? { active: true, currentWindow: true }
			: { active: true, windowId },
	);

	return tabs[0];
}

async function syncActionStateForTab(tabId?: number, tabUrl?: string): Promise<void> {
	if (typeof tabId !== 'number') {
		return;
	}

	const resolvedUrl = tabUrl ?? (await Browser.tabs.get(tabId)).url;

	if (isSupportedUrl(resolvedUrl)) {
		await Browser.action.enable(tabId);
		return;
	}

	await Browser.action.disable(tabId);
}

async function syncCurrentWindowActionState(windowId?: number): Promise<void> {
	const activeTab = await getActiveTab(windowId);
	await syncActionStateForTab(activeTab?.id, activeTab?.url);
}

function runTask(task: () => Promise<void>): void {
	void task().catch((error) => {
		console.error('Background task failed', error);
	});
}

Browser.tabs.onActivated.addListener(({ tabId }) => {
	runTask(async () => {
		await syncActionStateForTab(tabId);
	});
});

Browser.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
	runTask(async () => {
		if (!tab.active) {
			return;
		}

		if (!changeInfo.url && changeInfo.status !== 'complete') {
			return;
		}

		await syncActionStateForTab(tabId, changeInfo.url ?? tab.url);
	});
});

Browser.windows.onFocusChanged.addListener((windowId) => {
	runTask(async () => {
		if (windowId === Browser.windows.WINDOW_ID_NONE) {
			return;
		}

		await syncCurrentWindowActionState(windowId);
	});
});

Browser.runtime.onInstalled.addListener(() => {
	runTask(async () => {
		await syncCurrentWindowActionState();
	});
});

Browser.runtime.onStartup.addListener(() => {
	runTask(async () => {
		await syncCurrentWindowActionState();
	});
});

runTask(async () => {
	await syncCurrentWindowActionState();
});
