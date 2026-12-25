import { useRef } from 'react';
import { ScrollView, type ScrollViewProps, TextInput, type View } from 'react-native';

type Props = Pick<
  ScrollViewProps,
  'children' | 'contentContainerStyle' | 'showsVerticalScrollIndicator'
>;

export function FormScrollView(props: Props) {
  const scroll = useRef<ScrollView>(null);
  const content = useRef<View>(null!);

  // Focus can precede Android's keyboard resize. See AI_ASSISTANCE.md: Android keyboard visibility.
  function revealInput() {
    const input = TextInput.State.currentlyFocusedInput();
    if (!input || !content.current) return;

    input.measureLayout(content.current, (_, y) => {
      if (input !== TextInput.State.currentlyFocusedInput()) return;
      // Leave room for the field label above the input.
      scroll.current?.scrollTo({ y: Math.max(0, y - 32), animated: true });
    });
  }

  return (
    <ScrollView
      {...props}
      ref={scroll}
      innerViewRef={content}
      keyboardShouldPersistTaps="handled"
      onFocus={revealInput}
      onLayout={revealInput}
    />
  );
}
