import { useEffect, useRef } from 'react';

const TYPES_TEXT =
  'textarea, select, [contenteditable="true"], input:not([type="range"], [type="radio"], [type="checkbox"], [type="button"])';
const ACTIVATES = 'button, a[href], input, summary';
const MOVES_FOCUS = ['Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];

/**
 * Space and Enter play or pause from anywhere on the page. A control reached with the keyboard
 * keeps its own key; one that merely holds focus after a click does not, or the key
 * would press the last card or theme again.
 */
export const usePlaybackKeys = (onToggle: () => void): void => {
  const toggle = useRef(onToggle);
  useEffect(() => {
    toggle.current = onToggle;
  });

  useEffect(() => {
    const navigation = { byKeyboard: false };
    const onPointerDown = () => {
      navigation.byKeyboard = false;
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (MOVES_FOCUS.includes(event.key)) {
        navigation.byKeyboard = true;
        return;
      }
      if (event.key !== ' ' && event.key !== 'Enter') return;
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target instanceof HTMLElement ? event.target : undefined;
      if (target?.closest(TYPES_TEXT)) return;
      if (navigation.byKeyboard && target?.closest(ACTIVATES)) return;
      event.preventDefault();
      // Space presses a focused button on key up, which preventDefault here does not stop everywhere.
      target?.blur();
      if (!event.repeat) toggle.current();
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);
};
