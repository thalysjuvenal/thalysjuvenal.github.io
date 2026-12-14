import assert from 'node:assert/strict';
import { test } from 'node:test';
import { esc, rich } from '../src/html.mjs';

test('esc escapes HTML special characters', () => {
  assert.equal(esc(`A & B <i> "x" 'y'`), 'A &amp; B &lt;i&gt; &quot;x&quot; &#39;y&#39;');
});

test('rich turns **x** into strong and escapes the rest', () => {
  assert.equal(rich('**R&D** <b>'), '<strong>R&amp;D</strong> &lt;b&gt;');
});

test('rich leaves a lone ** untouched', () => {
  assert.equal(rich('2 ** 3'), '2 ** 3');
});
