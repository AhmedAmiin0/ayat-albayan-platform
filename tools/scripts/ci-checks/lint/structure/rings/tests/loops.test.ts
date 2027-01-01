import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loopsIn } from '../loops.ts';

const graph = (edges: Record<string, string>): Map<string, Set<string>> =>
  new Map(Object.entries(edges).map(([from, to]) => [from, new Set(to)]));

test('a loop holds every node that reaches itself, and no tail into or out of it', () => {
  assert.deepEqual(loopsIn(graph({ t: 'a', a: 'b', b: 'c', c: 'ad', d: '' })), [['a', 'b', 'c']]);
});

test('two loops that share a node are one', () => {
  assert.deepEqual(loopsIn(graph({ a: 'b', b: 'ac', c: 'b' })), [['a', 'b', 'c']]);
});

test('a one-way bridge keeps two loops apart', () => {
  assert.deepEqual(loopsIn(graph({ a: 'b', b: 'ac', c: 'd', d: 'c' })), [
    ['a', 'b'],
    ['c', 'd'],
  ]);
});

test('a node that names itself, or a node outside the graph, makes no loop', () => {
  assert.deepEqual(loopsIn(graph({ a: 'az' })), []);
});

test('an edge to a node that is already done pulls nothing into the loop', () => {
  assert.deepEqual(loopsIn(graph({ a: '', b: 'ac', c: 'b' })), [['b', 'c']]);
});
