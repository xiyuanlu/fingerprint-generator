export type FetchErrorType = 'NETWORK' | 'CORS' | 'INVALID_STATUS';

export class FetchPageError extends Error {
  type: FetchErrorType;

  status?: number;

  constructor(type: FetchErrorType, message: string, status?: number) {
    super(message);
    this.name = 'FetchPageError';
    this.type = type;
    this.status = status;
  }
}

export interface FetchPageOptions {
  /** 代理根地址，如 http://192.168.1.100:8787；优先于环境变量 VITE_PROXY_BASE_URL */
  proxyBaseUrl?: string | null;
  /** 用于取消请求 */
  signal?: AbortSignal | null;
}

export async function fetchPageHtml(
  url: string,
  options?: FetchPageOptions,
): Promise<string> {
  try {
    const proxyBase =
      options?.proxyBaseUrl?.trim() ||
      import.meta.env.VITE_PROXY_BASE_URL;
    const finalUrl =
      proxyBase && typeof proxyBase === 'string'
        ? `${proxyBase.replace(/\/$/, '')}/proxy?url=${encodeURIComponent(url)}`
        : url;

    const response = await fetch(finalUrl, {
      method: 'GET',
      mode: 'cors',
      signal: options?.signal ?? undefined,
    });

    if (!response.ok) {
      throw new FetchPageError(
        'INVALID_STATUS',
        `目标返回 HTTP 状态码 ${response.status}`,
        response.status,
      );
    }

    return await response.text();
  } catch (error) {
    if (error instanceof FetchPageError) {
      throw error;
    }

    const usedProxy = Boolean(
      (options?.proxyBaseUrl?.trim() || import.meta.env.VITE_PROXY_BASE_URL) &&
        typeof (options?.proxyBaseUrl?.trim() || import.meta.env.VITE_PROXY_BASE_URL) === 'string',
    );
    if (error instanceof TypeError) {
      const hint = usedProxy
        ? '若已配置代理，请确认本机已执行 npm run proxy 并保持运行；否则可能是目标站点的 CORS 限制。'
        : '可能被浏览器或目标站点的 CORS 策略阻止，请考虑在右上角设置代理并在本机运行 npm run proxy。';
      throw new FetchPageError(
        'CORS',
        `无法抓取页面。${hint}`,
      );
    }

    throw new FetchPageError('NETWORK', '抓取页面时发生网络错误或未知错误。');
  }
}

