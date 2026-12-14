import test from "node:test";
import assert from "node:assert/strict";
import {detectLayout, gameCode, menuStep} from "./game-controls.js";
import {keyName, moveKeys} from "./department-movement.js";

const key = (code, key) => ({code, key});
for (const [layout, up, left, skill] of [["QWERTY","w","a","q"], ["AZERTY","z","q","a"]]) {
  test(layout + " uses the same physical movement and ability positions in Auto", () => {
    const jump = key("KeyW", up);
    const west = key("KeyA", left);
    const magic = key("KeyQ", skill);
    for (const event of [jump, west, magic]) assert.equal(detectLayout(event), layout);
    assert.equal(menuStep(jump), -1);
    assert.equal(menuStep(key("KeyS", "s")), 1);
    assert.equal(keyName(jump), "w");
    assert.equal(keyName(west), "a");
    assert.equal(keyName(magic), "q");
    assert.equal(moveKeys.has(keyName(magic)), false);
    assert.equal(gameCode(jump), "KeyW");
    assert.equal(gameCode(west), "KeyA");
    assert.equal(gameCode(magic), "KeyQ");
  });

  test(layout + " manual setting follows letters even with another system layout", () => {
    for (const [letter, action] of [[up,"KeyW"], [left,"KeyA"], [skill,"KeyQ"], ["e","KeyE"]]) {
      for (const code of ["KeyW","KeyA","KeyQ","KeyZ"]) {
        assert.equal(gameCode(key(code, letter), layout), action);
        assert.equal(gameCode(key(code, letter.toUpperCase()), layout), action);
      }
    }
    assert.equal(gameCode(key("KeyZ", up === "z" ? "w" : "z"), layout), "");
  });
}

test("AZERTY M, number row, arrows and run modifiers remain usable", () => {
  assert.equal(keyName(key("Semicolon", "m")), "m");
  assert.equal(gameCode(key("Semicolon", "M")), "KeyM");
  assert.notEqual(gameCode(key("KeyM", ",")), "KeyM");
  assert.equal(gameCode(key("Digit1", "&")), "Digit1");
  assert.equal(keyName(key("ArrowUp", "ArrowUp")), "arrowup");
  assert.equal(keyName(key("ShiftLeft", "Shift")), "shift");
  assert.equal(keyName(key("ShiftRight", "Shift")), "shift");
});
