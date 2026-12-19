// Stand-ins for @expo/ui in jest (jest.shared.cjs mocks the modules with these).
const { createElement, useImperativeHandle, useState, useSyncExternalStore } = require('react');
const RN = require('react-native');

// The BottomSheet shows its children only while presented (the lesson room's participants; the
// family app's children sheet).
const BottomSheet = ({ isPresented, children, ...props }) =>
  isPresented
    ? createElement(RN.View, { testID: 'native-bottom-sheet', ...props }, children)
    : null;

const Host = ({ children, ...props }) => createElement(RN.View, props, children);

// `rnHostView` marks the one view that hands touches to React Native inside a native window.
const RNHostView = ({ children, ...props }) =>
  createElement(RN.View, { ...props, rnHostView: true }, children);

// Compose's modal sheet as a plain view carrying its props. `hide()` is its slide-out: the promise
// settles when a test fires `hidden` on the view, as the native one does once the motion ends.
const ModalBottomSheet = ({ ref, children, ...props }) => {
  const [slide] = useState({ settle: () => undefined });
  useImperativeHandle(ref, () => ({ hide: () => new Promise((done) => (slide.settle = done)) }));
  const view = { ...props, compose: true, testID: 'compose-sheet', onHidden: () => slide.settle() };
  return createElement(RN.View, view, children);
};

// The observable native text: one object for the field's life, as the native one is. Only the
// stand-in input re-renders on a write, as only the native view redraws; React never sees it.
const nativeState = (initial) => {
  const listeners = new Set();
  const state = {
    value: initial,
    get: () => state.value,
    set: (next) => {
      state.value = next;
      listeners.forEach((listener) => listener());
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
  return state;
};
const useNativeState = (initial) => useState(() => nativeState(initial))[0];
const noState = { get: () => undefined, subscribe: () => () => undefined };
const useShown = (value) => {
  const state = value ?? noState;
  return useSyncExternalStore(state.subscribe, state.get);
};

const modifier = ($type) => (params) => ({ $type, params });
const swiftUiModifiers = {
  __esModule: true,
  accessibilityLabel: modifier('accessibilityLabel'),
  accessibilityHint: modifier('accessibilityHint'),
  accessibilityHidden: modifier('accessibilityHidden'),
  foregroundStyle: modifier('foregroundStyle'),
  glassEffect: modifier('glassEffect'),
  frame: modifier('frame'),
  lineLimit: modifier('lineLimit'),
  scrollIndicators: modifier('scrollIndicators'),
};
// SwiftUI's shapes as plain views carrying their modifiers.
const swiftUi = { __esModule: true, Capsule: (props) => createElement(RN.View, props) };
const composeModifiers = {
  __esModule: true,
  semantics: modifier('semantics'),
  defaultMinSize: modifier('defaultMinSize'),
  fillMaxWidth: modifier('fillMaxWidth'),
  testID: modifier('testID'),
};

const paramOf = (modifiers, $type) => modifiers?.find((m) => m.$type === $type)?.params;

// The universal TextInput as React Native's: its iOS accessibility modifiers become the label and
// hint a test queries by, and the observable value its display value. Typing writes that value,
// as the native field does, before the callback. `expoUi` marks it.
const TextInput = ({ value, modifiers, onChangeText, onFocus, onBlur, ...props }) => {
  const shown = useShown(value);
  return createElement(RN.TextInput, {
    ...props,
    onChangeText: (text) => {
      value?.set(text);
      onChangeText?.(text);
    },
    expoUi: true,
    modifiers,
    value: shown,
    accessibilityLabel: paramOf(modifiers, 'accessibilityLabel'),
    accessibilityHint: paramOf(modifiers, 'accessibilityHint'),
    onFocus: () => onFocus?.(),
    onBlur: () => onBlur?.(),
    onSubmitEditing: () => props.onSubmitEditing?.(value?.get() ?? ''),
  });
};

// Compose's Switch as React Native's: its semantics description becomes the label a test queries
// by, `enabled` the disabled flag and a flip calls onCheckedChange. `compose` marks it.
const ComposeSwitch = ({ value, enabled = true, onCheckedChange, colors, modifiers }) =>
  createElement(RN.Switch, {
    compose: true,
    value,
    colors,
    disabled: !enabled,
    accessibilityLabel: paramOf(modifiers, 'semantics')?.contentDescription,
    onValueChange: (next) => onCheckedChange?.(next),
  });

// Compose's Checkbox as a plain view carrying its props; its testID modifier becomes the test id.
const ComposeCheckbox = ({ modifiers, ...props }) =>
  createElement(RN.View, { ...props, compose: true, testID: paramOf(modifiers, 'testID') });

// Compose's single-choice segmented row as the radio group TalkBack reads (Material 3 gives the
// row a selectable group and each segment the radio role): its semantics description names the
// group, a segment's testID modifier is its test id and a press calls onClick.
const SegmentRow = ({ modifiers, children }) =>
  createElement(RN.View, {
    compose: true,
    modifiers,
    accessibilityRole: 'radiogroup',
    accessibilityLabel: paramOf(modifiers, 'semantics')?.contentDescription,
    children,
  });
const SegmentedButton = ({ selected, enabled = true, onClick, colors, modifiers, children }) =>
  createElement(RN.Pressable, {
    compose: true,
    colors,
    accessibilityRole: 'radio',
    accessibilityState: { checked: selected, disabled: !enabled },
    disabled: !enabled,
    testID: paramOf(modifiers, 'testID'),
    onPress: () => onClick?.(),
    children,
  });
SegmentedButton.Label = ({ children }) => children;
const ComposeText = ({ children, color, style }) =>
  createElement(RN.Text, { compose: true, color, composeStyle: style }, children);

module.exports = {
  universal: { __esModule: true, BottomSheet, Host, RNHostView, TextInput, useNativeState },
  swiftUi,
  swiftUiModifiers,
  composeModifiers,
  jetpackCompose: {
    __esModule: true,
    Checkbox: ComposeCheckbox,
    Host,
    ModalBottomSheet,
    RNHostView,
    SegmentedButton,
    SingleChoiceSegmentedButtonRow: SegmentRow,
    Switch: ComposeSwitch,
    Text: ComposeText,
  },
};
