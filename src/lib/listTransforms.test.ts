import { describe, expect, it } from "vitest";
import {
  adjustListIndent,
  applyListStyle,
  continueListAfterNewline,
  toggleCheckboxAt,
  toggleMarkdown,
} from "./listTransforms";

describe("editor transforms", () => {
  it("wraps and unwraps markdown delimiters", () => {
    const wrapped = toggleMarkdown("hello world", { from: 0, to: 5 }, "**");
    expect(wrapped.text).toBe("**hello** world");

    const unwrapped = toggleMarkdown(wrapped.text, { from: 2, to: 7 }, "**");
    expect(unwrapped.text).toBe("hello world");
  });

  it("inserts markdown delimiters at a collapsed selection and clamps out-of-range selections", () => {
    const inserted = toggleMarkdown("hello", { from: 2, to: 2 }, "_");
    expect(inserted.text).toBe("he__llo");
    expect(inserted.selection).toEqual({ from: 3, to: 3 });

    const clamped = toggleMarkdown("hello", { from: -10, to: 50 }, "`");
    expect(clamped.text).toBe("`hello`");
    expect(clamped.selection).toEqual({ from: 1, to: 6 });
  });

  it("does not unwrap delimiter-looking text when the selection is collapsed", () => {
    const edit = toggleMarkdown("****", { from: 2, to: 2 }, "**");

    expect(edit.text).toBe("********");
    expect(edit.selection).toEqual({ from: 4, to: 4 });
  });

  it("applies list markers across selected lines", () => {
    const edit = applyListStyle("alpha\nbeta", { from: 0, to: 10 }, "checkbox");
    expect(edit.text).toBe("[ ] alpha\n[ ] beta");
  });

  it("strips existing list markers before applying a different list style", () => {
    const edit = applyListStyle("- alpha\n2. beta\n- [x] done", { from: 0, to: 26 }, "numbered");

    expect(edit.text).toBe("1. alpha\n2. beta\n3. done");
    expect(edit.selection).toEqual({ from: 0, to: edit.text.length });
  });

  it("does not include the following line when a multi-line selection ends at a newline", () => {
    const edit = applyListStyle("alpha\nbeta\ngamma", { from: 0, to: 11 }, "bullet");

    expect(edit.text).toBe("- alpha\n- beta\ngamma");
  });

  it("continues a numbered list after enter", () => {
    const edit = continueListAfterNewline("1. alpha", 8);
    expect(edit.text).toBe("1. alpha\n2. ");
  });

  it("does not continue a list when enter happens inside the marker", () => {
    const edit = continueListAfterNewline("1. alpha", 1);

    expect(edit.handled).toBe(false);
    expect(edit.text).toBe("1. alpha");
    expect(edit.selection).toEqual({ from: 1, to: 1 });
  });

  it("demotes numbered items under the previous sibling", () => {
    const text = "1. alpha\n2. beta";
    const edit = adjustListIndent(text, { from: text.length, to: text.length }, true);

    expect(edit.text).toBe("1. alpha\n    1.1. beta");
  });

  it("continues and promotes numbered subitems from empty lines", () => {
    const continued = continueListAfterNewline("1. alpha\n    1.1. beta", 23);
    expect(continued.text).toBe("1. alpha\n    1.1. beta\n    1.2. ");

    const promoted = continueListAfterNewline(continued.text, continued.text.length);
    expect(promoted.text).toBe("1. alpha\n    1.1. beta\n2. ");

    const exited = continueListAfterNewline(promoted.text, promoted.text.length);
    expect(exited.text).toBe("1. alpha\n    1.1. beta\n");
  });

  it("keeps numbered subitems at their current depth after tab demotion", () => {
    const topText = "1. alpha";
    const topContinued = continueListAfterNewline(topText, topText.length);
    expect(topContinued.text).toBe("1. alpha\n2. ");

    const demoted = adjustListIndent(topContinued.text, topContinued.selection, true);
    expect(demoted.text).toBe("1. alpha\n    1.1. ");

    const firstEmptyChildContinued = continueListAfterNewline(demoted.text, demoted.text.length);
    expect(firstEmptyChildContinued.text).toBe("1. alpha\n    1.2. ");

    const firstEmptyChildPromoted = continueListAfterNewline(firstEmptyChildContinued.text, firstEmptyChildContinued.text.length);
    expect(firstEmptyChildPromoted.text).toBe("1. alpha\n2. ");

    const withSubitemText = `${demoted.text}beta`;
    const subitemContinued = continueListAfterNewline(withSubitemText, withSubitemText.length);
    expect(subitemContinued.text).toBe("1. alpha\n    1.1. beta\n    1.2. ");

    const subitemPromoted = continueListAfterNewline(subitemContinued.text, subitemContinued.text.length);
    expect(subitemPromoted.text).toBe("1. alpha\n    1.1. beta\n2. ");

    const nestedDemoted = adjustListIndent(subitemContinued.text, subitemContinued.selection, true);
    expect(nestedDemoted.text).toBe("1. alpha\n    1.1. beta\n        1.1.1. ");

    const firstNestedSibling = continueListAfterNewline(nestedDemoted.text, nestedDemoted.text.length);
    expect(firstNestedSibling.text).toBe("1. alpha\n    1.1. beta\n        1.1.2. ");

    const nestedPromoted = continueListAfterNewline(firstNestedSibling.text, firstNestedSibling.text.length);
    expect(nestedPromoted.text).toBe("1. alpha\n    1.1. beta\n    1.2. ");

    const topPromoted = continueListAfterNewline(nestedPromoted.text, nestedPromoted.text.length);
    expect(topPromoted.text).toBe("1. alpha\n    1.1. beta\n2. ");

    const exited = continueListAfterNewline(topPromoted.text, topPromoted.text.length);
    expect(exited.text).toBe("1. alpha\n    1.1. beta\n");
  });

  it("exits an empty top-level list item", () => {
    const edit = continueListAfterNewline("- ", 2);
    expect(edit.text).toBe("");
  });

  it("promotes nested bullet list items from empty lines", () => {
    const text = "- parent\n    - ";
    const promoted = continueListAfterNewline(text, text.length);
    expect(promoted.text).toBe("- parent\n- ");

    const exited = continueListAfterNewline(promoted.text, promoted.text.length);
    expect(exited.text).toBe("- parent\n");
  });

  it("indents and outdents checkbox lines", () => {
    const indented = adjustListIndent("[ ] task", { from: 0, to: 0 }, true);
    expect(indented.text).toBe("    [ ] task");

    const outdented = adjustListIndent(indented.text, indented.selection, false);
    expect(outdented.text).toBe("[ ] task");
  });

  it("promotes nested checkbox list items from empty lines", () => {
    const promoted = continueListAfterNewline("[ ] parent\n    [ ] ", 19);
    expect(promoted.text).toBe("[ ] parent\n[ ] ");

    const exited = continueListAfterNewline(promoted.text, promoted.text.length);
    expect(exited.text).toBe("[ ] parent\n");
  });

  it("toggles checkbox markers", () => {
    const edit = toggleCheckboxAt("[ ] task", 1);
    expect(edit.text).toBe("[x] task");
  });

  it("toggles checkbox markers only within marker character boundaries", () => {
    expect(toggleCheckboxAt("[ ] task", -5).handled).toBe(false);
    expect(toggleCheckboxAt("[ ] task", 0).text).toBe("[x] task");
    expect(toggleCheckboxAt("[ ] task", 3).text).toBe("[x] task");

    const afterMarker = toggleCheckboxAt("[ ] task", 4);
    expect(afterMarker.handled).toBe(false);
    expect(afterMarker.text).toBe("[ ] task");
  });

  it("recognizes checked and dashed checkbox marker variants", () => {
    expect(toggleCheckboxAt("[X] task", 1).text).toBe("[ ] task");
    expect(toggleCheckboxAt("- [x] task", 2).text).toBe("[ ] task");
  });
});
