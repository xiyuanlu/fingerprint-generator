import { useState } from 'react';
import { useAppContext } from '../../../context/AppContext';
import type { FingerprintResult } from '../../../context/AppTypes';
import { createId } from '../../../utils/id';
import { extractHtmlSnippet } from '../../../services/htmlPreprocessor';
import { generateFingerprint } from '../../../services/llmClient';
import { buildFofaUrl } from '../../../services/fofaEncoder';
import { runWithConcurrency } from '../../../services/concurrency';

/** 批量抓取并发数，提高可加速抓取阶段 */
export const BATCH_FETCH_CONCURRENCY = 10;

type ItemStatus = 'pending' | 'running' | 'success' | 'error';

export type BatchProgressStep = 'idle' | 'fetching' | 'generating';

interface BatchItem {
  url: string;
  status: ItemStatus;
  error?: string;
}

interface WorkerRequest {
  id: string;
  url: string;
  proxyBaseUrl?: string | null;
}

interface WorkerResponse {
  id: string;
  url: string;
  html?: string;
  error?: string;
}

interface UseBatchImportState {
  loading: boolean;
  items: BatchItem[];
  summaryFingerprint?: string;
  summaryFofaQuery?: string;
  summaryFofaUrl?: string;
  summaryResultId?: string;
  error?: string;
  progressStep: BatchProgressStep;
  progressPercent: number;
}

export function useBatchImport() {
  const { state, dispatch } = useAppContext();
  const [viewState, setViewState] = useState<UseBatchImportState>({
    loading: false,
    items: [],
    summaryFingerprint: undefined,
    summaryFofaQuery: undefined,
    summaryFofaUrl: undefined,
    summaryResultId: undefined,
    error: undefined,
    progressStep: 'idle',
    progressPercent: 0,
  });

  async function runWorkerTask(
    worker: Worker,
    url: string,
    proxyBaseUrl: string | undefined | null,
  ): Promise<{ html?: string; error?: string }> {
    const id = createId();

    return await new Promise((resolve) => {
      const handleMessage = (event: MessageEvent<WorkerResponse>) => {
        if (event.data.id !== id) return;
        worker.removeEventListener('message', handleMessage);
        worker.removeEventListener('error', handleError);
        resolve({ html: event.data.html, error: event.data.error });
      };

      const handleError = (event: ErrorEvent) => {
        worker.removeEventListener('message', handleMessage);
        worker.removeEventListener('error', handleError);
        resolve({ error: event.message });
      };

      worker.addEventListener('message', handleMessage);
      worker.addEventListener('error', handleError);

      const payload: WorkerRequest = { id, url, proxyBaseUrl };
      worker.postMessage(payload);
    });
  }

  async function handleSubmit(assetName: string, file: File) {
    const text = await file.text();
    const lines = text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    const uniqueUrls = Array.from(new Set(lines));
    const initialItems: BatchItem[] = uniqueUrls.map((url) => ({
      url,
      status: 'pending',
    }));

    setViewState({
      loading: true,
      items: initialItems,
      summaryFingerprint: undefined,
      summaryFofaQuery: undefined,
      summaryFofaUrl: undefined,
      summaryResultId: undefined,
      error: undefined,
      progressStep: 'fetching',
      progressPercent: 0,
    });

    if (uniqueUrls.length === 0) {
      setViewState((prev) => ({
        ...prev,
        loading: false,
        items: [],
        summaryFingerprint: undefined,
        summaryFofaQuery: undefined,
        summaryFofaUrl: undefined,
        progressStep: 'idle',
        progressPercent: 0,
      }));
      return;
    }

    const worker = new Worker(
      new URL('../../../workers/batchWorker.ts', import.meta.url),
      { type: 'module' },
    );

    const category = state.currentCategory ?? state.userSettings.defaultCategory;

    const snippets: { url: string; snippet: string }[] = [];

    const fetchPhasePercent = 45;
    await runWithConcurrency(uniqueUrls, BATCH_FETCH_CONCURRENCY, async (url, index) => {
      setViewState((previous) => {
        const items = [...previous.items];
        items[index] = { ...items[index], status: 'running', error: undefined };
        return { ...previous, items };
      });

      const { html, error } = await runWorkerTask(
        worker,
        url,
        state.userSettings.proxyBaseUrl,
      );

      if (!html || error) {
        setViewState((previous) => {
          const items = [...previous.items];
          items[index] = {
            ...items[index],
            status: 'error',
            error: error ?? '抓取失败',
          };
          const done = items.filter((i) => i.status === 'success' || i.status === 'error').length;
          const pct = Math.round((done / items.length) * fetchPhasePercent);
          return { ...previous, items, progressPercent: pct };
        });
        return;
      }

      const snippet = extractHtmlSnippet(html);
      snippets.push({ url, snippet });

      setViewState((previous) => {
        const items = [...previous.items];
        items[index] = {
          ...items[index],
          status: 'success',
          error: undefined,
        };
        const done = items.filter((i) => i.status === 'success' || i.status === 'error').length;
        const pct = Math.round((done / items.length) * fetchPhasePercent);
        return { ...previous, items, progressPercent: pct };
      });
    });

    worker.terminate();

    if (snippets.length === 0) {
      setViewState((previous) => ({
        ...previous,
        loading: false,
        progressStep: 'idle',
        progressPercent: 0,
      }));
      return;
    }

    const headerLines: string[] = [];
    headerLines.push(`资产名称: ${assetName}`);
    if (category) {
      headerLines.push(`资产类别: ${category}`);
    }
    headerLines.push(
      '以下是多个同一资产实例的网页关键片段，请综合这些样本，提炼出能够同时匹配这些站点、并尽量排除其他无关站点的通用指纹。',
    );

    const snippetLines = snippets.map(({ url, snippet }, index) => {
      return `样本 ${index + 1} - ${url}\n${snippet}`;
    });

    const combinedSnippet = `${headerLines.join('\n')}\n\n${snippetLines.join(
      '\n\n----\n\n',
    )}`;

    setViewState((prev) => ({
      ...prev,
      progressStep: 'generating',
      progressPercent: 50,
    }));

    try {
      const llmResult = await generateFingerprint({
        url: snippets[0]?.url ?? assetName,
        category: category ?? undefined,
        htmlSnippet: combinedSnippet,
        isBatch: true,
        model: state.userSettings.siliconFlowModel,
        apiKey: state.userSettings.llmApiKey,
      });

      const fofaUrl = buildFofaUrl(llmResult.fofaQuery || llmResult.fingerprint);
      const now = new Date().toISOString();

      const fingerprintResult: FingerprintResult = {
        id: createId(),
        sourceType: 'batch',
        url: undefined,
        assetName,
        category: category ?? undefined,
        htmlSnippet: combinedSnippet,
        fingerprint: llmResult.fingerprint,
        fofaQuery: llmResult.fofaQuery,
        fofaUrl,
        iterations: [],
        createdAt: now,
      };

      dispatch({ type: 'UPSERT_RESULT', payload: { result: fingerprintResult } });

      setViewState((previous) => ({
        ...previous,
        loading: false,
        progressStep: 'idle',
        progressPercent: 0,
        summaryFingerprint: fingerprintResult.fingerprint,
        summaryFofaQuery: fingerprintResult.fofaQuery,
        summaryFofaUrl: fingerprintResult.fofaUrl,
        summaryResultId: fingerprintResult.id,
      }));
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : '生成指纹时发生未知错误';
      setViewState((previous) => ({
        ...previous,
        loading: false,
        progressStep: 'idle',
        progressPercent: 0,
        error: errorMessage,
      }));
    }
  }

  const successCount = viewState.items.filter(
    (item) => item.status === 'success',
  ).length;
  const errorCount = viewState.items.filter(
    (item) => item.status === 'error',
  ).length;

  return {
    loading: viewState.loading,
    items: viewState.items,
    successCount,
    errorCount,
    total: viewState.items.length,
    summaryFingerprint: viewState.summaryFingerprint,
    summaryFofaQuery: viewState.summaryFofaQuery,
    summaryFofaUrl: viewState.summaryFofaUrl,
    summaryResultId: viewState.summaryResultId,
    error: viewState.error,
    progressStep: viewState.progressStep,
    progressPercent: viewState.progressPercent,
    onSubmit: handleSubmit,
  };
}

