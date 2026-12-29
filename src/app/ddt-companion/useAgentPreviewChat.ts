import { useCallback, useEffect, useRef, useState } from 'react';
import knowledge from '../../../content/ddt/knowledge.json';
import { guideReply } from '../../lib/ddt/guide.mjs';
import {
  mapPreviewAnswer,
  parsePreviewMode,
  previewErrorMessage,
} from '../../lib/ddt/preview-client.mjs';

type PreviewMode = 'static' | 'mock' | 'live' | 'beta' | 'unavailable';
type History = { role: 'user' | 'assistant'; content: string };
type ChatLink = { href: string; title: string; kind: string };
type ChatTurn = {
  id: number;
  role: 'user' | 'assistant';
  text: string;
  links?: ChatLink[];
  navigationNotice?: string;
};
const greeting: ChatTurn = {
  id: 0,
  role: 'assistant',
  text: 'Hi, I’m DDT, Dami’s AI representative. Ask me about his work, his approach, or the section you’re exploring.',
};

export function useAgentPreviewChat(open: boolean) {
  const [turns, setTurns] = useState<ChatTurn[]>([greeting]);
  const [draft, setDraft] = useState('');
  const sequence = useRef(1);
  const [mode, setMode] = useState<PreviewMode | null>(null);
  const [pending, setPending] = useState(false);
  const [accessToken, setAccessToken] = useState('');
  const [notice, setNotice] = useState('');
  const inflight = useRef(false);
  const generation = useRef(0);
  const history = useRef<History[]>([]);
  const modeRequest = useRef<Promise<PreviewMode> | null>(null);
  const loadMode = useCallback(() => {
    if (modeRequest.current) return modeRequest.current;
    const promise = fetch('/api/ddt', { cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) return 'unavailable' as PreviewMode;
        return parsePreviewMode(await response.json()) as PreviewMode;
      })
      .catch(() => 'unavailable' as PreviewMode)
      .then((value) => {
        setMode(value);
        return value;
      });
    modeRequest.current = promise;
    void promise.finally(() => {
      if (modeRequest.current === promise) modeRequest.current = null;
    });
    return promise;
  }, []);
  useEffect(() => {
    if (open) void loadMode();
  }, [open, loadMode]);
  const addQuestion = useCallback(
    async (
      question: string,
      section: string,
      engagement: 'chat' | 'explain' = 'chat'
    ) => {
      const clean = question.trim().slice(0, 1000);
      if (!clean || inflight.current) return;
      inflight.current = true;
      setPending(true);
      setNotice('');
      const current = ++generation.current;
      let userAdded = false;
      const first = sequence.current;
      sequence.current += 2;
      try {
        const currentMode = await loadMode();
        if (generation.current !== current) return;
        if (currentMode === 'unavailable') {
          setNotice('Preview service unavailable. Please try again later.');
          return;
        }
        if (currentMode === 'live' && !accessToken) {
          setNotice(
            'Enter the protected preview access code before sending a message.'
          );
          return;
        }
        const prior = engagement === 'explain' ? [] : history.current.slice(-6);
        if (engagement === 'explain') history.current = [];
        setTurns((previous) => [
          ...previous,
          { id: first, role: 'user', text: clean },
        ]);
        userAdded = true;
        setDraft('');
        let answer: {
          text: string;
          links?: ChatLink[];
          navigationNotice?: string;
        };
        if (currentMode === 'static') {
          const guide = guideReply(clean, section, knowledge);
          answer = {
            text: guide.text,
            links: guide.link ? [{ ...guide.link, kind: 'source' }] : [],
          };
        } else {
          const response = await fetch('/api/ddt', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(currentMode === 'live'
                ? { Authorization: 'Bearer ' + accessToken }
                : {}),
            },
            body: JSON.stringify({
              section,
              engagement,
              question: clean,
              history: prior,
            }),
            cache: 'no-store',
            signal: AbortSignal.timeout(55000),
          });
          const value = await response.json();
          if (generation.current !== current) return;
          if (!response.ok) {
            if (
              currentMode === 'beta' &&
              (value?.error === 'budget-exhausted' ||
                value?.error === 'beta-ended' ||
                response.status === 503)
            ) {
              const guide = guideReply(clean, section, knowledge);
              answer = {
                text: 'Live beta is paused. Static guide: ' + guide.text,
                links: guide.link ? [{ ...guide.link, kind: 'source' }] : [],
              };
            } else
              throw new Error(
                previewErrorMessage(response.status, value?.error)
              );
          } else answer = mapPreviewAnswer(value, knowledge, currentMode);
        }
        if (generation.current !== current) return;
        setTurns((previous) => [
          ...previous,
          { id: first + 1, role: 'assistant', ...answer },
        ]);
        history.current = [
          ...prior,
          { role: 'user', content: clean },
          { role: 'assistant', content: answer.text.slice(0, 1600) },
        ].slice(-6) as History[];
      } catch (error) {
        if (generation.current !== current) return;
        const message =
          error instanceof Error &&
          (error.message.startsWith('The preview') ||
            error.message.startsWith('DDT has') ||
            error.message.startsWith('That message') ||
            error.message.startsWith('Live or simulated'))
            ? error.message
            : previewErrorMessage(503, null);
        if (userAdded)
          setTurns((previous) => [
            ...previous,
            { id: first + 1, role: 'assistant', text: message },
          ]);
        else setNotice(message);
      } finally {
        if (generation.current === current) {
          inflight.current = false;
          setPending(false);
        }
      }
    },
    [accessToken, loadMode]
  );

  const clearChat = () => {
    generation.current++;
    history.current = [];
    setNotice('');
    setTurns([greeting]);
    setDraft('');
  };
  return {
    turns,
    draft,
    setDraft,
    mode,
    pending,
    accessToken,
    setAccessToken,
    notice,
    inflight,
    addQuestion,
    clearChat,
  };
}
