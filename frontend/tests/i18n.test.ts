// Runtime validation coverage for English and Arabic translation behavior.
import { describe, expect, it } from "vitest"
import { translateArabic, translateEnglish } from "../src/i18n"

describe("language translations", () => {
  it("translates the primary navigation into English", () => {
    expect(translateEnglish("Trouver un emploi")).toBe("Find a job")
  })

  it("translates dynamic elapsed-day labels into English", () => {
    expect(translateEnglish("Il y a 9 jours")).toBe("9 days ago")
  })

  it("preserves source text when no English translation exists", () => {
    expect(translateEnglish("Texte non répertorié")).toBe("Texte non répertorié")
  })

  it("retains Arabic translations", () => {
    expect(translateArabic("Trouver un emploi")).toBe("ابحث عن وظيفة")
  })
})
