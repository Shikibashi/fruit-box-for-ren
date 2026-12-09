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
  SelectionRect,
  evaluateSelection,
  getSelectedCellIds,
} from '../../../domain/fruitBox';
import { AppleCell } from './AppleCell';

interface GameBoardProps {
  cells: AppleCellData[];
  cols: number;
  rows: number;
  lightColors: boolean;
  hapticsEnabled: boolean;
  disabled: boolean;
  onCommitSelection: (selectedIds: string[]) => boolean;
}

export const GameBoard: React.FC<GameBoardProps> = ({
  cells,
  cols,
  rows,
  lightColors,
  hapticsEnabled,
  disabled,
  onCommitSelection,
}) => {
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const containerRef = useRef<React.ComponentRef<typeof View>>(null);
  const originRef = useRef({ x: 0, y: 0 });

  const rectLeft = useRef(new Animated.Value(0)).current;
  const rectTop = useRef(new Animated.Value(0)).current;
  const rectWidth = useRef(new Animated.Value(0)).current;
  const rectHeight = useRef(new Animated.Value(0)).current;
  const rectOpacity = useRef(new Animated.Value(0)).current;

  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const prevSelectedKeyRef = useRef('');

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
    layout,
    disabled,
    hapticsEnabled,
    onCommitSelection,
    selectedIds,
  });
  stateRef.current = {
    cells,
    layout,
    disabled,
    hapticsEnabled,
    onCommitSelection,
    selectedIds,
  };

  const measureOrigin = useCallback(() => {
    const node = containerRef.current as unknown as {
      getBoundingClientRect?: () => { left: number; top: number };
      measureInWindow?: (cb: (x: number, y: number) => void) => void;
    } | null;

    if (!node) return;
    if (Platform.OS === 'web' && typeof node.getBoundingClientRect === 'function') {
      const rect = node.getBoundingClientRect();
      if (Number.isFinite(rect.left) && Number.isFinite(rect.top)) {
        originRef.current = { x: rect.left, y: rect.top };
        return;
      }
    }
    node.measureInWindow?.((x, y) => {
      if (Number.isFinite(x) && Number.isFinite(y)) {
        originRef.current = { x, y };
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

  const getLocalPoint = useCallback(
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
      return {
        x: pageX - originRef.current.x,
        y: pageY - originRef.current.y,
      };
    },
    []
  );

  const updateSelection = useCallback(
    (rect: SelectionRect) => {
      rectLeft.setValue(Math.min(rect.startX, rect.endX));
      rectTop.setValue(Math.min(rect.startY, rect.endY));
      rectWidth.setValue(Math.abs(rect.endX - rect.startX));
      rectHeight.setValue(Math.abs(rect.endY - rect.startY));

      const ids = getSelectedCellIds(
        stateRef.current.cells,
        rect,
        stateRef.current.layout
      );
      const key = ids.join(',');
      if (key !== prevSelectedKeyRef.current) {
        prevSelectedKeyRef.current = key;
        setSelectedIds(ids);
      }
    },
    [rectHeight, rectLeft, rectTop, rectWidth]
  );

  const clearSelection = useCallback(() => {
    dragStartRef.current = null;
    rectOpacity.setValue(0);
    if (prevSelectedKeyRef.current !== '') {
      prevSelectedKeyRef.current = '';
      setSelectedIds([]);
    }
  }, [rectOpacity]);

  useEffect(() => {
    if (disabled) {
      clearSelection();
    }
  }, [disabled, clearSelection]);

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
          const pt = getLocalPoint(evt, gestureState);
          dragStartRef.current = pt;
          rectOpacity.setValue(1);
          updateSelection({
            startX: pt.x,
            startY: pt.y,
            endX: pt.x,
            endY: pt.y,
          });
        },
        onPanResponderMove: (evt, gestureState) => {
          if (stateRef.current.disabled || !dragStartRef.current) return;
          const pt = getLocalPoint(evt, gestureState);
          updateSelection({
            startX: dragStartRef.current.x,
            startY: dragStartRef.current.y,
            endX: pt.x,
            endY: pt.y,
          });
        },
        onPanResponderRelease: () => {
          const ids = stateRef.current.selectedIds;
          if (ids.length > 0 && !stateRef.current.disabled) {
            const cleared = stateRef.current.onCommitSelection(ids);
            if (cleared && stateRef.current.hapticsEnabled) {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }
          }
          clearSelection();
        },
        onPanResponderTerminate: () => {
          clearSelection();
        },
      }),
    [clearSelection, getLocalPoint, measureOrigin, rectOpacity, updateSelection]
  );

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const isSumTen = useMemo(
    () => evaluateSelection(cells, selectedIds).isValid,
    [cells, selectedIds]
  );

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
          {cells.map((cell) => (
            <AppleCell
              key={cell.id}
              value={cell.value}
              size={layout.cellSize}
              cleared={cell.cleared}
              selected={selectedSet.has(cell.id)}
              lightColors={lightColors}
            />
          ))}
        </View>
      )}

      <Animated.View
        pointerEvents="none"
        style={[
          styles.selectionBox,
          isSumTen ? styles.selectionBoxValid : styles.selectionBoxActive,
          {
            left: rectLeft,
            top: rectTop,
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
  },
  selectionBoxActive: {
    backgroundColor: 'rgba(255, 235, 59, 0.16)',
    borderColor: '#FFEB3B',
  },
  selectionBoxValid: {
    backgroundColor: 'rgba(0, 200, 83, 0.22)',
    borderColor: '#00C853',
  },
});
