import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Animated, Keyboard, View, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollView } from 'react-native';
import { restingPage } from './pages';

type Shared = {
  navigationState: { index: number; routes: { key: string }[] };
  layout: { width: number };
  swipeEnabled?: boolean;
  animationEnabled?: boolean;
  onIndexChange: (index: number) => void;
  onSwipeStart?: () => void;
  onSwipeEnd?: () => void;
};
type Props = Shared & {
  children: (tools: {
    position: Animated.AnimatedInterpolation<number>;
    addEnterListener: () => () => void;
    jumpTo: (key: string) => void;
    render: (pages: ReactNode[]) => ReactNode;
  }) => ReactNode;
};
type Scroll = NativeSyntheticEvent<NativeScrollEvent>;

/**
 * Blättert auf iPhone und iPad zwischen den Reitern: eine gewöhnliche Scroll-Ansicht, die auf ganzen Seiten einrastet. metro.config.js setzt
 * sie dort in react-native-tab-view ein. Dessen Umblätterer (react-native-pager-view 9) nutzt auf dem iPhone eine Ansicht von SwiftUI. Beim
 * ersten Wischen nach dem Start ging sie oft zwei Seiten weiter und blieb dazwischen stehen (Issue #161).
 */
export function Pager({ children, ...shared }: Props) {
  const { navigationState: { index, routes }, layout: { width }, onIndexChange } = shared;
  // Ohne Breite zählt eine Seite als 1. So stimmt die Markierung in der Leiste schon vor dem ersten Ausmessen.
  const [x] = useState(() => new Animated.Value(index));
  return children({
    position: Animated.divide(x, width || 1),
    // Die Seiten daneben sind schon geladen (`lazyPreloadDistance` in (tabs)/_layout.tsx).
    addEnterListener: () => () => {},
    jumpTo: (key) => onIndexChange(routes.findIndex((r) => r.key === key)),
    render: (pages) => <Pages {...shared} x={x}>{pages}</Pages>,
  });
}

function Pages({ navigationState: { index, routes }, layout: { width }, swipeEnabled = true, animationEnabled = true,
  onIndexChange, onSwipeStart, onSwipeEnd, x, children }: Shared & { x: Animated.Value; children: ReactNode[] }) {
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  /** Die Seite, auf der die Ansicht steht oder auf die sie gerade zugeht. */
  const shown = useRef(index);
  /** Wischt gerade jemand? Dann bestimmt die Ansicht den Reiter, sonst der Reiter die Ansicht. */
  const swiping = useRef(false);
  const quiet = useRef<ReturnType<typeof setTimeout>>(undefined);

  const go = (page: number, animated: boolean) => {
    clearTimeout(quiet.current);
    swiping.current = false;
    shown.current = page;
    scroller.current?.scrollTo({ x: page * width, animated });
    if (!animated) x.setValue(page * width);
  };
  const arrive = (page: number) => {
    shown.current = page;
    if (page !== index) onIndexChange(page);
  };
  const onBegin = () => {
    swiping.current = true;
    onSwipeStart?.();
  };
  const onEnd = (e: Scroll) => {
    if (!swiping.current) return;
    const at = e.nativeEvent.contentOffset.x, page = Math.round(at / width);
    clearTimeout(quiet.current);
    swiping.current = false;
    // Unterbricht etwas das Einrasten, geht es auf die nächste Seite. Dazwischen stehen bleiben darf die Ansicht nie.
    if (restingPage(at, width) === null) go(page, true);
    arrive(page);
    onSwipeEnd?.();
  };

  const align = useEffectEvent(() => go(index, false));
  const follow = useEffectEvent(() => { if (index !== shown.current) go(index, animationEnabled); });
  const onMove = useEffectEvent((at: number) => {
    clearTimeout(quiet.current);
    const page = restingPage(at, width);
    if (page !== null && (swiping.current || page !== shown.current)) quiet.current = setTimeout(() => arrive(page), 200);
  });
  // Nach dem ersten Ausmessen und nach jedem Drehen wieder genau auf die Seite stellen.
  useLayoutEffect(() => { if (width) align(); }, [width]);
  // Gewechselt hat ein Tipp auf die Leiste oder ein anderer Bildschirm.
  useEffect(() => { Keyboard.dismiss(); follow(); }, [index]);
  // Endet das Wischen genau auf einer Seite, meldet iOS kein Ende. Und VoiceOver blättert mit drei Fingern, ohne dass jemand wischt.
  // In beiden Fällen zählt, wo die Ansicht zur Ruhe kommt.
  useEffect(() => {
    const id = x.addListener(({ value }) => onMove(value));
    return () => { x.removeListener(id); clearTimeout(quiet.current); };
  }, [x]);

  return (
    <Animated.ScrollView ref={scroller} horizontal pagingEnabled bounces={false} scrollEnabled={swipeEnabled && width > 0}
      showsHorizontalScrollIndicator={false} scrollsToTop={false} contentInsetAdjustmentBehavior="never" automaticallyAdjustContentInsets={false}
      keyboardDismissMode="on-drag" keyboardShouldPersistTaps="always" scrollEventThrottle={16}
      onScroll={Animated.event([{ nativeEvent: { contentOffset: { x } } }], { useNativeDriver: true })}
      onScrollBeginDrag={onBegin} onMomentumScrollEnd={onEnd}
      style={{ flex: 1 }} contentContainerStyle={{ width: width ? width * children.length : '100%' }}>
      {children.map((page, i) => <View key={routes[i].key} style={{ width: width || (i === index ? '100%' : 0) }}>{page}</View>)}
    </Animated.ScrollView>
  );
}
