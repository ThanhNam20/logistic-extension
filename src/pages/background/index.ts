import Browser from 'webextension-polyfill';

const TARGET_ORIGIN = 'https://ae-sea.apexworkflow.com';

function isSupportedUrl(url?: string): boolean {
	if (!url) {
		return false;
	}

	try {
		const parsedUrl = new URL(url);
		return parsedUrl.origin === TARGET_ORIGIN;
	} catch {
		return false;
	}
}

async function syncActionState(tabId?: number, tabUrl?: string): Promise<void> {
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

async function syncCurrentWindowActionState(): Promise<void> {
	const tabs = await Browser.tabs.query({ active: true, currentWindow: true });
	const [activeTab] = tabs;
	await syncActionState(activeTab?.id, activeTab?.url);
}

Browser.tabs.onActivated.addListener(async ({ tabId }) => {
	await syncActionState(tabId);
});

Browser.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
	if (!tab.active) {
		return;
	}

	if (!changeInfo.url && changeInfo.status !== 'complete') {
		return;
	}

	await syncActionState(tabId, changeInfo.url ?? tab.url);
});

Browser.windows.onFocusChanged.addListener(async (windowId) => {
	if (windowId === Browser.windows.WINDOW_ID_NONE) {
		return;
	}

	const tabs = await Browser.tabs.query({ active: true, windowId });
	const [activeTab] = tabs;
	await syncActionState(activeTab?.id, activeTab?.url);
});

Browser.runtime.onInstalled.addListener(() => {
	void syncCurrentWindowActionState();
});

Browser.runtime.onStartup.addListener(() => {
	void syncCurrentWindowActionState();
});

void syncCurrentWindowActionState();

console.log('background script loaded');
