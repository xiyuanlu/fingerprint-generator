/// <reference lib="webworker" />

import { fetchPageHtml, FetchPageError } from '../services/fetchPage';

interface WorkerRequest {
  id: string;
  url: string;
  /** 代理根地址，与页面设置一致 */
  proxyBaseUrl?: string | null;
}

interface WorkerResponse {
  id: string;
  url: string;
  html?: string;
  error?: string;
}

declare const self: DedicatedWorkerGlobalScope;

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const { id, url, proxyBaseUrl } = event.data;
  try {
    const html = await fetchPageHtml(url, { proxyBaseUrl });
    const response: WorkerResponse = { id, url, html };
    self.postMessage(response);
  } catch (error) {
    let message = '批量抓取失败';
    if (error instanceof FetchPageError) {
      message = error.message;
    }
    const response: WorkerResponse = { id, url, error: message };
    self.postMessage(response);
  }
};

export {};

