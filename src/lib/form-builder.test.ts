import { describe, expect, it } from "vitest";
import {
  addField,
  blankForm,
  buildFormStarter,
  checkForm,
  createField,
  defaultValues,
  duplicateField,
  exportFormJson,
  fieldError,
  fieldSchema,
  firstStepWithError,
  formSteps,
  FORM_STARTERS,
  generateFormCode,
  importFormJson,
  installCommand,
  isMultiStep,
  isRichTextEmpty,
  moveField,
  normalizeForm,
  safeRichHtml,
  setFieldLabel,
  toFieldName,
  toMultiStep,
  toSingleStep,
  validateFields,
  validateForm,
  type FormDoc,
} from "./form-builder";

function formWith(...fields: ReturnType<typeof createField>[]): FormDoc {
  return fields.reduce((doc, field) => addField(doc, field), blankForm());
}

describe("field names", () => {
  it("turns a label into a code-friendly name", () => {
    expect(toFieldName("Full name")).toBe("fullName");
    expect(toFieldName("2nd phone")).toBe("field2ndPhone");
    expect(toFieldName("???")).toBe("field");
  });

  it("keeps names unique when the same field is added twice", () => {
    const doc = formWith(createField("email"), createField("email"));
    expect(doc.fields.map((f) => f.name)).toEqual(["email", "email2"]);
  });

  it("renames with the label until the name was changed by hand", () => {
    let doc = formWith(createField("text", { label: "Name" }));
    const id = doc.fields[0]!.id;
    doc = setFieldLabel(doc, id, "Company name");
    expect(doc.fields[0]!.name).toBe("companyName");
    doc = { ...doc, fields: [{ ...doc.fields[0]!, name: "org" }] };
    doc = setFieldLabel(doc, id, "Organisation");
    expect(doc.fields[0]!.name).toBe("org");
  });
});

describe("editing", () => {
  it("moves a field to the position it is dropped on", () => {
    const doc = formWith(createField("text"), createField("email"), createField("phone"));
    const [a, b, c] = doc.fields.map((f) => f.id);
    expect(moveField(doc, a!, 2).fields.map((f) => f.id)).toEqual([b, c, a]);
    expect(moveField(doc, c!, 0).fields.map((f) => f.id)).toEqual([c, a, b]);
    expect(moveField(doc, b!, 1)).toBe(doc);
  });

  it("duplicates a field right after itself with a new id and name", () => {
    const doc = formWith(createField("email"), createField("phone"));
    const copy = duplicateField(doc, doc.fields[0]!.id)!;
    expect(copy.doc.fields.map((f) => f.name)).toEqual(["email", "email2", "phone"]);
    expect(copy.doc.fields[1]!.id).not.toBe(doc.fields[0]!.id);
  });
});

describe("checking answers", () => {
  it("requires required fields and accepts empty optional ones", () => {
    const required = createField("text", { label: "Name", required: true });
    expect(fieldError(required, "  ")).toBe("Name is required");
    expect(fieldError(required, "Asha")).toBeNull();
    expect(fieldError(createField("email"), "")).toBeNull();
  });

  it("checks email, phone and web addresses", () => {
    expect(fieldError(createField("email"), "asha@")).toBe("Enter a valid email address");
    expect(fieldError(createField("email"), "asha@example.com")).toBeNull();
    expect(fieldError(createField("phone"), "12")).toBe("Enter a valid phone number");
    expect(fieldError(createField("phone"), "+91 98765 43210")).toBeNull();
    expect(fieldError(createField("url"), "example")).not.toBeNull();
    expect(fieldError(createField("url"), "https://example.com")).toBeNull();
  });

  it("checks number limits and text length", () => {
    const tickets = createField("number", { label: "Tickets", min: 1, max: 10, required: true });
    expect(fieldError(tickets, undefined)).toBe("Tickets is required");
    expect(fieldError(tickets, 0)).toBe("Tickets must be 1 or more");
    expect(fieldError(tickets, 11)).toBe("Tickets must be 10 or less");
    expect(fieldError(tickets, 4)).toBeNull();
    const message = createField("textarea", { label: "Message", minLength: 10, maxLength: 12 });
    expect(fieldError(message, "short")).toBe("Message must be at least 10 characters");
    expect(fieldError(message, "much too long now")).toBe("Message must be at most 12 characters");
  });

  it("checks choices, ticks and ratings", () => {
    expect(fieldError(createField("checkbox", { required: true }), false)).toBe(
      "This box must be ticked",
    );
    expect(fieldError(createField("checkboxes", { required: true }), [])).toBe(
      "Choose at least one option",
    );
    expect(fieldError(createField("select", { required: true }), "")).toBe("Choose an option");
    expect(fieldError(createField("rating", { required: true }), 0)).toBe("Choose a rating");
    expect(fieldError(createField("rating", { required: true }), 3)).toBeNull();
  });

  it("reports every problem by field name and passes a complete form", () => {
    const doc = buildFormStarter("contact")!;
    expect(Object.keys(validateForm(doc, defaultValues(doc))).sort()).toEqual(
      ["email", "firstName", "message", "topic", "youMayContactMeAboutThisRequest"].sort(),
    );
    expect(
      validateForm(doc, {
        ...defaultValues(doc),
        firstName: "Asha",
        email: "asha@example.com",
        topic: "Sales",
        message: "I would like a demo please.",
        youMayContactMeAboutThisRequest: true,
      }),
    ).toEqual({});
  });
});

describe("form checks", () => {
  it("flags an empty form, duplicate names and missing options", () => {
    expect(checkForm(blankForm())[0]!.level).toBe("error");
    const a = createField("text");
    const doc: FormDoc = {
      ...blankForm(),
      fields: [
        a,
        { ...createField("email"), name: a.name },
        createField("select", { options: [] }),
      ],
    };
    const messages = checkForm(doc)
      .map((i) => i.message)
      .join("\n");
    expect(messages).toContain("another field also uses");
    expect(messages).toContain("has no options");
  });

  it("finds nothing wrong with the ready-made forms", () => {
    for (const starter of FORM_STARTERS) expect(checkForm(starter.build())).toEqual([]);
  });
});

describe("rich text safety", () => {
  it("keeps editor formatting and drops scripts, handlers and unsafe links", () => {
    const html = safeRichHtml(
      '<h2 style="text-align: center; position: fixed">Hi</h2><script>alert(1)</script><p onclick="x()">A <a href="javascript:alert(1)">link</a> <a href="https://example.com">ok</a></p><img src=x onerror=alert(1)>',
    );
    expect(html).toContain('<h2 style="text-align: center">Hi</h2>');
    expect(html).toContain('href="https://example.com"');
    expect(html).not.toMatch(/script|onclick|javascript:|<img|position/);
  });
});

describe("JSON", () => {
  it("round-trips a form", () => {
    const doc = buildFormStarter("event")!;
    const result = importFormJson(exportFormJson(doc, { name: "Event" }));
    expect(result.ok && result.doc).toEqual(doc);
    expect(result.ok && result.name).toBe("Event");
  });

  it("explains broken JSON and unknown field types", () => {
    expect(importFormJson("{").ok).toBe(false);
    expect(importFormJson('{"fields":[{"type":"hologram"}]}').ok).toBe(false);
    expect(importFormJson('{"name":"x"}').ok).toBe(false);
  });

  it("repairs duplicate ids and names in stored forms", () => {
    const doc = normalizeForm({
      fields: [
        { id: "a", type: "text", name: "name", label: "Name" },
        { id: "a", type: "text", name: "name", label: "Name" },
      ],
    });
    expect(new Set(doc.fields.map((f) => f.id)).size).toBe(2);
    expect(doc.fields.map((f) => f.name)).toEqual(["name", "name2"]);
  });
});

describe("shadcn code", () => {
  it("lists the components to install", () => {
    expect(installCommand(buildFormStarter("contact")!)).toBe(
      "npx shadcn@latest add form button sonner input select textarea checkbox card",
    );
  });

  it("writes the same rules into the zod schema", () => {
    const code = generateFormCode(buildFormStarter("event")!, { name: "Event registration" });
    expect(code).toContain("export default function EventRegistrationForm()");
    expect(code).toContain(
      'email: z.string().min(1, "Email is required").email("Enter a valid email address"),',
    );
    expect(code).toContain(
      '.min(1, "Number of tickets must be 1 or more").max(10, "Number of tickets must be 10 or less")',
    );
    expect(code).toContain('mealPreference: z.string().min(1, "Choose an option"),');
    expect(code).toContain('<RadioGroupItem value="Vegan" />');
    expect(code).not.toContain("tickets: undefined");
  });
});

describe("forms with several steps", () => {
  const signup = () => buildFormStarter("signup")!;

  it("treats a form without step elements as one step", () => {
    const doc = buildFormStarter("contact")!;
    expect(isMultiStep(doc)).toBe(false);
    expect(formSteps(doc)).toHaveLength(1);
    expect(formSteps(doc)[0]?.fields).toHaveLength(doc.fields.length);
  });

  it("splits the fields at each step element", () => {
    const steps = formSteps(signup());
    expect(steps.map((s) => s.title)).toEqual(["Your details", "Your plan", "Finish"]);
    expect(steps[1]?.fields.map((f) => f.name)).toEqual(["plan", "teamSize", "startDate"]);
  });

  it("keeps fields placed before the first step element as step 1", () => {
    const doc = formWith(
      createField("text", { label: "Name" }),
      createField("step", { label: "More" }),
      createField("email"),
    );
    expect(formSteps(doc).map((s) => [s.title, s.explicit, s.fields.length])).toEqual([
      ["Step 1", false, 1],
      ["More", true, 1],
    ]);
  });

  it("switches a simple form to two steps and back without losing fields", () => {
    const simple = buildFormStarter("contact")!;
    const multi = toMultiStep(simple);
    expect(formSteps(multi).map((s) => s.fields.length)).toEqual([4, 3]);
    expect(toMultiStep(multi)).toBe(multi);
    expect(toSingleStep(multi).fields.map((f) => f.id)).toEqual(simple.fields.map((f) => f.id));
  });

  it("checks only the current step before moving on", () => {
    const doc = signup();
    const steps = formSteps(doc);
    const values = defaultValues(doc);
    expect(Object.keys(validateFields(steps[0]!.fields, values))).toEqual(["firstName", "email"]);
    const filled = { ...values, firstName: "Asha", email: "asha@example.com" };
    expect(validateFields(steps[0]!.fields, filled)).toEqual({});
    const errors = validateForm(doc, filled);
    expect(Object.keys(errors)).toEqual(["plan", "teamSize", "terms"]);
    expect(firstStepWithError(doc, errors)).toBe(1);
    expect(firstStepWithError(doc, {})).toBe(-1);
  });

  it("does not collect an answer for a step element", () => {
    expect(Object.keys(defaultValues(signup()))).not.toContain("yourDetails");
  });

  it("warns about an empty step", () => {
    const doc = addField(signup(), createField("step", { label: "Extra" }));
    expect(checkForm(doc)).toEqual([
      expect.objectContaining({ level: "warning", message: "The step “Extra” is empty." }),
    ]);
  });

  it("writes step-by-step code that checks each step's fields", () => {
    const code = generateFormCode(signup(), { name: "Sign up" });
    expect(code).toContain('import { useState } from "react";');
    expect(code).toContain('const stepTitles = ["Your details", "Your plan", "Finish"];');
    expect(code).toContain('["firstName", "lastName", "email", "phone"],');
    expect(code).toContain("{step === 2 ? (");
    expect(code).toContain('{step < LAST_STEP ? "Continue" : "Create account"}');
    expect(generateFormCode(buildFormStarter("contact")!, { name: "Contact" })).not.toContain(
      "useState",
    );
  });

  it("installs the progress component only for the progress bar", () => {
    expect(installCommand(signup())).not.toContain("progress");
    const bar = { ...signup(), settings: { ...signup().settings, progress: "bar" as const } };
    expect(installCommand(bar)).toContain(" progress");
  });

  it("gives older saved forms the step settings", () => {
    const old = normalizeForm({ settings: { submitLabel: "Go" }, fields: [] });
    expect(old.settings).toMatchObject({ nextLabel: "Next", backLabel: "Back", progress: "steps" });
  });
});

describe("full text editor content", () => {
  it("keeps pictures, tables, highlights, code and text sizes", () => {
    const html =
      '<h1>Title</h1><p><mark>new</mark> H<sub>2</sub>O <span style="font-size: 18px">big</span> <code>x</code></p><hr><img src="https://example.com/a.png" alt="A photo"><table><tbody><tr><th colspan="2"><p>Head</p></th></tr><tr><td><p>1</p></td></tr></tbody></table><pre><code>let a</code></pre>';
    expect(safeRichHtml(html)).toBe(html);
  });

  it("drops pictures with unsafe addresses and their handlers", () => {
    expect(safeRichHtml('<p>a</p><img src="javascript:alert(1)" onerror="x()">')).toBe("<p>a</p>");
    expect(safeRichHtml('<img src="https://example.com/a.png" onerror="x()">')).toBe(
      '<img src="https://example.com/a.png">',
    );
  });

  it("does not call a text element with only a picture empty", () => {
    expect(isRichTextEmpty("<p></p>")).toBe(true);
    expect(isRichTextEmpty('<img src="https://example.com/a.png">')).toBe(false);
  });
});

describe("file upload fields", () => {
  const MB = 1_048_576;
  const upload = (patch = {}) =>
    createField("file", { label: "CV", accept: "pdf", max: 2, maxFileMb: 5, ...patch });

  it("needs a file only when required", () => {
    expect(fieldError(upload(), [])).toBeNull();
    expect(fieldError(upload({ required: true }), [])).toBe("Upload a file");
    expect(fieldError(upload({ required: true }), [{ name: "cv.pdf", size: MB }])).toBeNull();
  });

  it("refuses the wrong kind of file, whatever the letter case", () => {
    expect(fieldError(upload(), [{ name: "cv.exe", size: 10 }])).toBe(
      "Only these files are allowed: PDF",
    );
    expect(fieldError(upload(), [{ name: "CV.PDF", size: 10 }])).toBeNull();
    expect(fieldError(upload({ accept: "any" }), [{ name: "cv.exe", size: 10 }])).toBeNull();
  });

  it("refuses files over the size limit and more files than allowed", () => {
    expect(fieldError(upload(), [{ name: "cv.pdf", size: 5 * MB + 1 }])).toBe(
      "Each file must be 5 MB or smaller",
    );
    expect(fieldError(upload(), [{ name: "cv.pdf", size: 5 * MB }])).toBeNull();
    const three = ["a.pdf", "b.pdf", "c.pdf"].map((name) => ({ name, size: 1 }));
    expect(fieldError(upload(), three)).toBe("Upload at most 2 files");
    expect(fieldError(upload({ maxFileMb: 0 }), [{ name: "a.pdf", size: 900 * MB }])).toBeNull();
  });

  it("writes the same rules into the exported code", () => {
    const rule = fieldSchema(upload({ required: true }));
    expect(rule).toContain('.min(1, "Upload a file")');
    expect(rule).toContain('.max(2, "Upload at most 2 files")');
    expect(rule).toContain("/\\.(pdf)$/i.test(file.name)");
    expect(rule).toContain("file.size <= 5 * 1024 * 1024");
  });

  it("gives older saved forms the upload settings", () => {
    const doc = normalizeForm({
      fields: [{ type: "file", label: "Doc", accept: "zip", maxFileMb: 999 }],
    });
    expect(doc.fields[0]?.accept).toBe("documents");
    expect(doc.fields[0]?.maxFileMb).toBe(50);
  });
});

describe("extra rich text content", () => {
  it("keeps checklists, notices, show/hide sections and YouTube videos", () => {
    const html =
      '<ul data-type="taskList"><li data-checked="true" data-type="taskItem"><label><input type="checkbox" checked="checked"><span></span></label><div><p>Passport</p></div></li></ul>' +
      '<div data-callout="warning"><p>Closes Friday</p></div>' +
      '<details open=""><summary>Terms</summary><div data-type="detailsContent"><p>Text</p></div></details>' +
      '<div data-youtube-video=""><iframe src="https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?controls=1"></iframe></div>';
    const safe = safeRichHtml(html);
    expect(safe).toContain('<input type="checkbox" disabled="" checked="checked">');
    expect(safe).toContain('<li data-checked="true" data-type="taskItem">');
    expect(safe).toContain('<div data-callout="warning">');
    expect(safe).toContain('<details open="">');
    expect(safe).toContain('src="https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?controls=1"');
  });

  it("drops other inputs, other frames and unknown markers", () => {
    const safe = safeRichHtml(
      '<input type="text" value="x"><iframe src="https://evil.example/embed/abcdefg"></iframe><div data-callout="x" onclick="a()">Hi</div><iframe src="javascript:alert(1)"></iframe>',
    );
    expect(safe).toBe("<div>Hi</div>");
  });
});
