import type { ReactNode } from 'react';

export const GameColumns = ({
  board,
  settings,
  children,
}: {
  readonly board?: ReactNode;
  readonly settings: ReactNode;
  readonly children: ReactNode;
}) => (
  <div className="grid w-full grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_14rem] lg:grid-rows-[auto_1fr] lg:gap-y-0">
    {board !== undefined && <div className="min-w-0 lg:col-start-2">{board}</div>}
    <div className="min-w-0 lg:col-start-1 lg:row-span-2 lg:row-start-1">{children}</div>
    <div className="min-w-0 lg:col-start-2 lg:row-start-2">{settings}</div>
  </div>
);
