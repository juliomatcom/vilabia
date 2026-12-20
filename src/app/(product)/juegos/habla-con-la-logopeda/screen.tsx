'use client';

import { useEffect, useRef, useState } from 'react';
import { releaseSentenceModel } from '@/components/sentence-model/store';
import { useConversation } from '@/components/sentence-model/conversation';
import { setMuted } from '@/components/voice';
import { GameHeading } from '../shared/game-heading';
import { Chat } from './chat';
import { Help } from './help';
import { CheckingState, IncompatibleState, StartState } from './start-states';

export const HablaConLaLogopedaScreen = () => {
  const conversation = useConversation();
  const [started, setStarted] = useState(false);
  const { availability, cached } = conversation;

  useEffect(() => {
    setMuted(true);
    releaseSentenceModel();
  }, []);

  const startRef = useRef(conversation.start);
  useEffect(() => {
    startRef.current = conversation.start;
  });
  useEffect(() => {
    if (availability === 'supported' && cached) void startRef.current();
  }, [availability, cached]);

  const state = (() => {
    if (availability === 'checking') return <CheckingState />;
    if (availability === 'unsupported') return <IncompatibleState />;
    if (started) {
      return (
        <>
          <Chat conversation={conversation} />
          <Help />
        </>
      );
    }
    return <StartState conversation={conversation} onStart={() => setStarted(true)} />;
  })();

  return (
    <div className="flex flex-1 flex-col gap-6">
      <GameHeading title="Habla con la logopeda" />
      {state}
    </div>
  );
};
