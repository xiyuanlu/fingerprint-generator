import { useState, useRef, useCallback } from 'react';
import { useAppContext } from '../../../context/AppContext';
import type { FingerprintResult } from '../../../context/AppTypes';
import { isValidUrl } from '../../../utils/validators';
import { createId } from '../../../utils/id';
import { fetchPageHtml } from '../../../services/fetchPage';
import { extractHtmlSnippet } from '../../../services/htmlPreprocessor';
import { generateFingerprint } from '../../../services/llmClient';
import { buildFofaUrl } from '../../../services/fofaEncoder';

export type SingleInputProgressStep = 'idle' | 'fetching' | 'generating';

interface UseSingleInputState {
  loading: boolean;
  error: string | null;
  result: FingerprintResult | null;
  /** 当前进度步骤，用于进度条文案 */
  progressStep: SingleInputProgressStep;
  /** 0–100，用于进度条百分比 */
  progressPercent: number;
}

export function useSingleInput() {
  const { state, dispatch } = useAppContext();
  const abortRef = useRef<AbortController | null>(null);
  const [viewState, setViewState] = useState<UseSingleInputState>({
    loading: false,
    error: null,
    result: null,
    progressStep: 'idle',
    progressPercent: 0,
  });

  const cancel = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
    }
  }, []);

  async function handleSubmit(rawUrl: string) {
    const url = rawUrl.trim();
    if (!isValidUrl(url)) {
      setViewState((previous) => ({
        ...previous,
        error: '请输入合法的 http/https URL',
      }));
      return;
    }

    const cachedId = state.cacheByUrl[url];
    if (cachedId) {
      const cachedResult = state.results[cachedId];
      if (cachedResult) {
        setViewState({
          loading: false,
          error: null,
          result: cachedResult,
          progressStep: 'idle',
          progressPercent: 0,
        });
        dispatch({ type: 'SET_ACTIVE_FINGERPRINT', payload: cachedId });
        return;
      }
    }

    abortRef.current = new AbortController();
    const signal = abortRef.current.signal;
    setViewState({
      loading: true,
      error: null,
      result: null,
      progressStep: 'fetching',
      progressPercent: 10,
    });

    try {
      const html = await fetchPageHtml(url, {
        proxyBaseUrl: state.userSettings.proxyBaseUrl,
        signal,
      });
      setViewState((prev) => ({
        ...prev,
        progressStep: 'generating',
        progressPercent: 50,
      }));

      const snippet = extractHtmlSnippet(html);
      const category = state.currentCategory ?? state.userSettings.defaultCategory;
      const llmResult = await generateFingerprint({
        url,
        category: category ?? undefined,
        htmlSnippet: snippet,
        model: state.userSettings.siliconFlowModel,
        apiKey: state.userSettings.llmApiKey,
        signal,
      });

      const fofaUrl = buildFofaUrl(llmResult.fofaQuery || llmResult.fingerprint);
      const now = new Date().toISOString();

      const result: FingerprintResult = {
        id: createId(),
        sourceType: 'single',
        url,
        assetName: undefined,
        category: category ?? undefined,
        htmlSnippet: snippet,
        fingerprint: llmResult.fingerprint,
        fofaQuery: llmResult.fofaQuery,
        fofaUrl,
        iterations: [],
        createdAt: now,
      };

      setViewState((prev) => ({ ...prev, progressPercent: 100 }));
      dispatch({ type: 'UPSERT_RESULT', payload: { result } });
      setViewState({
        loading: false,
        error: null,
        result,
        progressStep: 'idle',
        progressPercent: 0,
      });
    } catch (error) {
      const isAborted =
        error instanceof DOMException && error.name === 'AbortError';
      setViewState({
        loading: false,
        error: isAborted ? null : (error instanceof Error ? error.message : '生成指纹时发生错误，请稍后重试。'),
        result: null,
        progressStep: 'idle',
        progressPercent: 0,
      });
    } finally {
      abortRef.current = null;
    }
  }

  return {
    ...viewState,
    onSubmit: handleSubmit,
    cancel,
  };
}

