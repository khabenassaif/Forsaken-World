import test from "node:test";
import assert from "node:assert/strict";
import { readPreferences, writePreferences } from "../src/preferences";
const defaults = { low: false, audio: true, noZoom: true };
test("Preferences survive reload and tolerate broken or unavailable storage", () => {
  let value = "";
  const store = {
    getItem: () => value,
    setItem: (_: string, v: string) => {
      value = v;
    },
  };
  writePreferences(store, { low: true, audio: false, noZoom: false });
  assert.deepEqual(readPreferences(store, defaults), {
    low: true,
    audio: false,
    noZoom: false,
  });
  value = '{"low":"false","audio":false}';
  assert.deepEqual(readPreferences(store, defaults), {
    ...defaults,
    audio: false,
  });
  value = "bad JSON";
  assert.deepEqual(readPreferences(store, defaults), defaults);
  assert.doesNotThrow(() =>
    writePreferences(
      {
        setItem: () => {
          throw Error();
        },
      },
      defaults,
    ),
  );
  assert.deepEqual(
    readPreferences(
      {
        getItem: () => {
          throw Error();
        },
      },
      defaults,
    ),
    defaults,
  );
});
