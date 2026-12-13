import { describe, expect, it } from "vitest";
import { autoMapColumns, contactSchema, parseCsv, validateImport } from "./contact-import";

const mapping = ["email", "firstName", "phone"] as const;
const run = (csv: string, existing: string[] = []) =>
  validateImport(parseCsv(csv).rows, [...mapping], existing);

describe("csv parsing", () => {
  it("keeps commas and quotes inside quoted cells and skips blank lines", () => {
    const { headers, rows } = parseCsv('\uFEFFEmail,Name\r\n\r\n"a@x.com","Shah, ""K"""\r\n');
    expect(headers).toEqual(["Email", "Name"]);
    expect(rows.map((r) => r.cells)).toEqual([["a@x.com", 'Shah, "K"']]);
  });

  it("detects semicolon separated files", () => {
    expect(parseCsv("email;city\na@x.com;Pune").rows[0]?.cells).toEqual(["a@x.com", "Pune"]);
  });

  it("maps common column names automatically", () => {
    expect(autoMapColumns(["E-mail", "First Name", "Surname", "Mobile", "Notes"])).toEqual([
      "email",
      "firstName",
      "lastName",
      "phone",
      "skip",
    ]);
  });
});

describe("import validation", () => {
  it("rejects rows with a missing or malformed email", () => {
    const rows = run("email,name,phone\n,Asha,\nnot-an-email,Ravi,");
    expect(rows.map((r) => r.status)).toEqual(["invalid", "invalid"]);
    expect(rows[0]?.errors).toContain("Email is required");
  });

  it("rejects an invalid phone number but allows an empty one", () => {
    const rows = run("email,name,phone\na@x.com,A,12ab\nb@x.com,B,\nc@x.com,C,+91 98765 43210");
    expect(rows.map((r) => r.status)).toEqual(["invalid", "valid", "valid"]);
  });

  it("flags repeated emails in the same file, ignoring case, and keeps the first", () => {
    const rows = run("email,name,phone\nA@x.com,A,\n a@X.com ,B,");
    expect(rows.map((r) => r.status)).toEqual(["valid", "duplicate_in_file"]);
    expect(rows[0]?.values.email).toBe("a@x.com");
  });

  it("flags emails that are already saved contacts", () => {
    const rows = run("email,name,phone\nold@x.com,A,\nnew@x.com,B,", ["OLD@x.com"]);
    expect(rows.map((r) => r.status)).toEqual(["already_exists", "valid"]);
  });
});

describe("single contact validation", () => {
  it("requires a valid email", () => {
    const base = { firstName: "", lastName: "", phone: "", city: "" };
    expect(contactSchema.safeParse({ ...base, email: "" }).success).toBe(false);
    expect(contactSchema.safeParse({ ...base, email: "x@y" }).success).toBe(false);
    expect(contactSchema.safeParse({ ...base, email: " X@Y.com " }).data?.email).toBe("x@y.com");
  });
});
