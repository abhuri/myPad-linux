import { describe, expect, it } from "vitest";
import { lineCount, normalizeSession, noteTitle, stableSessionStringify } from "./session";

describe("session settings", () => {
  it("defaults missing line-number settings to hidden", () => {
    const session = normalizeSession({
      notes: [{ id: "note-1", content: "", createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z" }],
      selectedNoteID: "note-1",
      settings: {
        fontName: "Menlo",
        fontSize: 15,
        wordWrap: true,
        zoom: 1,
        theme: "light",
      },
    });

    expect(session.settings.showLineNumbers).toBe(false);
  });

  it("preserves disabled line numbers", () => {
    const session = normalizeSession({
      notes: [{ id: "note-1", content: "", createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z" }],
      selectedNoteID: "note-1",
      settings: {
        fontName: "Menlo",
        fontSize: 15,
        wordWrap: true,
        showLineNumbers: false,
        zoom: 1,
        theme: "light",
      },
    });

    expect(session.settings.showLineNumbers).toBe(false);
  });

  it("preserves enabled line numbers", () => {
    const session = normalizeSession({
      notes: [{ id: "note-1", content: "", createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z" }],
      selectedNoteID: "note-1",
      settings: {
        fontName: "Menlo",
        fontSize: 15,
        wordWrap: true,
        showLineNumbers: true,
        zoom: 1,
        theme: "light",
      },
    });

    expect(session.settings.showLineNumbers).toBe(true);
  });

  it("drops duplicate note ids during restore", () => {
    const session = normalizeSession({
      notes: [
        { id: "same", content: "first" },
        { id: "same", content: "second" },
        { id: "other", content: "third" },
      ],
      selectedNoteID: "same",
    });

    expect(session.notes).toHaveLength(2);
    expect(session.notes[0].content).toBe("first");
    expect(session.notes[1].content).toBe("third");
    expect(session.selectedNoteID).toBe("same");
  });

  it("clamps out-of-range numeric settings and defaults malformed primitive settings", () => {
    const tooLarge = normalizeSession({
      notes: [{ id: "note-1", content: "", createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z" }],
      selectedNoteID: "note-1",
      settings: {
        fontName: "",
        fontSize: 900,
        wordWrap: "yes",
        showLineNumbers: "no",
        zoom: 99,
        theme: "midnight",
      },
    });

    expect(tooLarge.settings).toEqual({
      fontName: "Menlo",
      fontSize: 72,
      wordWrap: true,
      showLineNumbers: false,
      zoom: 3,
      theme: "light",
    });

    const tooSmall = normalizeSession({
      notes: [{ id: "note-1", content: "", createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z" }],
      selectedNoteID: "note-1",
      settings: { fontSize: -20, zoom: 0, theme: "dark" },
    });

    expect(tooSmall.settings.fontSize).toBe(9);
    expect(tooSmall.settings.zoom).toBe(0.5);
    expect(tooSmall.settings.theme).toBe("dark");
  });

  it("defaults NaN numeric settings instead of preserving invalid numbers", () => {
    const session = normalizeSession({
      notes: [{ id: "note-1", content: "", createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z" }],
      selectedNoteID: "note-1",
      settings: {
        fontSize: Number.NaN,
        zoom: Number.NaN,
      },
    });

    expect(session.settings.fontSize).toBe(15);
    expect(session.settings.zoom).toBe(1);
  });
});

describe("session normalization", () => {
  it("creates a usable default session for malformed roots or empty note arrays", () => {
    const malformedRoot = normalizeSession("not-json-session");
    expect(malformedRoot.notes).toHaveLength(1);
    expect(malformedRoot.selectedNoteID).toBe(malformedRoot.notes[0].id);
    expect(malformedRoot.notes[0].content).toBe("");

    const emptyNotes = normalizeSession({ notes: [], selectedNoteID: "missing", settings: null });
    expect(emptyNotes.notes).toHaveLength(1);
    expect(emptyNotes.selectedNoteID).toBe(emptyNotes.notes[0].id);
    expect(emptyNotes.settings.fontName).toBe("Menlo");
  });

  it("normalizes malformed note fields without dropping valid notes", () => {
    const session = normalizeSession({
      notes: [
        {
          id: 99,
          content: ["not", "text"],
          filePath: "",
          createdAt: 123,
          updatedAt: false,
        },
        null,
        {
          id: "note-2",
          content: "Second",
          filePath: "/tmp/second.md",
          createdAt: "2026-01-01T00:00:00Z",
          updatedAt: "2026-01-02T00:00:00Z",
        },
      ],
      selectedNoteID: "missing",
    });

    expect(session.notes).toHaveLength(2);
    expect(session.notes[0].id).toEqual(expect.any(String));
    expect(session.notes[0].content).toBe("");
    expect(session.notes[0].filePath).toBeUndefined();
    expect(session.notes[0].createdAt).toEqual(expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/));
    expect(session.notes[0].updatedAt).toEqual(expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/));
    expect(session.notes[1].filePath).toBe("/tmp/second.md");
    expect(session.selectedNoteID).toBe(session.notes[0].id);
  });

  it("deduplicates duplicate note ids while keeping the selected note reachable", () => {
    const session = normalizeSession({
      notes: [
        { id: "dup", content: "First", createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z" },
        { id: "dup", content: "Second", createdAt: "2026-01-02T00:00:00Z", updatedAt: "2026-01-02T00:00:00Z" },
      ],
      selectedNoteID: "dup",
    });

    expect(new Set(session.notes.map((note) => note.id)).size).toBe(session.notes.length);
    expect(session.notes.some((note) => note.id === session.selectedNoteID)).toBe(true);
  });

  it("replaces malformed date strings during normalization", () => {
    const session = normalizeSession({
      notes: [
        {
          id: "note-1",
          content: "Bad dates",
          createdAt: "not-a-date",
          updatedAt: "2026-99-99T99:99:99Z",
        },
      ],
      selectedNoteID: "note-1",
    });

    expect(Number.isNaN(Date.parse(session.notes[0].createdAt))).toBe(false);
    expect(Number.isNaN(Date.parse(session.notes[0].updatedAt))).toBe(false);
  });

  it("stringifies sessions with stable key ordering and omits undefined fields", () => {
    const output = stableSessionStringify({
      notes: [
        {
          id: "note-1",
          content: "Alpha",
          filePath: undefined,
          createdAt: "2026-01-01T00:00:00Z",
          updatedAt: "2026-01-01T00:00:00Z",
        },
      ],
      selectedNoteID: "note-1",
      settings: {
        fontName: "Menlo",
        fontSize: 15,
        wordWrap: true,
        showLineNumbers: true,
        zoom: 1,
        theme: "light",
      },
    });

    expect(output).toContain('"content" : "Alpha"');
    expect(output).not.toContain("filePath");
    expect(output.endsWith("\n")).toBe(true);
    expect(output.indexOf('"createdAt"')).toBeLessThan(output.indexOf('"id"'));
  });
});

describe("note title and line count", () => {
  it("uses the first non-empty trimmed line as the title", () => {
    expect(noteTitle({
      id: "note-1",
      content: "\n  \t\n  Project notes  \nDetails",
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-01T00:00:00Z",
    })).toBe("Project notes");
  });

  it("truncates long titles to 36 display characters including ellipsis", () => {
    const title = noteTitle({
      id: "note-1",
      content: "1234567890123456789012345678901234567890",
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-01T00:00:00Z",
    });

    expect(title).toBe("123456789012345678901234567890123...");
    expect(title).toHaveLength(36);
  });

  it("counts empty, trailing, and mixed newline content consistently", () => {
    expect(lineCount("")).toBe(1);
    expect(lineCount("one\n")).toBe(2);
    expect(lineCount("one\r\ntwo\rthree")).toBe(3);
  });
});
