const assert = require('node:assert/strict');
const { test } = require('node:test');
const { mountTable } = require('./helpers/table-fixture.cjs');

test('X answers are highlighted after saving and lose the anomaly when corrected', async t => {
  const f = await mountTable(t, { competition: true });
  await f.click(f.cell('r01'));
  await f.key('x');
  assert.equal(f.cell('r01').textContent, 'X');
  assert.match(f.cell('r01').className, /\banomalous\b/);
  assert.match(f.cell('r01').title, /risposta in bianco inserire «-»/);
  await f.click(f.cell('r01'));
  await f.key('a');
  assert.doesNotMatch(f.cell('r01').className, /\banomalous\b/);
});

test('answer edits recalculate the score on the server without waiting for autosave', async t => {
  const f = await mountTable(t, { competition: true });
  assert.equal(f.cell('score').textContent, '80');
  await f.click(f.cell('r01'));
  await f.key('b');
  assert.equal(f.patches.length, 1);
  assert.equal(f.cell('score').textContent, '75');
  await f.key('Delete');
  assert.equal(f.patches.length, 2);
  assert.equal(f.cell('score').textContent, '');
  await f.key('b');
  assert.equal(f.cell('score').textContent, '75');
});

test('pending answer edits hide stale scores and are saved after an in-flight response', async t => {
  const f = await mountTable(t, { competition: true, deferPatches: true });
  await f.click(f.cell('r01'));
  await f.key('b');
  assert.equal(f.patches.length, 1);
  assert.equal(f.cell('score').textContent, '');
  await f.key('a');
  assert.equal(f.patches.length, 1);
  await f.resolvePatch();
  assert.equal(f.patches.length, 2);
  assert.equal(f.cell('score').textContent, '');
  await f.resolvePatch();
  assert.equal(f.cell('score').textContent, '70');
});

test('rapid answers survive a cache update before the pending save is acknowledged', async t => {
  const f = await mountTable(t, { competition: true, deferPatches: true });
  await f.click(f.cell('r01'));
  await f.key('b');
  await f.key('c');
  await f.key('d');
  assert.equal(f.patches.length, 1);
  assert.equal(f.cell('r02').textContent, 'C');
  assert.equal(f.cell('r03').textContent, 'D');

  await f.receiveSavedRows();
  assert.equal(f.cell('r02').textContent, 'C');
  assert.equal(f.cell('r03').textContent, 'D');
  assertElement(f.focusCell(), f.cell('r04'));
  await f.resolvePatch();
  assert.equal(f.patches.length, 2);
  assert.equal(f.patches[1].data.r02, 'C');
  assert.equal(f.patches[1].data.r03, 'D');
  await f.resolvePatch();
  await f.receiveSavedRows();
  assert.equal(f.cell('r01').textContent, 'B');
  assert.equal(f.cell('r02').textContent, 'C');
  assert.equal(f.cell('r03').textContent, 'D');
});

test('score calculation ignores missing identity fields and clears stale scores for invalid answers', async t => {
  const f = await mountTable(t, { competition: true });
  const answers = Object.fromEntries(Array.from({ length: 16 }, (_, i) => [`r${String(i + 1).padStart(2, '0')}`, i === 1 ? 'B' : 'A']));
  const data = { ...answers, variante: '211', score: '999', name: '', surname: '', birthDate: '' };
  const valid = f.schema.computeDerivedData(data, f.context);
  assert.equal(valid.data.score, '80');
  assert.ok(valid.error); // A score does not imply that the whole row is valid.
  for (const patch of [{ r01: '' }, { r01: '?' }, { variante: '' }, { variante: '999' }]) {
    const result = f.schema.computeDerivedData({ ...data, ...patch }, f.context);
    assert.equal(result.data.score, '');
    assert.ok(result.error);
  }
  const zero = f.schema.computeDerivedData({ ...data, ...Object.fromEntries(Object.keys(answers).map(key => [key, 'X'])) }, f.context);
  assert.equal(zero.data.score, '0');
  const absent = f.schema.computeDerivedData(data, { ...f.context, absent: () => true });
  assert.equal(absent.data.score, '');
});

test('changing the variant hides the score and recalculates after confirmation', async t => {
  const f = await mountTable(t, { competition: true, deferPatches: true });
  await f.click(f.cell('variante'));
  await f.key('F2');
  await f.change('999');
  assert.equal(f.cell('score').textContent, '');
  assert.equal(f.patches.length, 0);
  await f.key('Escape');
  assert.equal(f.patches.length, 1);
  await f.resolvePatch();
  assert.equal(f.cell('score').textContent, '');
});

// DOM nodes carry large cyclic React/jsdom graphs. Compare identity without
// asking assert to format those graphs when a focus regression is detected.
function assertElement(actual, expected) {
  const describe = element => element ? `${element.tagName}.${element.className}` : 'null';
  assert.ok(actual === expected, `Expected ${describe(expected)}, got ${describe(actual)}`);
}

test('typing from navigation replaces the old text and focuses the editor after the first character', async t => {
  const f = await mountTable(t);
  await f.click(f.cell('name'));
  assertElement(f.active(), f.cell('name'));
  assertElement(f.input(), null);
  const event = await f.key('m');
  assert.equal(event.defaultPrevented, true);
  assert.equal(f.input().value, 'm');
  assertElement(f.active(), f.input());
  assert.equal(f.input().selectionStart, 1);
  assert.equal(f.input().selectionEnd, 1);
  await f.change('ma');
  assert.equal(f.input().value, 'ma');
});

for (const key of ['F2', 'Enter']) {
  test(`${key} opens the existing value and selects it`, async t => {
    const f = await mountTable(t);
    await f.click(f.cell('name'));
    await f.key(key);
    assert.equal(f.input().value, 'Name0');
    assertElement(f.active(), f.input());
    assert.equal(f.input().selectionStart, 0);
    assert.equal(f.input().selectionEnd, 5);
  });
}

test('clicking the active cell opens its editor without losing its value', async t => {
  const f = await mountTable(t);
  await f.click(f.cell('name'));
  await f.click(f.cell('name'));
  assert.equal(f.input().value, 'Name0');
  assertElement(f.active(), f.input());
});

test('keyboard shortcuts do not start text editing', async t => {
  const f = await mountTable(t);
  await f.click(f.cell('name'));
  for (const options of [{ ctrlKey: true }, { metaKey: true }, { altKey: true }]) {
    await f.key('a', options);
    assertElement(f.input(), null);
    assertElement(f.focusCell(), f.cell('name'));
  }
});

for (const key of ['Delete', 'Backspace']) {
  test(`${key} clears a cell in navigation without opening its editor`, async t => {
    const f = await mountTable(t);
    await f.click(f.cell('name'));
    await f.key(key);
    assert.equal(f.cell('name').textContent, '');
    assertElement(f.input(), null);
    assertElement(f.focusCell(), f.cell('name'));
  });
}

test('Tab and Shift+Tab move between editable columns', async t => {
  const f = await mountTable(t);
  await f.click(f.cell('name'));
  await f.key('Tab');
  assertElement(f.active(), f.cell('surname'));
  await f.key('Tab', { shiftKey: true });
  assertElement(f.active(), f.cell('name'));
  await f.click(f.cell('r01'));
  await f.key('Tab');
  assertElement(f.active(), f.cell('r02')); // hidden/read-only fields are skipped
});

test('left/right arrows stay in the text except at its boundaries', async t => {
  const f = await mountTable(t);
  await f.click(f.cell('surname'));
  await f.key('F2');
  f.input().setSelectionRange(2, 2);
  assert.equal((await f.key('ArrowLeft')).defaultPrevented, false);
  assertElement(f.focusCell(), f.cell('surname'));
  f.input().setSelectionRange(0, 0);
  assert.equal((await f.key('ArrowLeft')).defaultPrevented, true);
  assertElement(f.focusCell(), f.cell('name'));
  f.input().setSelectionRange(f.input().value.length, f.input().value.length);
  await f.key('ArrowRight');
  assertElement(f.focusCell(), f.cell('surname'));
});

test('Enter saves edited text and moves to the next row', async t => {
  const f = await mountTable(t);
  await f.click(f.cell('name'));
  await f.key('F2');
  await f.change('Updated');
  await f.key('Enter');
  assert.equal(f.patches.length, 1);
  assert.equal(f.patches[0].data.name, 'Updated');
  assertElement(f.focusCell(), f.cell('name', 1));
});

test('up/down navigation changes row and saves pending edits', async t => {
  const f = await mountTable(t);
  await f.click(f.cell('name'));
  await f.key('F2');
  await f.change('Updated');
  await f.key('ArrowDown');
  assert.equal(f.patches[0].data.name, 'Updated');
  assertElement(f.active(), f.cell('name', 1));
  await f.key('ArrowUp');
  assertElement(f.active(), f.cell('name'));
});

test('Escape preserves edited text, saves the row and returns to navigation', async t => {
  const f = await mountTable(t);
  await f.click(f.cell('name'));
  await f.key('F2');
  await f.change('Updated');
  await f.key('Escape');
  assert.equal(f.patches.length, 1);
  assert.equal(f.patches[0].data.name, 'Updated');
  assert.equal(f.cell('name').textContent, 'Updated');
  assertElement(f.input(), null);
  assertElement(f.active(), f.cell('name'));
});

test('clicking another row saves the pending value and moves focus', async t => {
  const f = await mountTable(t);
  await f.click(f.cell('name'));
  await f.key('F2');
  await f.change('Updated');
  await f.click(f.cell('surname', 1));
  assert.equal(f.patches.length, 1);
  assert.equal(f.patches[0].data.name, 'Updated');
  assertElement(f.focusCell(), f.cell('surname', 1));
});

for (const editing of [false, true]) {
  test(`answers normalize one character and advance from ${editing ? 'the editor' : 'navigation'}`, async t => {
    const f = await mountTable(t);
    await f.click(f.cell('r01'));
    if (editing) await f.key('F2');
    await f.key('b');
    await f.flushTimers();
    assert.equal(f.cell('r01').textContent, 'B');
    assertElement(f.focusCell(), f.cell('r02'));
    assertElement(f.active(), f.input());
    await f.key('3');
    await f.flushTimers();
    assert.equal(f.input().value, 'C');
    assertElement(f.focusCell(), f.cell('r02')); // last editable column stays put
  });
}

test('answer shortcuts convert digits and absence consistently', async t => {
  const f = await mountTable(t);
  for (const [key, expected] of [['1', 'A'], ['2', 'B'], ['3', 'C'], ['4', 'D'], ['5', 'E'], ['0', '-'], [' ', '-'], ['x', 'X'], ['X', 'X'], ['-', '-']]) {
    await f.click(f.cell('r01'));
    if (!f.input()) await f.key('F2');
    await f.key(key);
    await f.flushTimers();
    assert.equal(f.cell('r01').textContent, expected, key);
    assertElement(f.focusCell(), f.cell('r02'));
  }
  await f.click(f.cell('r01'));
  await f.key('?');
  await f.flushTimers();
  assertElement(f.focusCell(), f.cell('r01'));
});

test('Delete clears an answer without advancing; Backspace clears and moves left', async t => {
  const f = await mountTable(t);
  await f.click(f.cell('r02'));
  await f.key('F2');
  await f.key('Delete');
  await f.flushTimers();
  assert.equal(f.input().value, '');
  assertElement(f.focusCell(), f.cell('r02'));
  await f.key('Backspace');
  await f.flushTimers();
  assert.equal(f.cell('r02').textContent, '');
  assertElement(f.focusCell(), f.cell('r01'));
});

test('typing a date inserts separators and keeps the cursor after them', async t => {
  const f = await mountTable(t);
  await f.click(f.cell('birthDate'));
  await f.key('1');
  await f.key('2');
  await f.flushTimers();
  assert.equal(f.input().value, '12/');
  assert.equal(f.input().selectionStart, 3);
  await f.key('0');
  await f.key('5');
  await f.flushTimers();
  assert.equal(f.input().value, '12/05/');
  assert.equal(f.input().selectionStart, 6);
});

test('clearing a date and leaving its editor keeps the cell empty', async t => {
  const f = await mountTable(t);
  await f.click(f.cell('birthDate'));
  await f.key('F2');
  await f.change('');
  await f.key('Tab');
  assert.equal(f.cell('birthDate').textContent, '');
  assertElement(f.focusCell(), f.cell('r01'));
});

test('read-only tables do not enter editing or save', async t => {
  const f = await mountTable(t, { edit: false });
  await f.click(f.cell('name'));
  await f.key('F2');
  await f.key('m');
  assertElement(f.input(), null);
  assert.equal(f.cell('name').textContent, 'Name0');
  assert.equal(f.patches.length, 0);
});

test('a draft is committed and normalized before saving, without waiting for blur', async t => {
  const f = await mountTable(t);
  await f.click(f.cell('birthDate'));
  await f.key('F2');
  await f.change('1.2.12');
  assert.equal(f.patches.length, 0);
  await f.key('Enter');
  assert.equal(f.patches[0].data.birthDate, '01/02/2012');
});

test('a save response does not overwrite a newer committed value', async t => {
  const f = await mountTable(t, { deferPatches: true });
  await f.click(f.cell('name'));
  await f.key('F2');
  await f.change('First');
  await f.key('ArrowDown');
  await f.click(f.cell('name'));
  await f.key('F2');
  await f.change('Second');
  await f.key('Tab');
  await f.resolvePatch();
  assert.equal(f.cell('name').textContent, 'Second');
  await f.key('ArrowDown');
  assert.equal(f.patches[1].data.name, 'Second');
  await f.resolvePatch();
});

test('an in-flight save cannot overwrite an active, uncommitted draft', async t => {
  const f = await mountTable(t, { deferPatches: true });
  await f.click(f.cell('name'));
  await f.key('F2');
  await f.change('First');
  await f.key('ArrowDown');
  await f.click(f.cell('name'));
  await f.key('F2');
  await f.change('Still typing');
  const input = f.input();
  input.setSelectionRange(5, 5);
  await f.resolvePatch();
  assertElement(f.active(), input);
  assert.equal(f.input().value, 'Still typing');
  assert.equal(f.input().selectionStart, 5);
});

test('autosave snapshots the cell without replacing its draft or moving the cursor', async t => {
  const f = await mountTable(t);
  await f.click(f.cell('birthDate'));
  await f.key('F2');
  await f.change('1.2.12');
  f.input().setSelectionRange(3, 3);
  await f.autosave();
  assert.equal(f.patches[0].data.birthDate, '01/02/2012');
  assert.equal(f.input().value, '1.2.12');
  assert.equal(f.input().selectionStart, 3);
  assertElement(f.active(), f.input());
});

for (const creating of [false, true]) {
  test(`pending text edits are drained after ${creating ? 'creation' : 'autosave'} even after leaving the row`, async t => {
    const f = await mountTable(t, { deferPatches: true, deferAdds: creating });
    if (creating) await f.newRow();
    else {
      await f.click(f.cell('name'));
      await f.key('F2');
    }
    if (creating) await f.key('F2');
    await f.change('First');
    await f.autosave();
    await f.change('Second');
    await f.key(creating ? 'ArrowUp' : 'ArrowDown');
    if (creating) await f.resolveAdd();
    else await f.resolvePatch();
    assert.equal(f.patches.length, creating ? 1 : 2);
    assert.equal(f.patches.at(-1).data.name, 'Second');
    await f.resolvePatch();
    assert.equal(f.cell('name', creating ? 2 : 0).textContent, 'Second');
    const count = f.patches.length;
    await f.autosave();
    assert.equal(f.patches.length, count);
  });
}

test('reverting a field during an in-flight save is retained and saved afterwards', async t => {
  const f = await mountTable(t, { deferPatches: true });
  await f.click(f.cell('name'));
  await f.key('F2');
  await f.change('First');
  await f.autosave();
  await f.change('Name0');
  await f.key('Tab');
  await f.resolvePatch();
  assert.equal(f.cell('name').textContent, 'Name0');
  await f.key('ArrowDown');
  assert.equal(f.patches[1].data.name, 'Name0');
  await f.resolvePatch();
});

test('synced identity fields and calculated cells stay non-editable', async t => {
  const f = await mountTable(t, { synced: true });
  for (const name of ['name', 'birthDate', 'score']) {
    await f.click(f.cell(name));
    const original = f.cell(name).textContent;
    await f.key('F2');
    await f.key('m');
    await f.key('Delete');
    assertElement(f.input(), null);
    assert.equal(f.cell(name).textContent, original);
  }
  assert.equal(f.patches.length, 0);
});

test('admin editing can change synced identity fields', async t => {
  const f = await mountTable(t, { synced: true, adminEditMode: true });
  await f.click(f.cell('name'));
  await f.key('m');
  assert.equal(f.input().value, 'm');
});

test('depermuted answer cells do not open an editor or accept shortcut input', async t => {
  const f = await mountTable(t, { standardAnswers: true });
  await f.click(f.cell('r01'));
  const original = f.cell('r01').textContent;
  await f.key('F2');
  await f.key('b');
  await f.key('Delete');
  assertElement(f.input(), null);
  assert.equal(f.cell('r01').textContent, original);
});

test('IME key events do not trigger answer navigation before composition finishes', async t => {
  const f = await mountTable(t);
  await f.click(f.cell('r01'));
  await f.key('F2');
  await f.key('b', { isComposing: true });
  assertElement(f.focusCell(), f.cell('r01'));
  await f.key('b');
  assertElement(f.focusCell(), f.cell('r02'));
});

test('answer arrows navigate even when the single character is selected', async t => {
  const f = await mountTable(t);
  await f.click(f.cell('r01'));
  await f.key('F2');
  assert.equal(f.input().selectionStart, 0);
  assert.equal(f.input().selectionEnd, 1);
  await f.key('ArrowRight');
  assertElement(f.focusCell(), f.cell('r02'));
  await f.key('ArrowLeft');
  assertElement(f.focusCell(), f.cell('r01'));
});

test('modified arrow keys stay native inside a text editor', async t => {
  const f = await mountTable(t);
  await f.click(f.cell('name'));
  await f.key('F2');
  f.input().setSelectionRange(5, 5);
  const event = await f.key('ArrowRight', { ctrlKey: true });
  assert.equal(event.defaultPrevented, false);
  assertElement(f.focusCell(), f.cell('name'));
});

test('a newly created row can be edited and saved again using its original UI key', async t => {
  const f = await mountTable(t);
  await f.newRow();
  await f.key('N');
  await f.key('Enter');
  assert.equal(f.created.length, 1);
  assert.equal(f.created[0].data.name, 'N');
  await f.click(f.cell('name', 2));
  await f.change('New name');
  await f.key('Escape');
  assert.equal(f.patches.at(-1).data.name, 'New name');
  assert.equal(f.cell('name', 2).textContent, 'New name');
  // Acknowledged data must not be sent again by the next autosave tick.
  const count = f.patches.length;
  await f.autosave();
  assert.equal(f.patches.length, count);
});

for (const editing of [false, true]) {
  for (const previous of ['A', 'X', '-', '']) {
    test(`invalid answer keys preserve ${JSON.stringify(previous)} from ${editing ? 'editing' : 'navigation'} (#23)`, async t => {
      const f = await mountTable(t);
      await f.click(f.cell('r01'));
      if (previous === '') await f.key('Delete');
      else await f.key(previous);
      await f.key('Escape');
      await f.click(f.cell('r01'));
      // Finish setup in navigation, regardless of whether the cell was already focused.
      if (f.input()) await f.key('Escape');
      if (editing) await f.key('F2');
      const input = f.input();
      const selection = input && [input.selectionStart, input.selectionEnd];
      const saved = f.patches.length;
      for (const key of ['?', '6', '7', '8', '9', 'z', '/', 'é', 'ß']) {
        const event = await f.key(key);
        assert.equal(event.defaultPrevented, true, key);
        assertElement(f.focusCell(), f.cell('r01'));
        assertElement(f.input(), input);
        assertElement(f.active(), input ?? f.cell('r01'));
        if (input) {
          assert.equal(input.value, previous, key);
          assert.deepEqual([input.selectionStart, input.selectionEnd], selection);
        } else assert.equal(f.cell('r01').textContent, previous, key);
      }
      await f.autosave();
      assert.equal(f.patches.length, saved);
      await f.key('b');
      assert.equal(f.cell('r01').textContent, 'B');
      assertElement(f.focusCell(), f.cell('r02'));
    });
  }
}

for (const key of ['Tab', 'Enter', 'Escape', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', 'ArrowLeft', 'ArrowRight']) {
  test(`invalid dates block ${key} navigation and saving`, async t => {
    const f = await mountTable(t);
    const row = key === 'ArrowUp' || key === 'PageUp' ? 1 : 0;
    await f.click(f.cell('birthDate', row));
    await f.key('F2');
    await f.change('31/02/2012');
    const input = f.input();
    input.setSelectionRange(key === 'ArrowLeft' ? 0 : input.value.length, key === 'ArrowLeft' ? 0 : input.value.length);
    await f.key(key);
    assertElement(f.active(), input);
    assertElement(f.focusCell(), f.cell('birthDate', row));
    assert.equal(f.input().value, '31/02/2012');
    assert.equal(f.input().getAttribute('aria-invalid'), 'true');
    assert.notEqual(f.error(), '');
    assert.equal(f.patches.length, 0);
    assert.equal(f.created.length, 0);
  });
}

test('an invalid date blocks cell clicks, a new row, blur and autosave', async t => {
  const f = await mountTable(t);
  await f.click(f.cell('birthDate'));
  await f.key('F2');
  await f.change('not a date');
  for (const leave of [() => f.click(f.cell('name', 1)), () => f.newRow(), () => f.blur(), () => f.autosave()]) {
    await leave();
    assertElement(f.active(), f.input());
    assertElement(f.focusCell(), f.cell('birthDate'));
    assert.notEqual(f.error(), '');
    assert.equal(f.patches.length, 0);
    assert.equal(f.created.length, 0);
  }
  await f.change('29/02/2012');
  assert.equal(f.error(), '');
  await f.key('Enter');
  assert.equal(f.patches[0].data.birthDate, '29/02/2012');
  assertElement(f.focusCell(), f.cell('birthDate', 1));
});

for (const value of ['31/12/2009', '01/01/2017']) {
  test(`an unusual age is a warning that does not block leaving the cell: ${value}`, async t => {
    const f = await mountTable(t);
    await f.click(f.cell('birthDate'));
    await f.key('F2');
    await f.change(value);
    assert.equal(f.error(), '');
    assert.match(f.warning(), /Età inconsueta.*01\/01\/2010.*31\/12\/2016/);
    await f.key('Tab');
    assertElement(f.focusCell(), f.cell('r01'));
    assert.equal(f.warning(), '');
    assert.match(f.cell('birthDate').className, /\banomalous\b/);
    assert.match(f.cell('birthDate').title, /Età inconsueta/);
    await f.key('Enter');
    assert.equal(f.patches[0].data.birthDate, value);
  });
}

test('the age warning waits for a four-digit year', async t => {
  const f = await mountTable(t);
  await f.click(f.cell('birthDate'));
  await f.key('F2');
  await f.change('12/05/2');
  assert.equal(f.warning(), '');
  await f.change('12/05/2000');
  assert.match(f.warning(), /Età inconsueta/);
  await f.change('12/05/2012');
  assert.equal(f.warning(), '');
});

for (const value of ['01/01/2010', '31/12/2016', '2012-02-29', '1.2.12', '', '/', '//', '   ']) {
  test(`valid or empty dates allow leaving: ${JSON.stringify(value)}`, async t => {
    const f = await mountTable(t);
    await f.click(f.cell('birthDate'));
    await f.key('F2');
    await f.change(value);
    await f.key('Enter');
    assert.equal(f.error(), '');
    assertElement(f.focusCell(), f.cell('birthDate', 1));
    assert.equal(f.patches.length, 1);
    if (!value.trim() || value.replaceAll('/', '') === '') assert.equal(f.patches[0].data.birthDate, '');
  });
}

test('invalid calendar dates, partial dates and unsupported text remain editable', async t => {
  const f = await mountTable(t);
  await f.click(f.cell('birthDate'));
  await f.key('F2');
  for (const value of ['29/02/2011', '31/04/2012', '00/01/2012', '01/13/2012', '12/', '1x2x12']) {
    await f.change(value);
    await f.key('Tab');
    assert.equal(f.input().value, value);
    assert.notEqual(f.error(), '');
    assert.equal(f.patches.length, 0);
  }
});

test('a configured zero age is a real limit rather than an unbounded range', async t => {
  const f = await mountTable(t, { dateOptions: { expectedMinAge: 0, expectedMaxAge: 0 } });
  await f.click(f.cell('birthDate'));
  await f.key('F2');
  await f.change('01/01/2025');
  assert.match(f.warning(), /01\/01\/2026.*31\/12\/2026/);
  await f.change('01/01/2026');
  assert.equal(f.warning(), '');
  await f.key('Tab');
  assert.equal(f.error(), '');
  assertElement(f.focusCell(), f.cell('r01'));
});

test('date fields without age limits accept any valid calendar year', async t => {
  const f = await mountTable(t, { dateOptions: {} });
  await f.click(f.cell('birthDate'));
  await f.key('F2');
  await f.change('01/01/1900');
  await f.key('Enter');
  assert.equal(f.error(), '');
  assert.equal(f.patches[0].data.birthDate, '01/01/1900');
});

test('new rows stay empty and autosave does not accept a suggested value', async t => {
  const f = await mountTable(t, { suggestions: true });
  await f.newRow();
  assert.equal(f.cell('classYear', 2).textContent, '');
  assert.equal(f.cell('classSection', 2).textContent, '');
  await f.autosave();
  assert.equal(f.created.length, 0);
  await f.click(f.cell('classYear', 2));
  await f.key('F2');
  assert.equal(f.input().value, '');
  assert.equal(f.input().placeholder, '3');
  await f.autosave();
  assert.equal(f.created.length, 0);
  assert.equal(f.input().value, '');
  await f.key('Tab', { shiftKey: true });
  assert.equal(f.input().value, '');
  assertElement(f.focusCell(), f.cell('birthDate', 2));
  await f.key('ArrowUp');
  assert.equal(f.created.length, 0);
});

test('right arrow explicitly accepts the previous value without moving to another column', async t => {
  const f = await mountTable(t, { suggestions: true });
  await f.newRow();
  await f.click(f.cell('classYear', 2));
  await f.key('F2');
  await f.key('ArrowRight');
  assert.equal(f.input().value, '3');
  assertElement(f.focusCell(), f.cell('classYear', 2));
  await f.autosave();
  assert.equal(f.created.length, 1);
  assert.equal(f.created[0].data.classYear, '3');
  assert.equal(f.created[0].data.classSection, undefined);
});

test('Tab accepts each suggestion, advances and includes the accepted values in autosave', async t => {
  const f = await mountTable(t, { suggestions: true });
  await f.newRow();
  await f.click(f.cell('classYear', 2));
  await f.key('F2');
  await f.key('Tab');
  assert.equal(f.cell('classYear', 2).textContent, '3');
  assertElement(f.focusCell(), f.cell('classSection', 2));
  assertElement(f.active(), f.input());
  assert.equal(f.input().value, '');
  assert.equal(f.input().placeholder, 'B');
  await f.key('Tab');
  assert.equal(f.cell('classSection', 2).textContent, 'B');
  assertElement(f.focusCell(), f.cell('r01', 2));
  await f.autosave();
  assert.equal(f.created.length, 1);
  assert.equal(f.created[0].data.classYear, '3');
  assert.equal(f.created[0].data.classSection, 'B');
});

test('typing another value overrides the suggestion and later autosaves only that value', async t => {
  const f = await mountTable(t, { suggestions: true });
  await f.newRow();
  await f.click(f.cell('classYear', 2));
  await f.key('4');
  assert.equal(f.input().value, '4');
  await f.key('Tab');
  assert.equal(f.input().value, '');
  await f.autosave();
  assert.equal(f.created[0].data.classYear, '4');
  assert.equal(f.created[0].data.classSection, undefined);
});

for (const field of ['r01', 'r02']) {
  test(`autosave leaves an unchanged corrected answer in ${field} untouched`, async t => {
    const f = await mountTable(t, { competition: true, correctedAnswers: true, deferPatches: true });
    await f.click(f.cell(field));
    await f.key('F2');
    const input = f.input();
    const value = input.value;
    assert.equal(f.cell('score').textContent, '80');
    for (let tick = 0; tick < 3; tick++) {
      await f.autosave();
      assert.equal(f.patches.length, 0);
      assert.equal(f.cell('score').textContent, '80');
      assertElement(f.active(), input);
      assert.equal(input.value, value);
    }
    await f.key('Escape');
    assert.equal(f.patches.length, 0);
  });
}

test('an answer saved with correction metadata is not submitted again while its editor stays open', async t => {
  const f = await mountTable(t, { competition: true, correctedAnswers: true, deferPatches: true });
  await f.click(f.cell('r02'));
  await f.key('F2');
  await f.key('Delete');
  assert.equal(f.patches.length, 1);
  await f.resolvePatch();
  // Replace the empty answer, then leave the destination editor open.
  await f.key('c');
  assert.equal(f.patches.length, 2);
  await f.resolvePatch();
  await f.click(f.cell('r02'));
  assert.equal(f.input().value, 'C');
  const count = f.patches.length;
  for (let tick = 0; tick < 3; tick++) await f.autosave();
  assert.equal(f.patches.length, count);
  assert.equal(f.input().value, 'C');
  assert.equal(f.cell('score').textContent, '75');
});

test('regression #59: a rejected save unblocks the row, shows the error and is retried by the next edit', async t => {
  const f = await mountTable(t);
  f.failures.patch = 'La riga è stata modificata da qualcun altro';
  await f.click(f.cell('name'));
  await f.key('F2');
  await f.change('Updated');
  await f.key('Escape');
  assert.equal(f.patches.length, 1);
  assert.match(f.rowError(), /salvataggio non riuscito: La riga è stata modificata da qualcun altro/);
  // The row and its unsaved value stay visible; the timer does not retry a failed row.
  assert.equal(f.cell('name').textContent, 'Updated');
  await f.autosave();
  assert.equal(f.patches.length, 1);
  // A new edit clears the error and saves the row again, including the earlier value.
  await f.key('F2');
  await f.change('Updated again');
  await f.key('Escape');
  assert.equal(f.patches.length, 2);
  assert.equal(f.patches[1].data.name, 'Updated again');
  assert.equal(f.rowError(), '');
  assert.equal(f.cell('name').textContent, 'Updated again');
});

test('regression #59: a failed save is retried when leaving the row', async t => {
  const f = await mountTable(t);
  f.failures.patch = 'errore di rete';
  await f.click(f.cell('name'));
  await f.key('F2');
  await f.change('Updated');
  await f.key('Escape');
  assert.match(f.rowError(), /errore di rete/);
  await f.key('ArrowDown');
  assert.equal(f.patches.length, 2);
  assert.equal(f.patches[1].data.name, 'Updated');
  assert.equal(f.rowError(), '');
});

test('regression #59: a rejected new row keeps its data and is created on retry', async t => {
  const f = await mountTable(t);
  f.failures.add = 'foglio chiuso';
  await f.newRow();
  await f.key('N');
  await f.key('Escape');
  assert.equal(f.created.length, 0);
  assert.match(f.rowError(), /foglio chiuso/);
  await f.key('F2');
  await f.change('Nuovo');
  await f.key('Escape');
  assert.equal(f.created.length, 1);
  assert.equal(f.created[0].data.name, 'Nuovo');
  assert.equal(f.rowError(), '');
});

test('regression #60: a created row is added once to the cached rows of its sheet', async t => {
  const f = await mountTable(t);
  await f.newRow();
  await f.key('N');
  await f.key('Escape');
  assert.equal(f.created.length, 1);
  const id = f.created[0]._id.toString();
  assert.deepEqual(f.cachedRows(['a', 'b']), ['a', 'b', id]);
  assert.deepEqual(f.cachedRows(['a', id]), ['a', id]);
  assert.deepEqual(f.cachedRows(['a'], 'other-sheet'), ['a']);
});

test('a created row stays visible when a refreshed rows list includes it', async t => {
  const f = await mountTable(t);
  await f.newRow();
  await f.key('N');
  await f.key('Escape');
  assert.equal(f.lineCount(), 3);
  // A later refresh of `rows` that includes the created row (as the cache now does).
  await f.receiveSavedRows();
  assert.equal(f.lineCount(), 3);
  assert.equal(f.cell('name', 2).textContent, 'N');
});

test('regression #60: a created row that arrives before the mutation result is not duplicated', async t => {
  const f = await mountTable(t, { deferAdds: true });
  await f.newRow();
  await f.key('N');
  await f.key('Escape');
  await f.receiveSavedRows();
  await f.resolveAdd();
  assert.equal(f.lineCount(), 3);
  assert.equal(f.cell('name', 2).textContent, 'N');
});

test('cells are focused by the table, not by the browser Tab order', async t => {
  const f = await mountTable(t);
  assert.equal(f.cell('surname', 0).tabIndex, -1);
});

test('a created row keeps the cursor when another user updates it', async t => {
  const f = await mountTable(t);
  await f.newRow();
  await f.key('N');
  await f.key('Escape');
  assert.equal(f.created.length, 1);
  await f.receiveExternalChange(f.created[0], { surname: 'Other' });
  assert.equal(f.cell('surname', 2).textContent, 'Other');
  assertElement(f.focusCell(), f.cell('name', 2));
  await f.key('Tab');
  assertElement(f.focusCell(), f.cell('surname', 2));
});

test('Ctrl+Z discards a draft that overwrote a cell by mistake', async t => {
  const f = await mountTable(t);
  await f.click(f.cell('surname', 0));
  await f.key('A');
  assert.equal(f.input().value, 'A');
  await f.key('z', { ctrlKey: true });
  assert.equal(f.input(), null);
  assert.equal(f.cell('surname', 0).textContent, 'Surname0');
  assertElement(f.focusCell(), f.cell('surname', 0));
  await f.key('ArrowDown');
  assert.equal(f.patches.length, 0);
});

test('Ctrl+Z restores a saved overwritten value, moves the cursor back and saves it', async t => {
  const f = await mountTable(t);
  await f.click(f.cell('surname', 0));
  await f.key('A');
  await f.key('Tab');
  await f.key('ArrowDown');
  assert.equal(f.patches.at(-1).data.surname, 'A');
  assertElement(f.focusCell(), f.cell('birthDate', 1));
  await f.key('z', { ctrlKey: true });
  assert.equal(f.cell('surname', 0).textContent, 'Surname0');
  assertElement(f.focusCell(), f.cell('surname', 0));
  assert.equal(f.patches.at(-1).data.surname, 'Surname0');
  // Nothing else to undo: a message says so.
  await f.key('z', { ctrlKey: true });
  assert.equal(f.cell('surname', 0).textContent, 'Surname0');
  assert.equal(f.alerts.length, 1);
  assert.match(f.alerts.splice(0)[0], /Niente da annullare/);
});

test('Ctrl+Z undoes edits in reverse order, including cleared cells', async t => {
  const f = await mountTable(t);
  await f.click(f.cell('name', 0));
  await f.key('Delete');
  await f.key('Tab');
  await f.key('B');
  await f.key('Escape');
  assert.equal(f.cell('name', 0).textContent, '');
  assert.equal(f.cell('surname', 0).textContent, 'B');
  await f.key('z', { ctrlKey: true });
  assert.equal(f.cell('surname', 0).textContent, 'Surname0');
  assert.equal(f.cell('name', 0).textContent, '');
  await f.key('z', { ctrlKey: true });
  assert.equal(f.cell('name', 0).textContent, 'Name0');
  assertElement(f.focusCell(), f.cell('name', 0));
});

test('Ctrl+Shift+Z and Ctrl+Y apply again the undone edits, in order, and save them', async t => {
  const f = await mountTable(t);
  await f.click(f.cell('name', 0));
  await f.key('Delete');
  await f.key('Tab');
  await f.key('B');
  await f.key('Escape');
  await f.key('z', { ctrlKey: true });
  await f.key('z', { ctrlKey: true });
  assert.equal(f.cell('name', 0).textContent, 'Name0');
  assert.equal(f.cell('surname', 0).textContent, 'Surname0');

  await f.key('Z', { ctrlKey: true, shiftKey: true });
  assert.equal(f.cell('name', 0).textContent, '');
  assertElement(f.focusCell(), f.cell('name', 0));
  await f.key('y', { ctrlKey: true });
  assert.equal(f.cell('surname', 0).textContent, 'B');
  assertElement(f.focusCell(), f.cell('surname', 0));
  await f.key('ArrowDown');
  assert.equal(f.patches.at(-1).data.surname, 'B');

  // Redone steps can be undone again.
  await f.key('z', { ctrlKey: true });
  assert.equal(f.cell('surname', 0).textContent, 'Surname0');
  // Nothing left to redo after the last one is applied again.
  await f.key('y', { ctrlKey: true });
  await f.key('y', { ctrlKey: true });
  assert.equal(f.cell('surname', 0).textContent, 'B');
  assert.equal(f.alerts.length, 1);
  assert.match(f.alerts.splice(0)[0], /Niente da ripetere/);
});

test('a new edit empties the redo steps, and a changed draft blocks redo', async t => {
  const f = await mountTable(t);
  await f.click(f.cell('surname', 0));
  await f.key('A');
  await f.key('Escape');
  await f.key('z', { ctrlKey: true });
  assert.equal(f.cell('surname', 0).textContent, 'Surname0');

  // While a changed draft is being edited, redo does nothing.
  await f.key('C');
  await f.key('y', { ctrlKey: true });
  assert.equal(f.input().value, 'C');
  await f.key('Escape');
  // The committed draft is a new edit: nothing to redo.
  assert.equal(f.cell('surname', 0).textContent, 'C');
  await f.key('y', { ctrlKey: true });
  assert.equal(f.cell('surname', 0).textContent, 'C');
  assert.match(f.alerts.splice(0).join(), /Niente da ripetere/);
});

test('redo does not overwrite a cell changed by someone else', async t => {
  const f = await mountTable(t);
  await f.click(f.cell('surname', 0));
  await f.key('A');
  await f.key('Tab');
  await f.key('ArrowDown');
  await f.key('z', { ctrlKey: true });
  await f.key('ArrowDown');
  assert.equal(f.cell('surname', 0).textContent, 'Surname0');
  await f.receiveExternalChange({ _id: f.patches.at(-1)._id }, { surname: 'Altro' });
  assert.equal(f.cell('surname', 0).textContent, 'Altro');
  await f.key('y', { ctrlKey: true });
  assert.equal(f.cell('surname', 0).textContent, 'Altro');
  assert.match(f.alerts.splice(0).join(), /Impossibile ripetere/);
});

test('an autosave snapshot and the final value of an edit are undone in one step', async t => {
  const f = await mountTable(t);
  await f.click(f.cell('surname', 0));
  await f.key('R');
  await f.change('Ros');
  await f.autosave();
  await f.change('Rossi');
  await f.key('Escape');
  assert.equal(f.cell('surname', 0).textContent, 'Rossi');
  await f.key('z', { ctrlKey: true });
  assert.equal(f.cell('surname', 0).textContent, 'Surname0');
});
