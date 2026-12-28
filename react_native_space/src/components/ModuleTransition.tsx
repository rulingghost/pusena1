import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing } from 'react-native';

/** Smooth spring + fade transition when switching home modules. */
export function ModuleTransition({
  activeKey,
  children,
  backgroundColor,
}: {
  activeKey: string;
  children: React.ReactNode;
  backgroundColor?: string;
}) {
  const opacity = useRef(new Animated.Value(1)).current;
  const translateY = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(1)).current;
  const prevKey = useRef(activeKey);
  const childrenRef = useRef(children);
  childrenRef.current = children;
  const [display, setDisplay] = useState(children);

  useEffect(() => {
    if (prevKey.current === activeKey) {
      setDisplay(children);
    }
  }, [children, activeKey]);

  useEffect(() => {
    if (prevKey.current === activeKey) return;
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 0,
        duration: 140,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 10,
        duration: 140,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 0.975,
        duration: 140,
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (!finished) return;
      prevKey.current = activeKey;
      setDisplay(childrenRef.current);
      translateY.setValue(14);
      scale.setValue(0.97);
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 280,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(translateY, {
          toValue: 0,
          tension: 70,
          friction: 11,
          useNativeDriver: true,
        }),
        Animated.spring(scale, {
          toValue: 1,
          tension: 74,
          friction: 11,
          useNativeDriver: true,
        }),
      ]).start();
    });
  }, [activeKey, opacity, scale, translateY]);

  return (
    <Animated.View
      style={{
        opacity,
        transform: [{ translateY }, { scale }],
        backgroundColor,
      }}
    >
      {display}
    </Animated.View>
  );
}
