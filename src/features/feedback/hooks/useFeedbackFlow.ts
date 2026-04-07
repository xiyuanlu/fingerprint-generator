import { useState } from 'react';
import { useAppContext } from '../../../context/AppContext';
import type {
  FeedbackIteration,
  FingerprintResult,
  NotebookItem,
} from '../../../context/AppTypes';
import { generateFingerprint } from '../../../services/llmClient';
import { buildFofaUrl } from '../../../services/fofaEncoder';
import { createId } from '../../../utils/id';

interface UseFeedbackFlowState {
  loading: boolean;
  error: string | null;
}

export function useFeedbackFlow() {
  const { state, dispatch } = useAppContext();
  const [feedbackText, setFeedbackText] = useState('');
  const [viewState, setViewState] = useState<UseFeedbackFlowState>({
    loading: false,
    error: null,
  });

  const currentId = state.activeFingerprintId;
  const current: FingerprintResult | undefined = currentId
    ? state.results[currentId]
    : undefined;

  const iterations: FeedbackIteration[] = current?.iterations ?? [];
  const currentRound = iterations.length + 1;
  const canIterate = currentRound <= 3;

  async function submit() {
    if (!current) {
      setViewState({ loading: false, error: '暂无可优化的指纹结果' });
      return;
    }
    const trimmed = feedbackText.trim();
    if (!trimmed) {
      setViewState({ loading: false, error: '请输入本轮的反馈说明' });
      return;
    }
    if (!canIterate) {
      setViewState({ loading: false, error: '已达到 3 轮迭代上限' });
      return;
    }

    setViewState({ loading: true, error: null });

    try {
      const lastIteration = iterations[iterations.length - 1];
      const baseFingerprint = lastIteration?.fingerprint ?? current.fingerprint;
      const baseFofaQuery = lastIteration?.fofaQuery ?? current.fofaQuery;

      const llmResult = await generateFingerprint({
        url: current.url ?? '',
        category: current.category,
        htmlSnippet: current.htmlSnippet,
        previousFingerprint: baseFingerprint,
        previousIterations: iterations,
        feedbackText: trimmed,
        model: state.userSettings.siliconFlowModel,
        apiKey: state.userSettings.llmApiKey,
      });

      const newFingerprint = llmResult.fingerprint || baseFingerprint;
      const newFofaQuery = llmResult.fofaQuery || baseFofaQuery;

      const sameFingerprint =
        newFingerprint.trim() === (baseFingerprint ?? '').trim();
      const sameQuery = newFofaQuery.trim() === (baseFofaQuery ?? '').trim();

      if (sameFingerprint && sameQuery) {
        setViewState({
          loading: false,
          error:
            '本轮大模型未能给出更精细的指纹结果，请尝试提供更具体的反馈（说明哪些结果是误匹配、应强调哪些路径/标题/脚本特征）。',
        });
        return;
      }
      const newFofaUrl = buildFofaUrl(newFofaQuery);
      const now = new Date().toISOString();

      const newIteration: FeedbackIteration = {
        round: currentRound,
        feedbackText: trimmed,
        fingerprint: newFingerprint,
        fofaQuery: newFofaQuery,
        fofaUrl: newFofaUrl,
        createdAt: now,
      };

      const updated: FingerprintResult = {
        ...current,
        fingerprint: newFingerprint,
        fofaQuery: newFofaQuery,
        fofaUrl: newFofaUrl,
        iterations: [...iterations, newIteration],
      };

      dispatch({ type: 'UPSERT_RESULT', payload: { result: updated } });
      setFeedbackText('');
      setViewState({ loading: false, error: null });
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : '优化指纹时发生未知错误';
      setViewState({
        loading: false,
        error: errorMessage,
      });
    }
  }

  function moveToNotebook() {
    if (!current) return;
    const now = new Date().toISOString();

    const item: NotebookItem = {
      id: createId(),
      urlOrAssetName: current.assetName ?? current.url ?? '未知资产',
      originalFingerprint: current.fingerprint,
      feedbackHistory: current.iterations,
      category: current.category,
      createdAt: now,
      updatedAt: now,
      notes: '',
    };

    dispatch({ type: 'ADD_NOTEBOOK_ITEM', payload: item });
  }

  return {
    current,
    iterations,
    currentRound,
    canIterate,
    feedbackText,
    setFeedbackText,
    loading: viewState.loading,
    error: viewState.error,
    submit,
    moveToNotebook,
  };
}

