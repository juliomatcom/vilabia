'use client';

import { useEffect } from 'react';
import { releaseSentenceModel } from '@/components/sentence-model/store';
import { useConversation } from '@/components/sentence-model/conversation';
import { setMuted } from '@/components/voice';
import { GameHeading } from '../shared/game-heading';
import { Chat } from './chat';
import {
  CheckingState,
  IncompatibleState,
  LoadFailureState,
  LoadingState,
  StartState,
} from './start-states';

export const HablaConLaLogopedaScreen = () => {
  const conversation = useConversation();

  useEffect(() => {
    setMuted(true);
    releaseSentenceModel();
  }, []);

  const state = (() => {
    if (conversation.availability === 'checking') return <CheckingState />;
    if (conversation.availability === 'unsupported') return <IncompatibleState />;
    if (conversation.ready) return <Chat conversation={conversation} />;
    if (conversation.failure?.phase === 'load')
      return <LoadFailureState onRetry={() => void conversation.retry()} />;
    if (conversation.loading) return <LoadingState progress={conversation.progress} />;
    return <StartState cached={conversation.cached} onStart={() => void conversation.start()} />;
  })();

  return (
    <div className="flex flex-1 flex-col gap-6">
      <GameHeading title="Habla con la logopeda" />
      {state}
    </div>
  );
};
