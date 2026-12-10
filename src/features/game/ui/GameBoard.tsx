import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  GestureResponderEvent,
  LayoutChangeEvent,
  PanResponder,
  PanResponderGestureState,
  Platform,
  StyleSheet,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import {
  AppleCellData,
  BoardLayout,
  OrientationMode,
  SelectionRect,
  getDisplayPosition,
  getSelectedCellIds,
} from '../../../domain/fruitBox';
import { AppleCell } from './AppleCell';

interface GameBoardProps {
  cells: AppleCellData[];
  cols: number;
  rows: number;
  orientation?: OrientationMode;
  lightColors: boolean;
  hapticsEnabled: boolean;
  disabled: boolean;
  rotated90?: boolean;
  onCommitSelection: (selectedIds: string[]) => boolean;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export const GameBoard: React.FC<GameBoardProps> = ({
  cells,
  cols,
  rows,
  orientation = 'landscape',
  lightColors,
  hapticsEnabled,
  disabled,
  rotated90 = false,
  onCommitSelection,
}) => {
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const containerRef = useRef<React.ComponentRef<typeof View>>(null);
  const originRef = useRef({ x: 0, y: 0, right: 0 });

  const rectLeft = useRef(new Animated.Value(0)).current;
  const rectTop = useRef(new Animated.Value(0)).current;
  const rectWidth = useRef(new Animated.Value(0)).current;
  const rectHeight = useRef(new Animated.Value(0)).current;
  const rectOpacity = useRef(new Animated.Value(0)).current;

  const activeRectRef = useRef<SelectionRect | null>(null);
  const activeTouchIdRef = useRef<string | number | null>(null);
  const prevSelectedKeyRef = useRef('');
  const rafIdRef = useRef<number | null>(null);
  const pendingRectRef = useRef<SelectionRect | null>(null);

  const layout: BoardLayout = useMemo(() => {
    if (containerSize.width === 0 || containerSize.height === 0) {
      return { cellSize: 0, offsetX: 0, offsetY: 0 };
    }
    const cellSize = Math.floor(
      Math.min(containerSize.width / cols, containerSize.height / rows)
    );
    const boardWidth = cellSize * cols;
    const boardHeight = cellSize * rows;
    return {
      cellSize,
      offsetX: Math.floor((containerSize.width - boardWidth) / 2),
      offsetY: Math.floor((containerSize.height - boardHeight) / 2),
    };
  }, [containerSize, cols, rows]);

  const stateRef = useRef({
    cells,
    cols,
    rows,
    orientation,
    layout,
    disabled,
    rotated90,
    hapticsEnabled,
    onCommitSelection,
  });
  stateRef.current = {
    cells,
    cols,
    rows,
    orientation,
    layout,
    disabled,
    rotated90,
    hapticsEnabled,
    onCommitSelection,
  };

  const measureOrigin = useCallback(() => {
    const node = containerRef.current as unknown as {
      getBoundingClientRect?: () => { left: number; top: number; right: number };
      measureInWindow?: (cb: (x: number, y: number) => void) => void;
    } | null;

    if (!node) return;
    if (Platform.OS === 'web' && typeof node.getBoundingClientRect === 'function') {
      const rect = node.getBoundingClientRect();
      if (Number.isFinite(rect.left) && Number.isFinite(rect.top)) {
        originRef.current = { x: rect.left, y: rect.top, right: rect.right };
        return;
      }
    }
    node.measureInWindow?.((x, y) => {
      if (Number.isFinite(x) && Number.isFinite(y)) {
        originRef.current = { x, y, right: x };
      }
    });
  }, []);

  const handleLayout = useCallback(
    (e: LayoutChangeEvent) => {
      const { width, height } = e.nativeEvent.layout;
      setContainerSize((prev) =>
        prev.width === width && prev.height === height ? prev : { width, height }
      );
      measureOrigin();
    },
    [measureOrigin]
  );

  const getClampedLocalPoint = useCallback(
    (evt: GestureResponderEvent, gestureState: PanResponderGestureState) => {
      const touch =
        evt.nativeEvent.touches?.[0] ?? evt.nativeEvent.changedTouches?.[0];
      const pageX =
        touch?.pageX ??
        evt.nativeEvent.pageX ??
        (gestureState.moveX !== 0 ? gestureState.moveX : gestureState.x0);
      const pageY =
        touch?.pageY ??
        evt.nativeEvent.pageY ??
        (gestureState.moveY !== 0 ? gestureState.moveY : gestureState.y0);

      const rawX = stateRef.current.rotated90
        ? pageY - originRef.current.y
        : pageX - originRef.current.x;
      const rawY = stateRef.current.rotated90
        ? originRef.current.right - pageX
        : pageY - originRef.current.y;

      const { layout: curLayout, cols: c, rows: r } = stateRef.current;
      if (curLayout.cellSize <= 0) {
        return { x: rawX, y: rawY };
      }

      const minX = curLayout.offsetX;
      const maxX = curLayout.offsetX + c * curLayout.cellSize;
      const minY = curLayout.offsetY;
      const maxY = curLayout.offsetY + r * curLayout.cellSize;

      return {
        x: clamp(rawX, minX, maxX),
        y: clamp(rawY, minY, maxY),
      };
    },
    []
  );

  const flushSelection = useCallback(
    (rect: SelectionRect) => {
      activeRectRef.current = rect;
      rectLeft.setValue(Math.min(rect.startX, rect.endX));
      rectTop.setValue(Math.min(rect.startY, rect.endY));
      rectWidth.setValue(Math.abs(rect.endX - rect.startX));
      rectHeight.setValue(Math.abs(rect.endY - rect.startY));

      const ids = getSelectedCellIds(
        stateRef.current.cells,
        rect,
        stateRef.current.layout,
        stateRef.current.orientation
      );
      const key = ids.join(',');
      if (key !== prevSelectedKeyRef.current) {
        prevSelectedKeyRef.current = key;
        setSelectedIds(ids);
      }
    },
    [rectHeight, rectLeft, rectTop, rectWidth]
  );

  const scheduleSelection = useCallback(
    (rect: SelectionRect) => {
      activeRectRef.current = rect;
      pendingRectRef.current = rect;
      if (rafIdRef.current !== null) return;
      rafIdRef.current = requestAnimationFrame(() => {
        rafIdRef.current = null;
        const next = pendingRectRef.current;
        if (next) {
          pendingRectRef.current = null;
          flushSelection(next);
        }
      });
    },
    [flushSelection]
  );

  const clearSelection = useCallback(() => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    pendingRectRef.current = null;
    activeRectRef.current = null;
    activeTouchIdRef.current = null;
    rectOpacity.setValue(0);
    if (prevSelectedKeyRef.current !== '') {
      prevSelectedKeyRef.current = '';
      setSelectedIds([]);
    }
  }, [rectOpacity]);

  useEffect(() => {
    return () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (disabled || layout.cellSize <= 0) {
      clearSelection();
    }
  }, [disabled, cols, rows, layout.cellSize, clearSelection]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !stateRef.current.disabled,
        onMoveShouldSetPanResponder: () => !stateRef.current.disabled,
        onPanResponderTerminationRequest: () => false,
        onShouldBlockNativeResponder: () => true,
        onPanResponderGrant: (evt, gestureState) => {
          if (stateRef.current.disabled) return;
          measureOrigin();
          const touchId = evt.nativeEvent.identifier ?? 'mouse';
          activeTouchIdRef.current = touchId;
          const pt = getClampedLocalPoint(evt, gestureState);
          rectOpacity.setValue(1);
          flushSelection({
            startX: pt.x,
            startY: pt.y,
            endX: pt.x,
            endY: pt.y,
          });
        },
        onPanResponderMove: (evt, gestureState) => {
          if (stateRef.current.disabled || !activeRectRef.current) return;
          const touchId = evt.nativeEvent.identifier ?? 'mouse';
          if (activeTouchIdRef.current !== null && touchId !== activeTouchIdRef.current) {
            return;
          }
          const pt = getClampedLocalPoint(evt, gestureState);
          scheduleSelection({
            ...activeRectRef.current,
            endX: pt.x,
            endY: pt.y,
          });
        },
        onPanResponderRelease: (evt, gestureState) => {
          if (rafIdRef.current !== null) {
            cancelAnimationFrame(rafIdRef.current);
            rafIdRef.current = null;
          }
          pendingRectRef.current = null;
          const currentRect = activeRectRef.current;
          if (currentRect && !stateRef.current.disabled) {
            const pt = getClampedLocalPoint(evt, gestureState);
            const finalRect: SelectionRect = {
              ...currentRect,
              endX: pt.x,
              endY: pt.y,
            };
            const finalIds = getSelectedCellIds(
              stateRef.current.cells,
              finalRect,
              stateRef.current.layout
            );
            if (finalIds.length > 0) {
              const cleared = stateRef.current.onCommitSelection(finalIds);
              if (cleared && stateRef.current.hapticsEnabled) {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }
            }
          }
          clearSelection();
        },
        onPanResponderTerminate: () => {
          clearSelection();
        },
      }),
    [clearSelection, flushSelection, getClampedLocalPoint, measureOrigin, rectOpacity, scheduleSelection]
  );

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const webContainerStyle =
    Platform.OS === 'web'
      ? ({
          userSelect: 'none',
          touchAction: 'none',
          cursor: 'crosshair',
        } as unknown as object)
      : undefined;

  return (
    <View
      ref={containerRef}
      style={[styles.container, webContainerStyle]}
      onLayout={handleLayout}
      {...panResponder.panHandlers}
    >
      {layout.cellSize > 0 && (
        <View
          pointerEvents="none"
          style={[
            styles.grid,
            {
              left: layout.offsetX,
              top: layout.offsetY,
              width: layout.cellSize * cols,
              height: layout.cellSize * rows,
            },
          ]}
        >
          {cells.map((cell) => {
            const pos = getDisplayPosition(cell, orientation);
            return (
              <View
                key={cell.id}
                style={{
                  position: 'absolute',
                  left: pos.col * layout.cellSize,
                  top: pos.row * layout.cellSize,
                }}
              >
                <AppleCell
                  value={cell.value}
                  size={layout.cellSize}
                  cleared={cell.cleared}
                  selected={selectedSet.has(cell.id)}
                  lightColors={lightColors}
                />
              </View>
            );
          })}
        </View>
      )}

      <Animated.View
        pointerEvents="none"
        style={[
          styles.selectionBox,
          Platform.OS === 'web'
            ? ({ willChange: 'transform, width, height' } as unknown as object)
            : undefined,
          {
            left: 0,
            top: 0,
            transform: [{ translateX: rectLeft }, { translateY: rectTop }],
            width: rectWidth,
            height: rectHeight,
            opacity: rectOpacity,
          },
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    position: 'relative',
    overflow: 'hidden',
  },
  grid: {
    position: 'absolute',
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  selectionBox: {
    position: 'absolute',
    borderWidth: 3,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 235, 59, 0.16)',
    borderColor: '#FFEB3B',
  },
});
