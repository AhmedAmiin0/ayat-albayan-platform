import type { AyahKey, MarkKind, WordKey } from '@ab/shared';
import { ayahOfWord, type MushafMessage } from '@ab/shared/mushaf';
import type { StoreApi } from 'zustand/vanilla';
import { clampPage, dropPointer, isLeader, reduce, viewPage } from '../model';
import type { MushafSender, MushafState } from '../model';
import { browseTo, rejoin } from './mushaf-local';
import { pageState } from './mushaf-saved';
import type { MushafSaved, MushafSink, MushafStore } from './mushaf-store.types';

interface Core {
  me: MushafSender;
  state: StoreApi<MushafState>;
  act: (msg: MushafMessage) => void;
}

const isClear = (msg: MushafMessage): boolean =>
  msg.t === 'unmark' || (msg.t === 'shade' && !msg.on);

/**
 * A leader's clear goes out even when its own page has nothing to clear: a student may still
 * show a mark the leader's page lost (a reload, a missed message).
 */
const clearsForAll = (me: MushafSender, msg: MushafMessage): boolean =>
  isLeader(me.role) && isClear(msg);

function wire(me: MushafSender, state: StoreApi<MushafState>, sinks: Set<MushafSink>): Core {
  // Own actions pass the same permission check as a receiver's, so what is refused here would
  // be dropped by every receiver too: it is neither applied nor sent.
  const act = (msg: MushafMessage) => {
    const before = state.getState();
    const after = reduce(before, { msg, from: me });
    if (after === before && !clearsForAll(me, msg)) return;
    state.setState(after);
    sinks.forEach((sink) => sink(msg));
  };
  return { me, state, act };
}

function pageActions({ me, state, act }: Core) {
  const local = (change: (s: MushafState) => MushafState) => state.setState(change);
  const browse = (page: number) => local((s) => browseTo(s, clampPage(page)));
  const turnShared = (page: number) => act({ t: 'goto', p: clampPage(page) });
  const goto = isLeader(me.role) ? turnShared : browse;
  return {
    open: (page?: number) => act({ t: 'open', on: true, p: page ?? state.getState().page }),
    close: () => act({ t: 'open', on: false, p: state.getState().page }),
    goto,
    next: () => goto(viewPage(state.getState()) + 1),
    prev: () => goto(viewPage(state.getState()) - 1),
    browse,
    rejoinTeacher: () => local(rejoin),
  };
}

function teachingActions({ act }: Core) {
  return {
    setFollow: (on: boolean) => act({ t: 'follow', on }),
    setStudentPerm: (on: boolean) => act({ t: 'perm', student: on }),
    mark: (w: WordKey, k: MarkKind) => act({ t: 'mark', w, k }),
    unmark: (w: WordKey) => act({ t: 'unmark', w }),
    erase: (w: WordKey) => {
      act({ t: 'unmark', w });
      act({ t: 'shade', a: ayahOfWord(w), on: false });
    },
    shade: (a: AyahKey, on: boolean) => act({ t: 'shade', a, on }),
    point: (w: WordKey | null) => act({ t: 'point', w }),
  };
}

const listenIn = <L>(listeners: Set<L>, listener: L): (() => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

const sharesPage = (msg: MushafMessage, from: MushafSender): boolean =>
  msg.t === 'open' && msg.on && isLeader(from.role);

/**
 * One store per room instance and viewer; `page` is where a leader starts, `saved` keeps a
 * leader's page across a reload.
 */
export function createMushafStore(me: MushafSender, page = 1, saved?: MushafSaved): MushafStore {
  const kept = pageState(me, page, saved);
  const { state } = kept;
  const sinks = new Set<MushafSink>();
  const shared = new Set<() => void>();
  const core = wire(me, state, sinks);
  return {
    me,
    state,
    ...pageActions(core),
    ...teachingActions(core),
    receive: (msg, from) => {
      state.setState((s) => reduce(s, { msg, from }));
      if (sharesPage(msg, from)) shared.forEach((tell) => tell());
    },
    onShared: (listener) => listenIn(shared, listener),
    forget: (identity) => state.setState((s) => dropPointer(s, identity)),
    whenReady: (run) => kept.whenReady(run),
    forgetSaved: () => kept.forget(),
    onSend: (sink) => listenIn(sinks, sink),
  };
}
